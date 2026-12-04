import Dexie, { liveQuery } from "dexie";
import type { HighlightStore } from "../store";
import { reviewDayId, SETTING_RECORD_IDS, settingRecords, settingsFromRecords } from "../settings";
import type { Book, Highlight, List } from "../types";
import { exportDatabaseJson, replaceDatabaseFromJson } from "./backup";
import { DATABASE_NAME, DATABASE_SCHEMA, DATABASE_VERSION, type LocalDatabase } from "./schema";

const normalizeBookPart = (value: string) =>
  value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLowerCase();

const present = <T>(value: T | undefined): value is T => value !== undefined;

/** Browser-only storage, the default. Data never leaves the device. */
export function createLocalStore(): HighlightStore {
  const db = new Dexie(DATABASE_NAME) as LocalDatabase;
  db.version(DATABASE_VERSION).stores(DATABASE_SCHEMA);
  return createDexieStore(db);
}

/** HighlightStore over a Dexie database with the app's tables. */
export function createDexieStore(db: LocalDatabase): HighlightStore {

  /** Removes highlight ids from every list. Call inside a rw transaction on lists. */
  async function removeFromLists(highlightIds: Iterable<number>) {
    const removed = new Set(highlightIds);
    if (removed.size === 0) return;
    const lists = await db.lists.toArray();
    const changed = lists
      .map((list) => ({ ...list, highlightIds: list.highlightIds.filter((id) => !removed.has(id)) }))
      .filter((list, index) => list.highlightIds.length !== lists[index].highlightIds.length);
    if (changed.length > 0) await db.lists.bulkPut(changed);
  }

  return {
    observe: (querier) => liveQuery(querier),

    getBooks: () => db.books.toArray(),
    getBook: (bookId) => db.books.get(bookId),
    getBooksByIds: async (bookIds) => (await db.books.bulkGet(bookIds)).filter(present),
    findBookByTitle: (bookTitle) => db.books.get({ bookTitle }),
    addBook: (book) => db.books.add(book as Book),
    updateBook: async (bookId, changes) => {
      await db.books.update(bookId, changes);
    },
    deleteBook: (bookId) =>
      db.transaction("rw", db.books, db.highlights, db.lists, async () => {
        const highlightIds = await db.highlights.where("bookId").equals(bookId).primaryKeys();
        await removeFromLists(highlightIds);
        await db.highlights.bulkDelete(highlightIds);
        await db.books.delete(bookId);
      }),

    getHighlights: (sortField, sortOrder) => {
      const index = sortField === "dateAdded" ? "dateAdded" : sortField === "alphabet" ? "quote" : "date";
      const query = db.highlights.orderBy(index);
      return (sortOrder === "desc" ? query.reverse() : query).toArray();
    },
    getRecentHighlights: (limit) => db.highlights.orderBy("dateAdded").reverse().limit(limit).toArray(),
    getStarredHighlights: () => db.highlights.filter((highlight) => highlight.starred === true).toArray(),
    getHighlight: (highlightId) => db.highlights.get(highlightId),
    getHighlightsForBook: (bookId) => db.highlights.where("bookId").equals(bookId).toArray(),
    getHighlightsByIds: async (highlightIds) => (await db.highlights.bulkGet(highlightIds)).filter(present),
    addHighlight: (highlight) => db.highlights.add(highlight as Highlight),
    updateHighlight: async (highlightId, changes) => {
      await db.highlights.update(highlightId, changes);
    },
    deleteHighlights: (highlightIds) =>
      db.transaction("rw", db.lists, db.highlights, async () => {
        await removeFromLists(highlightIds);
        await db.highlights.bulkDelete(highlightIds);
      }),
    completeDailyReview: (reviewedIds, reviewedDate, deletedIds, day) =>
      db.transaction("rw", db.lists, db.highlights, db.reviewDays, async () => {
        await Promise.all(reviewedIds.map((id) => db.highlights.update(id, { lastReviewed: reviewedDate })));
        await removeFromLists(deletedIds);
        await db.highlights.bulkDelete(deletedIds);
        await db.reviewDays.put({ id: reviewDayId(day), date: day, skipped: false });
      }),
    importHighlights: (bookTitle, bookAuthor, highlights) =>
      db.transaction("rw", db.books, db.highlights, async () => {
        const title = normalizeBookPart(bookTitle);
        const author = normalizeBookPart(bookAuthor);
        const matchingBooks = (await db.books.toArray()).filter(
          (book) => normalizeBookPart(book.bookTitle) === title && normalizeBookPart(book.bookAuthor) === author,
        );
        const canonicalBook = matchingBooks.sort((first, second) => first.id - second.id)[0];
        const bookId = canonicalBook?.id ?? (await db.books.add({ bookTitle, bookAuthor } as Book));
        const duplicateIds = matchingBooks.filter((book) => book.id !== bookId).map(({ id }) => id);

        if (duplicateIds.length > 0) {
          const duplicateHighlights = await db.highlights.where("bookId").anyOf(duplicateIds).toArray();
          await db.highlights.bulkPut(duplicateHighlights.map((highlight) => ({ ...highlight, bookId })));
          await db.books.bulkDelete(duplicateIds);
        }

        const existing = await db.highlights.where("quote").anyOf(highlights.map(({ quote }) => quote)).toArray();
        const quotes = new Set(existing.map(({ quote }) => quote));
        const dateAdded = new Date().toISOString();
        const fresh = highlights
          .filter(({ quote }) => {
            if (quotes.has(quote)) return false;
            quotes.add(quote);
            return true;
          })
          .map((highlight) => ({ ...highlight, bookId, dateAdded }) as Highlight);
        await db.highlights.bulkAdd(fresh);
        return fresh.length !== highlights.length;
      }),

    getLists: () => db.lists.toArray(),
    getList: (listId) => db.lists.get(listId),
    getListsByIds: async (listIds) => (await db.lists.bulkGet(listIds)).filter(present),
    addList: (list) => db.lists.add(list as List),
    updateList: async (listId, changes) => {
      await db.lists.update(listId, changes);
    },
    deleteList: (listId) => db.lists.delete(listId),

    getSettings: async () => settingsFromRecords(await db.settings.bulkGet(SETTING_RECORD_IDS)),
    updateSettings: async (changes) => {
      await db.settings.bulkPut(settingRecords(changes));
    },
    getReviewDays: () => db.reviewDays.toArray(),
    setReviewDay: async (day, state) => {
      const id = reviewDayId(day);
      if (state === null) await db.reviewDays.delete(id);
      else await db.reviewDays.put({ id, date: day, skipped: state === "skipped" });
    },

    exportJson: () => exportDatabaseJson(db),
    replaceFromJson: (json) => replaceDatabaseFromJson(db, json),
  };
}
