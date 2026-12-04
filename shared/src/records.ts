import { z } from "zod";

/**
 * Record shapes shared by the web app and the sync server. Objects are loose so
 * fields written by older app versions survive a round trip through the server.
 */
const id = z.int();

export const bookSchema = z.looseObject({
  id,
  bookTitle: z.string(),
  bookAuthor: z.string(),
});

export const highlightSchema = z.looseObject({
  id,
  bookId: id,
  quote: z.string(),
  starred: z.boolean(),
  date: z.string(),
  dateAdded: z.string(),
  lastReviewed: z.string().nullable(),
});

export const listSchema = z.looseObject({
  id,
  name: z.string(),
  highlightIds: z.array(id),
});

/** One app setting per record, so settings changed on different devices don't overwrite each other. */
export const settingSchema = z.looseObject({
  id,
  name: z.string(),
  value: z.unknown(),
});

/** A day with a finished or skipped daily review. The id is the date as YYYYMMDD, so every device writes the same record. */
export const reviewDaySchema = z.looseObject({
  id,
  date: z.string(),
  skipped: z.boolean(),
});

export type Book = z.infer<typeof bookSchema>;
export type Highlight = z.infer<typeof highlightSchema>;
export type List = z.infer<typeof listSchema>;
