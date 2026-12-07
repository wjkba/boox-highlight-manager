import type { ImportSource, ParsedBook, ParsedExport } from "./types";

export type ExportFile = { name: string; content: string };

/** Several export files read as one import. Files that can't be parsed are listed, not fatal. */
export type CombinedExport = ParsedExport & { unreadable: string[] };

const bookKey = ({ bookTitle, bookAuthor }: ParsedBook) => `${bookTitle.toLowerCase()}\n${bookAuthor.toLowerCase()}`;

/**
 * Parses each file and merges books that appear in more than one, so exporting
 * the same Boox book twice shows up once. Quotes repeated across files are kept
 * once; saving skips them anyway, but the review count should match.
 */
export function combineExports(source: ImportSource, files: ExportFile[]): CombinedExport {
  const books = new Map<string, ParsedBook>();
  const unreadable: string[] = [];
  let skippedNotes = 0;

  for (const file of files) {
    let parsed: ParsedExport;
    try {
      parsed = source.parse(file.content, file.name);
    } catch {
      unreadable.push(file.name);
      continue;
    }
    if (parsed.books.length === 0) unreadable.push(file.name);
    skippedNotes += parsed.skippedNotes;
    for (const book of parsed.books) {
      const key = bookKey(book);
      const existing = books.get(key);
      if (!existing) {
        books.set(key, { ...book, highlights: [...book.highlights] });
        continue;
      }
      const quotes = new Set(existing.highlights.map(({ quote }) => quote));
      existing.highlights.push(...book.highlights.filter(({ quote }) => !quotes.has(quote)));
    }
  }

  return { books: [...books.values()], skippedNotes, unreadable };
}
