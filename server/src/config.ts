import path from "node:path";
import type { AuthMode } from "@boox-highlights/shared";

export type Config = {
  host: string;
  port: number;
  /** SQLite file path, or ":memory:". */
  databasePath: string;
  /** Built web app to serve, or null to serve the API only. */
  webDir: string | null;
  /** External URL of the app, e.g. https://highlights.example.com. Required for OIDC. */
  publicUrl: string | null;
  auth:
    | { mode: "none" }
    | { mode: "header"; userHeader: string; emailHeader: string | null; nameHeader: string | null }
    | {
        mode: "oidc";
        issuer: string;
        clientId: string;
        clientSecret: string | null;
        scopes: string;
      };
  /** Lower-cased user names, emails or subjects allowed to sign in. Empty allows everyone the auth layer lets through. */
  allowedUsers: string[];
  sessionTtlDays: number;
};

export class ConfigError extends Error {}

function readAuthMode(value: string | undefined): AuthMode {
  const mode = (value ?? "none").trim().toLowerCase();
  if (mode === "none" || mode === "header" || mode === "oidc") return mode;
  throw new ConfigError(`AUTH_MODE must be none, header or oidc (got "${value}")`);
}

function required(env: Record<string, string | undefined>, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new ConfigError(`${name} is required when AUTH_MODE=oidc`);
  return value;
}

function positiveInt(env: Record<string, string | undefined>, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new ConfigError(`${name} must be a positive integer`);
  return value;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const dataDir = env.DATA_DIR ?? "./data";
  const mode = readAuthMode(env.AUTH_MODE);
  const publicUrl = env.PUBLIC_URL?.trim().replace(/\/+$/, "") || null;

  let auth: Config["auth"];
  if (mode === "oidc") {
    if (!publicUrl) throw new ConfigError("PUBLIC_URL is required when AUTH_MODE=oidc");
    auth = {
      mode,
      issuer: required(env, "OIDC_ISSUER"),
      clientId: required(env, "OIDC_CLIENT_ID"),
      clientSecret: env.OIDC_CLIENT_SECRET?.trim() || null,
      scopes: env.OIDC_SCOPES?.trim() || "openid profile email",
    };
  } else if (mode === "header") {
    auth = {
      mode,
      userHeader: env.AUTH_HEADER?.trim() || "Remote-User",
      emailHeader: env.AUTH_EMAIL_HEADER?.trim() || null,
      nameHeader: env.AUTH_NAME_HEADER?.trim() || null,
    };
  } else {
    auth = { mode };
  }

  return {
    host: env.HOST ?? "0.0.0.0",
    port: positiveInt(env, "PORT", 8080),
    databasePath: env.DATABASE_PATH ?? path.join(dataDir, "highlights.db"),
    webDir: env.WEB_DIR === "" ? null : (env.WEB_DIR ?? "./public"),
    publicUrl,
    auth,
    allowedUsers: (env.ALLOWED_USERS ?? "")
      .split(",")
      .map((user) => user.trim().toLowerCase())
      .filter(Boolean),
    sessionTtlDays: positiveInt(env, "SESSION_TTL_DAYS", 30),
  };
}
