import type { Database } from "bun:sqlite";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { csrf } from "hono/csrf";
import * as oidc from "openid-client";
import { upsertUser, type UserProfile } from "../sync";
import { isAllowed, type Auth } from "./types";

const SESSION_COOKIE = "hl_session";
const LOGIN_COOKIE = "hl_login";
const LOGIN_TTL_SECONDS = 10 * 60;

type OidcOptions = {
  issuer: string;
  clientId: string;
  clientSecret: string | null;
  scopes: string;
  publicUrl: string;
  allowedUsers: string[];
  sessionTtlDays: number;
};

function randomToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
}

function sha256(value: string): string {
  return new Bun.CryptoHasher("sha256").update(value).digest("hex");
}

/**
 * Only same-origin paths, so the login flow can't be used as an open redirect.
 * Resolving with the URL parser catches tricks like "/\t/evil.com", which
 * browsers read as "//evil.com".
 */
function safeReturnPath(value: string | undefined, publicUrl: string): string {
  if (!value?.startsWith("/")) return "/";
  try {
    const base = new URL(publicUrl);
    const url = new URL(value, base);
    return url.origin === base.origin ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}

function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;color:#171717;background:#fff}a{color:inherit}@media(prefers-color-scheme:dark){body{color:#f5f5f5;background:#171717}}</style>
</head><body><h1>${title}</h1>${body}</body></html>`;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** OpenID Connect sign-in (authorization code + PKCE) with server-side sessions. */
export function createOidcAuth(db: Database, options: OidcOptions): Auth {
  const secure = options.publicUrl.startsWith("https://");
  const redirectUri = `${options.publicUrl}/auth/callback`;
  const sessionTtlMs = options.sessionTtlDays * 24 * 60 * 60 * 1000;
  const sessionCookie = {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(sessionTtlMs / 1000),
  } as const;

  // Discovered on first use and retried after failures, so the server starts
  // even while the identity provider is down.
  let discovery: Promise<oidc.Configuration> | null = null;
  function configuration(): Promise<oidc.Configuration> {
    discovery ??= oidc
      .discovery(
        new URL(options.issuer),
        options.clientId,
        options.clientSecret ?? undefined,
        options.clientSecret ? undefined : oidc.None(),
        options.issuer.startsWith("http://") ? { execute: [oidc.allowInsecureRequests] } : undefined,
      )
      .catch((error) => {
        discovery = null;
        throw error;
      });
    return discovery;
  }

  /** `identities` are what ALLOWED_USERS was checked against, so later changes to the list apply to this session. */
  function createSession(c: Context, userId: string, identities: string[]) {
    const token = randomToken();
    const expiresAt = Date.now() + sessionTtlMs;
    db.query("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
    db.query("INSERT INTO sessions (token_hash, user_id, expires_at, identities) VALUES (?, ?, ?, ?)").run(
      sha256(token),
      userId,
      expiresAt,
      JSON.stringify(identities),
    );
    setCookie(c, SESSION_COOKIE, token, sessionCookie);
  }

  const routes = new Hono();

  routes.get("/login", async (c) => {
    const config = await configuration();
    const attemptId = randomToken();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    db.query("DELETE FROM login_attempts WHERE expires_at < ?").run(Date.now());
    db.query(
      `INSERT INTO login_attempts (id, state, nonce, code_verifier, return_to, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(attemptId, state, nonce, codeVerifier, safeReturnPath(c.req.query("returnTo"), options.publicUrl), Date.now() + LOGIN_TTL_SECONDS * 1000);
    setCookie(c, LOGIN_COOKIE, attemptId, {
      httpOnly: true,
      secure,
      sameSite: "Lax",
      path: "/auth",
      maxAge: LOGIN_TTL_SECONDS,
    });
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: redirectUri,
      scope: options.scopes,
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(codeVerifier),
      code_challenge_method: "S256",
    });
    return c.redirect(url.href);
  });

  routes.get("/callback", async (c) => {
    const attemptId = getCookie(c, LOGIN_COOKIE);
    deleteCookie(c, LOGIN_COOKIE, { path: "/auth" });
    const attempt = attemptId
      ? (db.query("DELETE FROM login_attempts WHERE id = ? AND expires_at > ? RETURNING *").get(attemptId, Date.now()) as {
          state: string;
          nonce: string;
          code_verifier: string;
          return_to: string;
        } | null)
      : null;
    if (!attempt) {
      return c.html(page("Sign-in expired", `<p>Your sign-in took too long or was started in another browser.</p><p><a href="/auth/login">Try again</a></p>`), 400);
    }

    const providerError = c.req.query("error");
    if (providerError) {
      const description = c.req.query("error_description") ?? providerError;
      return c.html(page("Sign-in failed", `<p>${escapeHtml(description)}</p><p><a href="/auth/login">Try again</a></p>`), 400);
    }

    let claims: oidc.IDToken | undefined;
    try {
      const callbackUrl = new URL(c.req.url);
      const external = new URL(`${options.publicUrl}/auth/callback${callbackUrl.search}`);
      const tokens = await oidc.authorizationCodeGrant(await configuration(), external, {
        pkceCodeVerifier: attempt.code_verifier,
        expectedState: attempt.state,
        expectedNonce: attempt.nonce,
      });
      claims = tokens.claims();
    } catch (error) {
      console.error("OIDC callback failed:", error);
      return c.html(page("Sign-in failed", `<p>The identity provider's response couldn't be verified.</p><p><a href="/auth/login">Try again</a></p>`), 400);
    }
    if (!claims) {
      return c.html(page("Sign-in failed", `<p>The identity provider didn't return an ID token.</p>`), 400);
    }

    const email = typeof claims.email === "string" ? claims.email : null;
    const username = typeof claims.preferred_username === "string" ? claims.preferred_username : null;
    const name = typeof claims.name === "string" ? claims.name : username;
    // On providers with open sign-up, anyone can claim an address they don't own.
    // Providers that leave the claim out are trusted, as most only issue verified emails.
    const identities = [claims.sub, claims.email_verified === false ? null : email, username].filter(
      (value): value is string => value !== null,
    );
    if (!isAllowed(options.allowedUsers, identities)) {
      return c.html(page("Not allowed", `<p>${escapeHtml(email ?? username ?? claims.sub)} isn't allowed to use this server.</p>`), 403);
    }

    const user: UserProfile = { id: `oidc:${claims.sub}`, name, email };
    upsertUser(db, user);
    createSession(c, user.id, identities);
    return c.redirect(attempt.return_to);
  });

  // A GET would let any site sign people out with a link, so signing out takes a form post.
  routes.get("/logout", (c) =>
    c.html(
      page(
        "Sign out",
        `<form method="post" action="/auth/logout"><button type="submit">Sign out of Highlights</button></form><p><a href="/">Back to the app</a></p>`,
      ),
    ),
  );

  routes.post("/logout", csrf({ origin: new URL(options.publicUrl).origin }), (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) db.query("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    // A plain redirect to the app would sign straight back in through the provider's own session.
    return c.html(page("Signed out", `<p>You're signed out of Eink Highlights.</p><p><a href="/auth/login">Sign in again</a></p>`));
  });

  return {
    loginPath: "/auth/login",
    routes,
    authenticate(c) {
      const token = getCookie(c, SESSION_COOKIE);
      if (!token) return null;
      const hash = sha256(token);
      const row = db
        .query(
          `SELECT users.id, users.name, users.email, sessions.expires_at AS expiresAt, sessions.identities
           FROM sessions JOIN users ON users.id = sessions.user_id
           WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
        )
        .get(hash, Date.now()) as (UserProfile & { expiresAt: number; identities: string }) | null;
      if (!row) return null;
      // ALLOWED_USERS may have changed since this session signed in.
      if (!isAllowed(options.allowedUsers, JSON.parse(row.identities) as string[])) {
        db.query("DELETE FROM sessions WHERE token_hash = ?").run(hash);
        return null;
      }
      // Sliding expiry: extend sessions that are past half their lifetime.
      if (row.expiresAt - Date.now() < sessionTtlMs / 2) {
        db.query("UPDATE sessions SET expires_at = ? WHERE token_hash = ?").run(Date.now() + sessionTtlMs, hash);
        setCookie(c, SESSION_COOKIE, token, sessionCookie);
      }
      return { id: row.id, name: row.name, email: row.email };
    },
  };
}
