import { z } from "zod";
import { bookSchema, highlightSchema, listSchema, reviewDaySchema, settingSchema } from "./records";

/**
 * Sync protocol. The server is a versioned per-user record log: every write
 * gets the next version number, and clients pull everything after the last
 * version they saw (their cursor). Conflicts resolve last-write-wins per record,
 * in the order writes reach the server. A null `data` is a deletion.
 */
export const COLLECTIONS = ["books", "highlights", "lists", "settings", "reviewDays"] as const;
export type Collection = (typeof COLLECTIONS)[number];

const idMatches = (value: { id: number; data: { id: number } | null }) => value.data === null || value.data.id === value.id;
const idMismatch = "data.id must match id";

export const changeSchema = z.union([
  z.object({ collection: z.literal("books"), id: z.int(), data: bookSchema.nullable() }).refine(idMatches, idMismatch),
  z.object({ collection: z.literal("highlights"), id: z.int(), data: highlightSchema.nullable() }).refine(idMatches, idMismatch),
  z.object({ collection: z.literal("lists"), id: z.int(), data: listSchema.nullable() }).refine(idMatches, idMismatch),
  z.object({ collection: z.literal("settings"), id: z.int(), data: settingSchema.nullable() }).refine(idMatches, idMismatch),
  z.object({ collection: z.literal("reviewDays"), id: z.int(), data: reviewDaySchema.nullable() }).refine(idMatches, idMismatch),
]);
export type Change = z.infer<typeof changeSchema>;

/** Most changes a client may push in one request. */
export const MAX_PUSH_CHANGES = 1000;

export const syncRequestSchema = z.object({
  cursor: z.int().nonnegative(),
  /** The `epoch` from the last response; a mismatch means the cursor is meaningless now. */
  epoch: z.string().max(64).optional(),
  changes: z.array(changeSchema).max(MAX_PUSH_CHANGES),
});
export type SyncRequest = z.infer<typeof syncRequestSchema>;

export type SyncResponse = {
  /** Version to send as `cursor` next time. */
  cursor: number;
  /** Changes after the request cursor, excluding the ones this request pushed. */
  changes: Change[];
  /** More changes are waiting; sync again with the new cursor. */
  more: boolean;
  /**
   * The cursor no longer matches the server's history (restored database or
   * server restart): drop local data not pending upload; this response starts over from 0.
   */
  reset: boolean;
  /** Changes whenever the server's history may have been replaced. Send it back with the next request. */
  epoch: string;
};

export type AuthMode = "none" | "header" | "oidc";

export type MeResponse = {
  user: { id: string; name: string | null; email: string | null };
  auth: AuthMode;
  version: string;
};

export type UnauthorizedResponse = {
  error: "unauthorized";
  /** Where to send the browser to sign in, when the server can do that. */
  login?: string;
};

/** Server-sent event names on /api/events. */
export const SYNC_EVENT = "version";
