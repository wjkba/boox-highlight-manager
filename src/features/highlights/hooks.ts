import { useStoreQuery, type Highlight } from "@/lib/store";
import { getAllHighlights, getBooksForHighlights, getHighlight, getHighlightBook, getHighlightsForBook, getRecentHighlights, getStarredHighlights } from "./api";

export const useRecentHighlights = () => useStoreQuery(getRecentHighlights);
export const useAllHighlights = (sortOption: string, sortOrder: "asc" | "desc") =>
  useStoreQuery(() => getAllHighlights(sortOption, sortOrder), [sortOption, sortOrder]);
export const useStarredHighlights = () => useStoreQuery(getStarredHighlights);
/** undefined while loading, null when the highlight does not exist. */
export const useHighlight = (highlightId: number) => useStoreQuery(async () => (await getHighlight(highlightId)) ?? null, [highlightId]);
export const useHighlightBook = (bookId: number | undefined) =>
  useStoreQuery(async () => (bookId === undefined ? undefined : getHighlightBook(bookId)), [bookId]);
export const useBookHighlights = (bookId: number) => useStoreQuery(() => getHighlightsForBook(bookId), [bookId]);
export const useHighlightBooks = (highlights: Highlight[]) => useStoreQuery(() => getBooksForHighlights(highlights), [highlights]);
