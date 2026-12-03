import type { Database } from "bun:sqlite";
import path from "node:path";
import {
  SYNC_EVENT,
  syncRequestSchema,
  type MeResponse,
  type UnauthorizedResponse,
} from "@boox-highlights/shared";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { serveStatic } from "hono/bun";
import { csrf } from "hono/csrf";
import { streamSSE } from "hono/streaming";
import type { Auth } from "./auth/types";
import type { Config } from "./config";
import { SyncEvents } from "./events";
import { currentVersion, sync, upsertUser, type UserProfile } from "./sync";

type Env = { Variables: { user: UserProfile } };

export type AppOptions = {
  db: Database;
  auth: Auth;
  config: Pick<Config, "webDir" | "auth">;
  events?: SyncEvents;
  version?: string;
  /** Milliseconds between keep-alive comments on event streams. */
  heartbeatMs?: number;
  /** Identifies this server's history; see SyncResponse.epoch. */
  epoch?: string;
};

export function createApp({
  db,
  auth,
  config,
  events = new SyncEvents(),
  version = "dev",
  heartbeatMs = 25_000,
  // Restoring the database means restarting the server, so a new epoch per
  // process makes every device resync after a restore (and after upgrades).
  epoch = crypto.randomUUID(),
}: AppOptions) {
  const app = new Hono();

  app.get("/healthz", (c) => {
    db.query("SELECT 1").get();
    return c.text("ok");
  });

  if (auth.routes) app.route("/auth", auth.routes);

  // Users seen this process, so none/header modes don't write on every request.
  const knownUsers = new Set<string>();

  const api = new Hono<Env>();
  api.use(csrf());
  api.use(async (c, next) => {
    const user = await auth.authenticate(c);
    if (!user) {
      const body: UnauthorizedResponse = { error: "unauthorized", ...(auth.loginPath && { login: auth.loginPath }) };
      return c.json(body, 401);
    }
    if (!knownUsers.has(user.id)) {
      upsertUser(db, user);
      knownUsers.add(user.id);
    }
    c.set("user", user);
    await next();
  });

  api.get("/me", (c) => {
    const body: MeResponse = { user: c.get("user"), auth: config.auth.mode, version };
    return c.json(body);
  });

  api.post("/sync", bodyLimit({ maxSize: 32 * 1024 * 1024 }), async (c) => {
    let json: unknown;
    try {
      json = await c.req.json();
    } catch {
      return c.json({ error: "invalid_json" }, 400);
    }
    const parsed = syncRequestSchema.safeParse(json);
    if (!parsed.success) {
      return c.json({ error: "invalid_request", issues: parsed.error.issues.slice(0, 20) }, 400);
    }
    const userId = c.get("user").id;
    const response = sync(db, userId, parsed.data, epoch);
    if (parsed.data.changes.length > 0) events.publish(userId, currentVersion(db, userId));
    return c.json(response);
  });

  // Tells open tabs on other devices to sync. Payload is the user's latest version.
  api.get("/events", (c) => {
    const userId = c.get("user").id;
    // Stops nginx from buffering the stream.
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      let unsubscribe = () => {};
      const closed = new Promise<void>((resolve) => {
        stream.onAbort(() => {
          unsubscribe();
          resolve();
        });
      });
      unsubscribe = events.subscribe(userId, (latest) => {
        void stream.writeSSE({ event: SYNC_EVENT, data: String(latest) });
      });
      await stream.writeSSE({ event: SYNC_EVENT, data: String(currentVersion(db, userId)) });
      while (!stream.aborted && !stream.closed) {
        await Promise.race([stream.sleep(heartbeatMs), closed]);
        if (stream.aborted || stream.closed) break;
        await stream.write(": keep-alive\n\n");
      }
      unsubscribe();
    });
  });

  app.route("/api", api);
  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  app.all("/auth/*", (c) => c.json({ error: "not_found" }, 404));

  if (config.webDir) {
    const root = path.relative(process.cwd(), path.resolve(config.webDir)) || ".";
    const noCache = (_path: string, c: Context) => {
      c.header("Cache-Control", "no-cache");
    };
    // Vite fingerprints everything in /assets, so it can be cached forever.
    app.use(
      "/assets/*",
      serveStatic({
        root,
        onFound: (_path, c) => {
          c.header("Cache-Control", "public, max-age=31536000, immutable");
        },
      }),
    );
    app.use(
      "*",
      serveStatic({
        root,
        onFound: noCache,
      }),
    );
    // Client-side routes all load the app shell.
    app.get(
      "*",
      serveStatic({
        path: path.join(root, "index.html"),
        onFound: noCache,
      }),
    );
  }

  return app;
}
