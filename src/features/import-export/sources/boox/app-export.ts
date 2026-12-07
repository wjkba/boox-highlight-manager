import type { NewHighlight } from "@/lib/store";
import type { ParsedBook, ParsedExport } from "../types";
import { cleanText, UNKNOWN_DATE } from "../text";
import { tidyBooxAuthor, tidyBooxTitle } from "./title";

/**
 * The file the Highlights Export app (android/) saves on a Boox: every NeoReader
 * highlight from every book. Keep this in step with ExportFile.kt.
 */
const FORMAT = "eink-highlights-boox";

type AppHighlight = { quote?: unknown; note?: unknown; createdAt?: unknown };
type AppBook = { title?: unknown; author?: unknown; highlights?: unknown };

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function isoDate(value: unknown): string {
  const date = new Date(typeof value === "string" ? value : NaN);
  return Number.isNaN(date.getTime()) ? UNKNOWN_DATE : date.toISOString();
}

export function parseBooxAppExport(content: string): ParsedExport {
  let file: { format?: unknown; books?: unknown };
  try {
    file = JSON.parse(content);
  } catch {
    throw new Error("This JSON file can't be read.");
  }
  if (file?.format !== FORMAT || !Array.isArray(file.books)) {
    throw new Error("This JSON file isn't from the Highlights Export app.");
  }

  let skippedNotes = 0;
  const books: ParsedBook[] = [];
  for (const book of file.books as AppBook[]) {
    if (!Array.isArray(book?.highlights)) continue;
    const highlights: NewHighlight[] = [];
    for (const highlight of book.highlights as AppHighlight[]) {
      const quote = cleanText(text(highlight?.quote));
      if (!quote) continue;
      if (text(highlight.note)) skippedNotes++;
      highlights.push({ quote, date: isoDate(highlight.createdAt), starred: false, lastReviewed: null });
    }
    if (highlights.length === 0) continue;
    // NeoReader falls back to the file name for books without a title, so tidy it like a TXT export.
    const bookAuthor = tidyBooxAuthor(text(book.author));
    books.push({ bookTitle: tidyBooxTitle(text(book.title), bookAuthor), bookAuthor, highlights });
  }
  return { books, skippedNotes };
}
