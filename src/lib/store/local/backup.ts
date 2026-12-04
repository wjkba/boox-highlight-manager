import Dexie from "dexie";
import * as IDBExportImport from "indexeddb-export-import";
import type { Book, Highlight, List, ReviewDay, SettingRecord } from "../types";
import { DATABASE_NAME, LIBRARY_SCHEMA, type LocalDatabase } from "./schema";

async function importFromJson(
  db: IDBDatabase,
  jsonString: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    IDBExportImport.importFromJsonString(db, jsonString, (err: Error) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

type DatabaseSnapshot = {
  books: Book[];
  highlights: Highlight[];
  lists: List[];
  /** Optional: backups from before settings sync don't have them. */
  settings?: SettingRecord[];
  reviewDays?: ReviewDay[];
};

let stagingDatabaseSequence = 0;

function createStagingDatabaseName(): string {
  stagingDatabaseSequence = (stagingDatabaseSequence + 1) % 0x1000000;
  const randomValues = new Uint32Array(2);
  try {
    // getRandomValues is supported by older browsers that do not expose
    // crypto.randomUUID. The fallback still combines time, a module-local
    // sequence, and two random values to avoid reusing a staging name.
    if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random values unavailable.");
    globalThis.crypto.getRandomValues(randomValues);
  } catch {
    randomValues[0] = Math.floor(Math.random() * 0x100000000);
    randomValues[1] = Math.floor(Math.random() * 0x100000000);
  }
  return `${DATABASE_NAME}-import-${Date.now().toString(36)}-${stagingDatabaseSequence.toString(36)}-${randomValues[0].toString(36)}-${randomValues[1].toString(36)}`;
}

function readSnapshot(jsonString: string): DatabaseSnapshot {
  let value: unknown;
  try {
    value = JSON.parse(jsonString);
  } catch {
    throw new Error("This file is not valid database JSON.");
  }
  if (!value || typeof value !== "object") {
    throw new Error("The database file has an invalid format.");
  }
  const snapshot = value as Record<string, unknown>;
  if (!["books", "highlights", "lists"].every((name) => Array.isArray(snapshot[name]))) {
    throw new Error("The database file is missing one or more required tables.");
  }
  const books = snapshot.books as Book[];
  const highlights = snapshot.highlights as Highlight[];
  const lists = snapshot.lists as List[];
  const ids = new Set<number>();
  if (!books.every((book) => Number.isInteger(book?.id) && typeof book.bookTitle === "string" && typeof book.bookAuthor === "string")) {
    throw new Error("The database file contains an invalid book record.");
  }
  books.forEach((book) => { ids.add(book.id); });
  if (!highlights.every((highlight) => Number.isInteger(highlight?.id) && ids.has(highlight.bookId) &&
      typeof highlight.quote === "string" && typeof highlight.date === "string" &&
      typeof highlight.dateAdded === "string" && typeof highlight.starred === "boolean")) {
    throw new Error("The database file contains an invalid highlight record.");
  }
  if (!lists.every((list) => Number.isInteger(list?.id) && typeof list.name === "string" &&
      Array.isArray(list.highlightIds) && list.highlightIds.every((id) => Number.isInteger(id)))) {
    throw new Error("The database file contains an invalid list record.");
  }
  const settings = snapshot.settings as SettingRecord[] | undefined;
  if (settings !== undefined && !(Array.isArray(settings) &&
      settings.every((setting) => Number.isInteger(setting?.id) && typeof setting.name === "string"))) {
    throw new Error("The database file contains invalid settings.");
  }
  const reviewDays = snapshot.reviewDays as ReviewDay[] | undefined;
  if (reviewDays !== undefined && !(Array.isArray(reviewDays) &&
      reviewDays.every((day) => Number.isInteger(day?.id) && typeof day.date === "string" && typeof day.skipped === "boolean"))) {
    throw new Error("The database file contains an invalid review day.");
  }
  return {
    books,
    // Backups from before daily review have no lastReviewed; null means "never reviewed".
    highlights: highlights.map((highlight) =>
      typeof highlight.lastReviewed === "string" ? highlight : { ...highlight, lastReviewed: null },
    ),
    lists,
    settings,
    reviewDays,
  };
}

/**
 * Validates in a disposable IndexedDB first, then replaces all tables in one
 * Dexie transaction. A failed transaction rolls back, leaving the old data.
 */
export async function replaceDatabaseFromJson(db: LocalDatabase, jsonString: string): Promise<void> {
  const snapshot = readSnapshot(jsonString);
  const staging = new Dexie(createStagingDatabaseName());
  staging.version(1).stores(LIBRARY_SCHEMA);

  try {
    await staging.open();
    await importFromJson(staging.backendDB(), jsonString);
    const staged = {
      books: await staging.table<Book>("books").toArray(),
      highlights: await staging.table<Highlight>("highlights").toArray(),
      lists: await staging.table<List>("lists").toArray(),
    };
    if (staged.books.length !== snapshot.books.length ||
        staged.highlights.length !== snapshot.highlights.length ||
        staged.lists.length !== snapshot.lists.length) {
      throw new Error("The database file contains records that could not be imported.");
    }
    const stagedHighlightIds = new Set(staged.highlights.map(({ id }) => id));
    if (!staged.lists.every((list) => list.highlightIds.every((id) => stagedHighlightIds.has(id)))) {
      throw new Error("The database file contains a list with a missing highlight.");
    }

    await db.transaction("rw", [db.books, db.highlights, db.lists, db.settings, db.reviewDays], async () => {
      await db.books.clear();
      await db.highlights.clear();
      await db.lists.clear();
      await db.books.bulkAdd(staged.books);
      await db.highlights.bulkAdd(staged.highlights);
      await db.lists.bulkAdd(staged.lists);
      // An older backup without settings keeps the current ones.
      if (snapshot.settings) {
        await db.settings.clear();
        await db.settings.bulkAdd(snapshot.settings);
      }
      if (snapshot.reviewDays) {
        await db.reviewDays.clear();
        await db.reviewDays.bulkAdd(snapshot.reviewDays);
      }
    });
  } catch (error) {
    throw error instanceof Error ? error : new Error("Database replacement failed.");
  } finally {
    staging.close();
    await Dexie.delete(staging.name);
  }
}

/**
 * Backup in the shape the import reads: `{ books, highlights, lists }`, plus
 * `settings` and `reviewDays`, which older versions ignore.
 */
export async function exportDatabaseJson(db: LocalDatabase): Promise<string> {
  const snapshot = await db.transaction("r", [db.books, db.highlights, db.lists, db.settings, db.reviewDays], async () => ({
    books: await db.books.toArray(),
    highlights: await db.highlights.toArray(),
    lists: await db.lists.toArray(),
    settings: await db.settings.toArray(),
    reviewDays: await db.reviewDays.toArray(),
  }));
  return JSON.stringify(snapshot);
}
