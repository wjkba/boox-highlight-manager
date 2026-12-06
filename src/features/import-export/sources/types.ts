import type { NewHighlight } from "@/lib/store";

export type ParsedBook = {
  bookTitle: string;
  bookAuthor: string;
  highlights: NewHighlight[];
};

/** Everything one export file holds. Kindle files cover many books, the others one. */
export type ParsedExport = {
  books: ParsedBook[];
  /** Notes found in the file. Highlights have no place for them yet, so they're left out. */
  skippedNotes: number;
};

export type ImportSourceId = "kindle" | "boox" | "koreader";

export type ImportSource = {
  id: ImportSourceId;
  /** Value for the file input's `accept`. */
  accept: string;
  /** Throws an Error worded for the reader when the file isn't this kind of export. */
  parse: (content: string, fileName: string) => ParsedExport;
};
