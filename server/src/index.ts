import { createApp } from "./app";
import { createOidcAuth } from "./auth/oidc";
import { createHeaderAuth, createNoAuth } from "./auth/simple";
import type { Auth } from "./auth/types";
import { ConfigError, loadConfig, type Config } from "./config";
import { openDatabase } from "./db";

function createAuth(config: Config, db: ReturnType<typeof openDatabase>): Auth {
  switch (config.auth.mode) {
    case "none":
      return createNoAuth();
    case "header":
      return createHeaderAuth({ ...config.auth, allowedUsers: config.allowedUsers });
    case "oidc":
      return createOidcAuth(db, {
        ...config.auth,
        publicUrl: config.publicUrl!,
        allowedUsers: config.allowedUsers,
        sessionTtlDays: config.sessionTtlDays,
      });
  }
}

let config: Config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(`Configuration error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}

const db = openDatabase(config.databasePath);
const app = createApp({ db, auth: createAuth(config, db), config, version: process.env.APP_VERSION ?? "dev" });

const server = Bun.serve({
  hostname: config.host,
  port: config.port,
  fetch: app.fetch,
  // Above the event stream heartbeat, so idle streams stay open.
  idleTimeout: 60,
});

console.log(`Highlights server listening on http://${config.host}:${server.port}`);
console.log(`Database: ${config.databasePath}`);
console.log(`Auth: ${config.auth.mode}`);
if (config.auth.mode === "none") {
  console.warn("AUTH_MODE=none: anyone who can reach this server can read and change all highlights.");
}
if (config.auth.mode === "header") {
  console.warn(`AUTH_MODE=header: trusting "${config.auth.userHeader}". Make sure only your proxy can reach this server.`);
}

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  void server.stop(true).finally(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
