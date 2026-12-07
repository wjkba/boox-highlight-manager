import { store, toLocalDay } from "@/lib/store";
import { pickDailyHighlights } from "./pick-highlights";

export const getReviewBook = (bookId: number) => store.getBook(bookId);
export const setHighlightStarred = (highlightId: number, starred: boolean) => store.updateHighlight(highlightId, { starred });
export const getReviewDays = () => store.getReviewDays();
export const hasHighlights = async () => (await store.getRecentHighlights(1)).length > 0;

/** Saves a finished review: reviewed and deleted highlights, plus today as a review day. */
export function completeDailyReview(reviewedIds: number[], deletedIds: number[]) {
  const now = new Date();
  return store.completeDailyReview(reviewedIds, now.toISOString(), deletedIds, toLocalDay(now));
}

export async function getDailyReviewQuotes() {
  const [settings, highlights] = await Promise.all([store.getSettings(), store.getHighlights("date", "asc")]);
  return pickDailyHighlights(highlights, settings, new Date());
}
