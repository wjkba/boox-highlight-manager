import type { Context, Hono } from "hono";
import type { UserProfile } from "../sync";

export type Auth = {
  /** The signed-in user for this request, or null. */
  authenticate(c: Context): Promise<UserProfile | null> | UserProfile | null;
  /** Where the browser can go to sign in, if this mode has a sign-in flow. */
  loginPath?: string;
  /** Routes mounted under /auth. */
  routes?: Hono;
};

/** True when `allowedUsers` is empty or contains any of the identifiers (case-insensitive). */
export function isAllowed(allowedUsers: string[], identifiers: (string | null | undefined)[]): boolean {
  if (allowedUsers.length === 0) return true;
  return identifiers.some((value) => value != null && allowedUsers.includes(value.toLowerCase()));
}
