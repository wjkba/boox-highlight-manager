export type List = {
  id: number;
  name: string;
  highlightIds: number[];
};

export type NewHighlight = {
  quote: string;
  starred: boolean;
  date: string;
  lastReviewed: string | null;
};

export type Highlight = {
  id: number;
  bookId: number;
  quote: string;
  starred: boolean;
  date: string;
  dateAdded: string;
  lastReviewed: string | null;
};

/** Daily review settings. Theme stays per device, outside the store. */
export type Settings = {
  /** Days a highlight waits before it can come up in daily review again. */
  reviewDelay: number;
  cardsPerReview: number;
  /** Book ids left out of daily review. */
  excludedBooks: number[];
};

/** Stored form of one setting. */
export type SettingRecord = { id: number; name: keyof Settings; value: unknown };

/** A day with a finished or skipped daily review. `id` is `date` as a YYYYMMDD number. */
export type ReviewDay = {
  id: number;
  /** Local date, YYYY-MM-DD. */
  date: string;
  /** Marked done in Settings without reviewing. Doesn't count toward the streak. */
  skipped: boolean;
};

export type Book = {
  id: number;
  bookTitle: string;
  bookAuthor: string;
};
