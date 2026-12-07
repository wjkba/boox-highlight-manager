import { store, toLocalDay } from "@/lib/store";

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
  const { reviewDelay, cardsPerReview, excludedBooks } = await store.getSettings();
  const highlights = await store.getHighlights("date", "asc");
  const delayDate = new Date();
  delayDate.setDate(delayDate.getDate() - reviewDelay);
  const dailyReviewable = highlights.filter((highlight) => {
    if (excludedBooks.includes(highlight.bookId)) return false;
    return highlight.lastReviewed === null || new Date(highlight.lastReviewed) < delayDate;
  });
  const shuffled = [...dailyReviewable];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }
  return shuffled.slice(0, cardsPerReview);
}
