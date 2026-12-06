import type { NewHighlight } from "@/lib/store";
import type { ParsedBook } from "../types";
import { cleanText, UNKNOWN_DATE } from "../text";

type KoReaderEntry = { text?: unknown; time?: unknown };
type KoReaderDocument = {
  entries?: unknown;
  title?: unknown;
  author?: unknown;
};

function filenameMetadata(fileName = "") {
  const name = fileName.split(/[\\/]/).pop()?.replace(/\.json$/i, "") ?? "";
  const withoutTimestamp = name.replace(/^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\s+/, "");
  const parts = withoutTimestamp.split(" - ").map((part) => part.trim());
  return parts.length >= 2
    ? { bookAuthor: parts[0], bookTitle: parts.slice(1).join(" - ") }
    : { bookAuthor: "", bookTitle: withoutTimestamp };
}

function dateFromSeconds(value: unknown): string {
  // KOReader stores Unix seconds.
  const seconds = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(seconds)) return UNKNOWN_DATE;
  const date = new Date(seconds * 1000);
  return Number.isNaN(date.getTime()) ? UNKNOWN_DATE : date.toISOString();
}

export function parseKoreaderText(content: string, fileName?: string): ParsedBook {
  let document: KoReaderDocument;
  try {
    document = JSON.parse(content) as KoReaderDocument;
  } catch {
    throw new Error("Invalid KOReader JSON file.");
  }
  if (!document || typeof document !== "object" || !Array.isArray(document.entries) || document.entries.length === 0) {
    throw new Error("KOReader JSON must contain a nonempty entries array.");
  }

  const fallback = filenameMetadata(fileName);
  const bookTitle = typeof document.title === "string" && document.title.trim() ? document.title.trim() : fallback.bookTitle;
  const bookAuthor = typeof document.author === "string" && document.author.trim() ? document.author.trim() : fallback.bookAuthor;
  const highlights: NewHighlight[] = [];
  for (const entry of document.entries as KoReaderEntry[]) {
    if (!entry || typeof entry !== "object" || typeof entry.text !== "string") continue;
    const quote = cleanText(entry.text);
    if (!quote) continue;
    highlights.push({ quote, date: dateFromSeconds(entry.time), starred: false, lastReviewed: null });
  }
  return { bookTitle, bookAuthor, highlights };
}
