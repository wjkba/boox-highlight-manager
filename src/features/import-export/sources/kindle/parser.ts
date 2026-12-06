/**
 * Kindle "My Clippings.txt": every highlight, note and bookmark made on the
 * device, for all books, appended in the order they were made. Each entry is
 *
 *   Title (Author)
 *   - Your Highlight on page 12 | location 170-172 | Added on Monday, 3 January 2022 14:13:32
 *
 *   The highlighted text
 *   ==========
 *
 * The second line is written in the device language and its layout changed
 * between Kindle generations, so the parser reads as little of it as it can.
 */
import type { NewHighlight } from "@/lib/store";
import type { ParsedBook, ParsedExport } from "../types";
import { cleanText, UNKNOWN_DATE } from "../text";
import { parseKindleDate } from "./date";

const ENTRY_SEPARATOR = "==========";

// Entry types in the languages a Kindle can be set to. Anything that is neither
// a bookmark nor a note, but has text, counts as a highlight.
const BOOKMARK = /bookmark|lesezeichen|signet|marcador|segnalibro|bladwijzer|закладка|ブックマーク|书签/i;
const NOTE = /\bnote\b|notiz|\bnota\b|notitie|заметка|メモ|笔记/i;
/** The text Kindle saves instead of a highlight once a book's clipping limit is reached. */
const CLIPPING_LIMIT_NOTICE = /^<[^<>]*>$/;

type Location = { start: number; end: number };
type Clipping = NewHighlight & { location: Location | null };

/** "Title (Author)"; the author is the last parenthesised part, since titles have their own. */
function parseTitleLine(line: string): Pick<ParsedBook, "bookTitle" | "bookAuthor"> {
  const match = /^(.*\S)\s*\(([^()]*)\)$/.exec(line);
  return match ? { bookTitle: match[1], bookAuthor: match[2].trim() } : { bookTitle: line, bookAuthor: "" };
}

/** "location 1524-1526", or "Loc. 1524-26" on older Kindles. Page numbers when that's all there is. */
function parseLocation(metaParts: string[]): Location | null {
  const match = /(\d+)(?:-(\d+))?\D*$/.exec(metaParts.join("|"));
  if (!match) return null;
  const [, start, end = start] = match;
  // Older Kindles shorten the end to the digits that change: 1524-26 is 1524-1526.
  const fullEnd = end.length < start.length ? start.slice(0, start.length - end.length) + end : end;
  return { start: Number(start), end: Number(fullEnd) };
}

const overlaps = (a: Location | null, b: Location | null) => !!a && !!b && a.start <= b.end && b.start <= a.end;

/**
 * Adds a highlight to its book's list. Changing a highlight on a Kindle appends
 * a new entry and keeps the old one, so of two overlapping entries where one
 * contains the other, only the longer stays. Keeping the longer one never loses
 * text, whichever way the highlight was changed.
 */
function addClipping(clippings: Clipping[], clipping: Clipping) {
  const index = clippings.findIndex(
    (other) =>
      other.quote === clipping.quote ||
      (overlaps(other.location, clipping.location) &&
        (other.quote.includes(clipping.quote) || clipping.quote.includes(other.quote))),
  );
  if (index === -1) clippings.push(clipping);
  else if (clipping.quote.length > clippings[index].quote.length) clippings[index] = clipping;
}

export function parseKindleClippings(content: string): ParsedExport {
  const books = new Map<string, Clipping[]>();
  let entries = 0;
  let skippedNotes = 0;

  const text = content.replace(/\uFEFF/g, "").replace(/\r\n?/g, "\n");
  for (const block of text.split(ENTRY_SEPARATOR)) {
    const [titleLine, meta = "", ...body] = block.replace(/^\s+/, "").split("\n");
    if (!titleLine?.trim() || !meta.startsWith("- ")) continue;
    entries++;

    // Ebooks hide soft hyphens and zero-width spaces inside words; they'd break search.
    const quote = cleanText(body.join("\n").replace(/[\u00ad\u200b]/g, ""));
    const [kind, ...metaParts] = meta.slice(2).split("|");
    if (!quote || CLIPPING_LIMIT_NOTICE.test(quote) || BOOKMARK.test(kind)) continue;
    if (NOTE.test(kind)) {
      skippedNotes++;
      continue;
    }

    const added = metaParts.pop() ?? kind;
    const key = titleLine.trim();
    const clippings = books.get(key) ?? [];
    books.set(key, clippings);
    addClipping(clippings, {
      quote,
      date: parseKindleDate(added) ?? UNKNOWN_DATE,
      starred: false,
      lastReviewed: null,
      location: parseLocation([kind, ...metaParts]),
    });
  }

  if (entries === 0) throw new Error("This doesn't look like a Kindle My Clippings.txt file.");

  return {
    // Newest first: the book someone just finished is at the end of the file.
    books: [...books].reverse().map(([titleLine, clippings]) => ({
      ...parseTitleLine(titleLine),
      highlights: clippings.map(({ quote, date, starred, lastReviewed }) => ({ quote, date, starred, lastReviewed })),
    })),
    skippedNotes,
  };
}
