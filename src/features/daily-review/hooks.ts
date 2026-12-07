import { useStoreQuery } from "@/lib/store";
import { getReviewBook, getReviewDays, hasHighlights } from "./api";
import { reviewStatus, type ReviewStatus } from "./streak";

export type { ReviewStatus } from "./streak";

/** Undefined while loading. */
export const useHasHighlights = () => useStoreQuery(hasHighlights);
export const useReviewBook = (bookId: number | undefined) =>
  useStoreQuery(async () => (bookId === undefined ? undefined : getReviewBook(bookId)), [bookId]);

/** Today's review state and streak, kept up to date as reviews sync in. Undefined while loading. */
export function useReviewStatus(): ReviewStatus | undefined {
  const days = useStoreQuery(getReviewDays);
  return days && reviewStatus(days, new Date());
}
