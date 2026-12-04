import type Dexie from "dexie";
import type { EntityTable } from "dexie";
import type { Book, Highlight, List, ReviewDay, SettingRecord } from "../types";

// Existing users' data lives under this name. Only ever add tables in a new
// version; never rename or drop existing ones.
export const DATABASE_NAME = "HighlightsDatabase";
/** The library tables, also the shape of a backup's required part. */
export const LIBRARY_SCHEMA = {
  highlights: "++id, bookId, quote, starred, date, dateAdded, lastReviewed, lists",
  books: "++id, bookTitle, bookAuthor",
  lists: "++id, name, highlightIds",
};
// Version 4 added settings and reviewDays (before that they lived in localStorage).
export const DATABASE_VERSION = 4;
export const DATABASE_SCHEMA = {
  ...LIBRARY_SCHEMA,
  settings: "id",
  reviewDays: "id",
};

export type LocalDatabase = Dexie & {
  highlights: EntityTable<Highlight, "id">;
  books: EntityTable<Book, "id">;
  lists: EntityTable<List, "id">;
  settings: EntityTable<SettingRecord, "id">;
  reviewDays: EntityTable<ReviewDay, "id">;
};

/**
 * Local cache used when the app runs against a sync server. A separate database
 * from the browser-only one: ids are generated on the device (see newRecordId)
 * instead of auto-incremented, and unsynced writes are queued in `_pending`.
 */
export const SYNC_DATABASE_NAME = "HighlightsSync";
// Version 2 added settings and reviewDays.
export const SYNC_DATABASE_VERSION = 2;
export const SYNC_DATABASE_SCHEMA = {
  highlights: "id, bookId, quote, starred, date, dateAdded, lastReviewed, lists",
  books: "id, bookTitle, bookAuthor",
  lists: "id, name, highlightIds",
  settings: "id",
  reviewDays: "id",
  _pending: "key",
  _meta: "key",
};
