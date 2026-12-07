import { expect, test } from "bun:test";
import type { Highlight } from "@/lib/store/types";
import { pickDailyHighlights } from "./pick-highlights";

const highlight = (id: number, bookId: number, lastReviewed: string | null): Highlight => ({
  id,
  bookId,
  quote: `Quote ${id}`,
  starred: false,
  date: "2026-11-01T20:00:00.000Z",
  dateAdded: "2026-11-01T20:00:00.000Z",
  lastReviewed,
});

test("a small library fills the review with the highlights seen longest ago", () => {
  const library = [
    // Due: never reviewed.
    highlight(1, 1, null),
    highlight(2, 1, null),
    // Seen this week, oldest first: 3 and 4 should fill the review.
    highlight(3, 1, "2026-12-01T08:00:00.000Z"),
    highlight(4, 1, "2026-12-02T08:00:00.000Z"),
    highlight(5, 1, "2026-12-05T08:00:00.000Z"),
    highlight(6, 1, "2026-12-06T08:00:00.000Z"),
    // A book left out of review stays out, even when the review is short.
    highlight(7, 2, null),
    highlight(8, 2, "2026-11-01T08:00:00.000Z"),
  ];
  const settings = { reviewDelay: 7, cardsPerReview: 4, excludedBooks: [2] };

  const picked = pickDailyHighlights(library, settings, new Date("2026-12-07T09:00:00.000Z"));

  expect(picked.map((h) => h.id).sort()).toEqual([1, 2, 3, 4]);
});
