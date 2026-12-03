import Dexie from "dexie";
import * as IDBExportImport from "indexeddb-export-import";
import type { Book, Highlight, List } from "../types";
import { DATABASE_NAME, DATABASE_SCHEMA, DATABASE_VERSION, type LocalDatabase } from "./schema";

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
  return {
    books,
    // Backups from before daily review have no lastReviewed; null means "never reviewed".
    highlights: highlights.map((highlight) =>
      typeof highlight.lastReviewed === "string" ? highlight : { ...highlight, lastReviewed: null },
    ),
    lists,
  };
}

/**
 * Validates in a disposable IndexedDB first, then replaces all tables in one
 * Dexie transaction. A failed transaction rolls back, leaving the old data.
 */
export async function replaceDatabaseFromJson(db: LocalDatabase, jsonString: string): Promise<void> {
  const snapshot = readSnapshot(jsonString);
  const staging = new Dexie(createStagingDatabaseName());
  staging.version(DATABASE_VERSION).stores(DATABASE_SCHEMA);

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

    await db.transaction("rw", db.books, db.highlights, db.lists, async () => {
      await db.books.clear();
      await db.highlights.clear();
      await db.lists.clear();
      await db.books.bulkAdd(staged.books);
      await db.highlights.bulkAdd(staged.highlights);
      await db.lists.bulkAdd(staged.lists);
    });
  } catch (error) {
    throw error instanceof Error ? error : new Error("Database replacement failed.");
  } finally {
    staging.close();
    await Dexie.delete(staging.name);
  }
}

/** Backup in the same `{ books, highlights, lists }` shape the import reads. */
export async function exportDatabaseJson(db: LocalDatabase): Promise<string> {
  const snapshot = await db.transaction("r", db.books, db.highlights, db.lists, async () => ({
    books: await db.books.toArray(),
    highlights: await db.highlights.toArray(),
    lists: await db.lists.toArray(),
  }));
  return JSON.stringify(snapshot);
}
