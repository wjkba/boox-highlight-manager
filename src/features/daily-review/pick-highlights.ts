import type { Highlight, Settings } from "@/lib/store/types";

function shuffle<T>(items: T[], random: () => number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

/**
 * Today's review: a random pick of highlights not seen for `reviewDelay` days.
 * A small library may not have enough of those, so the review is filled up
 * with the ones seen longest ago instead of coming up short or empty.
 */
export function pickDailyHighlights(
  highlights: Highlight[],
  { reviewDelay, cardsPerReview, excludedBooks }: Settings,
  now: Date,
  random = Math.random,
): Highlight[] {
  const delayDate = new Date(now);
  delayDate.setDate(delayDate.getDate() - reviewDelay);
  const included = highlights.filter((highlight) => !excludedBooks.includes(highlight.bookId));
  const isDue = (highlight: Highlight) =>
    highlight.lastReviewed === null || new Date(highlight.lastReviewed) < delayDate;

  const picked = shuffle(included.filter(isDue), random).slice(0, cardsPerReview);
  const seenLongestAgo = included
    .filter((highlight) => !isDue(highlight))
    .sort((a, b) => (a.lastReviewed ?? "").localeCompare(b.lastReviewed ?? ""));
  return [...picked, ...seenLongestAgo].slice(0, cardsPerReview);
}
