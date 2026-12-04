import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import { createApp } from "../src/app";
import { createOidcAuth } from "../src/auth/oidc";
import { openDatabase } from "../src/db";

const PUBLIC_URL = "https://highlights.test";
type Claims = Record<string, unknown>;

const base64url = (data: ArrayBuffer | string) =>
  Buffer.from(typeof data === "string" ? data : new Uint8Array(data)).toString("base64url");

/**
 * A minimal OpenID provider on a real port, so openid-client runs its full
 * discovery, PKCE and ID token checks. It approves every sign-in with `claims`.
 */
async function startProvider() {
  const keys = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = { ...(await crypto.subtle.exportKey("jwk", keys.publicKey)), kid: "test", use: "sig", alg: "RS256" };
  const grants = new Map<string, { nonce: string | null; challenge: string | null; claims: Claims }>();
  let claims: Claims = {};

  const server = Bun.serve({
    port: 0,
    async fetch(request): Promise<Response> {
      const url = new URL(request.url);
      const issuer = url.origin;
      switch (url.pathname) {
        case "/.well-known/openid-configuration":
          return Response.json({
            issuer,
            authorization_endpoint: `${issuer}/authorize`,
            token_endpoint: `${issuer}/token`,
            jwks_uri: `${issuer}/jwks`,
            response_types_supported: ["code"],
            subject_types_supported: ["public"],
            id_token_signing_alg_values_supported: ["RS256"],
            code_challenge_methods_supported: ["S256"],
          });
        case "/jwks":
          return Response.json({ keys: [jwk] });
        case "/authorize": {
          const code = crypto.randomUUID();
          grants.set(code, { nonce: url.searchParams.get("nonce"), challenge: url.searchParams.get("code_challenge"), claims });
          const back = new URL(url.searchParams.get("redirect_uri") ?? "");
          back.searchParams.set("code", code);
          back.searchParams.set("state", url.searchParams.get("state") ?? "");
          return Response.redirect(back.href, 302);
        }
        case "/token": {
          const form = await request.formData();
          const code = String(form.get("code"));
          const grant = grants.get(code);
          grants.delete(code);
          const verifier = new TextEncoder().encode(String(form.get("code_verifier")));
          if (!grant || grant.challenge !== base64url(await crypto.subtle.digest("SHA-256", verifier))) {
            return Response.json({ error: "invalid_grant" }, { status: 400 });
          }
          const now = Math.floor(Date.now() / 1000);
          const header = base64url(JSON.stringify({ alg: "RS256", kid: "test", typ: "JWT" }));
          const payload = base64url(
            JSON.stringify({ iss: issuer, aud: String(form.get("client_id")), iat: now, exp: now + 300, nonce: grant.nonce, ...grant.claims }),
          );
          const signature = base64url(
            await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(`${header}.${payload}`)),
          );
          return Response.json({ access_token: "token", token_type: "Bearer", expires_in: 300, id_token: `${header}.${payload}.${signature}` });
        }
      }
      return new Response("Not found", { status: 404 });
    },
  });

  return {
    issuer: `http://localhost:${server.port}`,
    approveAs(next: Claims) {
      claims = next;
    },
    stop: () => server.stop(true),
  };
}

let provider: Awaited<ReturnType<typeof startProvider>>;
beforeAll(async () => {
  provider = await startProvider();
});
afterAll(() => provider.stop());

function createTestApp(allowedUsers: string[] = [], db: Database = openDatabase(":memory:")) {
  const auth = createOidcAuth(db, {
    issuer: provider.issuer,
    clientId: "highlights",
    clientSecret: null,
    scopes: "openid profile email",
    publicUrl: PUBLIC_URL,
    allowedUsers,
    sessionTtlDays: 30,
  });
  const config = { webDir: null, auth: { mode: "oidc", issuer: provider.issuer, clientId: "highlights", clientSecret: null, scopes: "openid profile email" } } as const;
  return createApp({ db, auth, config });
}
type App = ReturnType<typeof createTestApp>;

function cookie(response: Response, name: string): string | undefined {
  for (const header of response.headers.getSetCookie()) {
    const [pair] = header.split(";");
    const [key, value] = pair.split("=");
    if (key === name && value) return value;
  }
  return undefined;
}

/** Runs the browser's side of the sign-in: app → provider → app callback. */
async function signIn(app: App, claims: Claims, returnTo = "/") {
  provider.approveAs(claims);
  const login = await app.request(`${PUBLIC_URL}/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
  const authorize = await fetch(login.headers.get("location") ?? "", { redirect: "manual" });
  const callback = new URL(authorize.headers.get("location") ?? "");
  const response = await app.request(`${PUBLIC_URL}/auth/callback${callback.search}`, {
    headers: { cookie: `hl_login=${cookie(login, "hl_login")}` },
  });
  return { status: response.status, location: response.headers.get("location"), session: cookie(response, "hl_session") };
}

const me = (app: App, session: string | undefined) =>
  app.request(`${PUBLIC_URL}/api/me`, { headers: { cookie: `hl_session=${session}` } });

const alice = { sub: "alice-sub", email: "alice@example.com", email_verified: true, name: "Alice" };

describe("oidc", () => {
  test("signs in, returns to the original page, and signs out", async () => {
    const app = createTestApp();
    const { status, location, session } = await signIn(app, alice, "/books?sort=title");
    expect(status).toBe(302);
    expect(location).toBe("/books?sort=title");

    const response = await me(app, session);
    expect(response.status).toBe(200);
    expect(((await response.json()) as { user: unknown }).user).toEqual({ id: "oidc:alice-sub", name: "Alice", email: "alice@example.com" });

    const logout = await app.request(`${PUBLIC_URL}/auth/logout`, {
      method: "POST",
      headers: { cookie: `hl_session=${session}`, origin: PUBLIC_URL, "content-type": "application/x-www-form-urlencoded" },
    });
    expect(logout.status).toBe(200);
    expect((await me(app, session)).status).toBe(401);
  });

  test("ALLOWED_USERS ignores unverified emails and applies to existing sessions", async () => {
    const db = openDatabase(":memory:");
    const app = createTestApp(["alice@example.com"], db);
    const impostor = await signIn(app, { sub: "mallory-sub", email: "alice@example.com", email_verified: false });
    expect(impostor.status).toBe(403);
    expect(impostor.session).toBeUndefined();

    const { session } = await signIn(app, alice);
    expect((await me(app, session)).status).toBe(200);

    // Restarting with Alice removed from the list signs her out.
    const restarted = createTestApp(["bob@example.com"], db);
    expect((await me(restarted, session)).status).toBe(401);
  });

  test("never sends the browser to another site after sign-in", async () => {
    const app = createTestApp();
    for (const returnTo of ["//evil.example", "/\t/evil.example", "/\\evil.example", "https://evil.example/"]) {
      expect((await signIn(app, alice, returnTo)).location).toBe("/");
    }
  });
});
