import type { Book, Highlight, List, NewHighlight, ReviewDay, Settings } from "./types";

export type HighlightSortField = "date" | "dateAdded" | "alphabet";
export type SortOrder = "asc" | "desc";

/** Minimal observable shape, compatible with dexie-react-hooks' useObservable. */
export interface StoreObservable<T> {
  subscribe(onNext: (value: T) => void, onError?: (error: unknown) => void): { unsubscribe(): void };
}

/**
 * Everything the app reads from and writes to its data source. The UI only
 * talks to this interface, so a backend other than the browser's IndexedDB
 * (e.g. a self-hosted server) can be swapped in without touching features.
 *
 * Callers may pass methods around detached (`const add = store.addBook`), so
 * implementations must not rely on `this`.
 */
export interface HighlightStore {
  /** Runs `querier` now and again whenever the data it read changes. */
  observe<T>(querier: () => Promise<T>): StoreObservable<T>;

  getBooks(): Promise<Book[]>;
  getBook(bookId: number): Promise<Book | undefined>;
  /** Missing ids are skipped. */
  getBooksByIds(bookIds: number[]): Promise<Book[]>;
  findBookByTitle(bookTitle: string): Promise<Book | undefined>;
  addBook(book: Omit<Book, "id">): Promise<number>;
  updateBook(bookId: number, changes: Partial<Omit<Book, "id">>): Promise<void>;
  /** Deletes the book, its highlights, and their entries in lists. */
  deleteBook(bookId: number): Promise<void>;

  getHighlights(sortField: HighlightSortField, sortOrder: SortOrder): Promise<Highlight[]>;
  getRecentHighlights(limit: number): Promise<Highlight[]>;
  getStarredHighlights(): Promise<Highlight[]>;
  getHighlight(highlightId: number): Promise<Highlight | undefined>;
  getHighlightsForBook(bookId: number): Promise<Highlight[]>;
  /** Keeps the order of `highlightIds`; missing ids are skipped. */
  getHighlightsByIds(highlightIds: number[]): Promise<Highlight[]>;
  addHighlight(highlight: Omit<Highlight, "id">): Promise<number>;
  updateHighlight(highlightId: number, changes: Partial<Omit<Highlight, "id">>): Promise<void>;
  /** Deletes the highlights and removes them from every list. */
  deleteHighlights(highlightIds: number[]): Promise<void>;
  /**
   * Marks `reviewedIds` as reviewed on `reviewedDate`, deletes `deletedIds` and
   * records `day` (YYYY-MM-DD) as a review day, atomically.
   */
  completeDailyReview(reviewedIds: number[], reviewedDate: string, deletedIds: number[], day: string): Promise<void>;
  /**
   * Adds highlights to the book matching title and author (created if needed),
   * skipping quotes that already exist. Returns true when any were skipped.
   */
  importHighlights(bookTitle: string, bookAuthor: string, highlights: NewHighlight[]): Promise<boolean>;

  getLists(): Promise<List[]>;
  getList(listId: number): Promise<List | undefined>;
  /** Missing ids are skipped. */
  getListsByIds(listIds: number[]): Promise<List[]>;
  addList(list: Omit<List, "id">): Promise<number>;
  updateList(listId: number, changes: Partial<Omit<List, "id">>): Promise<void>;
  deleteList(listId: number): Promise<void>;

  /** Daily review settings, with defaults for anything not set. */
  getSettings(): Promise<Settings>;
  updateSettings(changes: Partial<Settings>): Promise<void>;
  getReviewDays(): Promise<ReviewDay[]>;
  /** Marks `day` (YYYY-MM-DD) as reviewed or skipped, or clears it with null. */
  setReviewDay(day: string, state: "done" | "skipped" | null): Promise<void>;

  /** Full backup in the app's JSON backup format. */
  exportJson(): Promise<string>;
  /** Replaces all data with a JSON backup. Leaves data untouched on failure. */
  replaceFromJson(json: string): Promise<void>;
}
