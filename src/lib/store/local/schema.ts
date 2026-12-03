import type Dexie from "dexie";
import type { EntityTable } from "dexie";
import type { Book, Highlight, List } from "../types";

// The database name and version must stay as they are: existing users' data
// lives under them.
export const DATABASE_NAME = "HighlightsDatabase";
export const DATABASE_VERSION = 3;
export const DATABASE_SCHEMA = {
  highlights: "++id, bookId, quote, starred, date, dateAdded, lastReviewed, lists",
  books: "++id, bookTitle, bookAuthor",
  lists: "++id, name, highlightIds",
};

export type LocalDatabase = Dexie & {
  highlights: EntityTable<Highlight, "id">;
  books: EntityTable<Book, "id">;
  lists: EntityTable<List, "id">;
};

/**
 * Local cache used when the app runs against a sync server. A separate database
 * from the browser-only one: ids are generated on the device (see newRecordId)
 * instead of auto-incremented, and unsynced writes are queued in `_pending`.
 */
export const SYNC_DATABASE_NAME = "HighlightsSync";
export const SYNC_DATABASE_VERSION = 1;
export const SYNC_DATABASE_SCHEMA = {
  highlights: "id, bookId, quote, starred, date, dateAdded, lastReviewed, lists",
  books: "id, bookTitle, bookAuthor",
  lists: "id, name, highlightIds",
  _pending: "key",
  _meta: "key",
};
