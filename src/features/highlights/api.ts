import { store, type HighlightSortField, type SortOrder } from "@/lib/store";

export const findBook = (bookTitle: string) => store.findBookByTitle(bookTitle);
export const addBook = store.addBook;

/**
 * The three newest highlights, from different books where the newest ones allow it:
 * after importing many books at once, the newest three would all be from the last book.
 */
export async function getRecentHighlights() {
  const recent = await store.getRecentHighlights(200);
  const picked: typeof recent = [];
  const books = new Set<number>();
  for (const highlight of recent) {
    if (picked.length === 3) break;
    if (books.has(highlight.bookId)) continue;
    books.add(highlight.bookId);
    picked.push(highlight);
  }
  // Fewer than three books: fill up with the next newest.
  const rest = recent.filter((highlight) => !picked.includes(highlight));
  return [...picked, ...rest].slice(0, 3);
}
export const getAllHighlights = (sortOption: string, sortOrder: SortOrder) =>
  store.getHighlights(sortOption as HighlightSortField, sortOrder);
export const getStarredHighlights = () => store.getStarredHighlights();
export const getHighlight = (highlightId: number) => store.getHighlight(highlightId);
export const getHighlightBook = (bookId: number) => store.getBook(bookId);
export const getHighlightsForBook = (bookId: number) => store.getHighlightsForBook(bookId);
export const getBooksForHighlights = async (highlights: { bookId: number }[]) => {
  const books = await store.getBooksByIds([...new Set(highlights.map((highlight) => highlight.bookId))]);
  return Object.fromEntries(books.map((book) => [book.id, book]));
};
export const addHighlight = store.addHighlight;
export const updateHighlight = store.updateHighlight;
export const getAllLists = () => store.getLists();
export const saveList = store.updateList;
/** All lists when `ids` is empty. */
export const getListsByIds = (ids: number[]) => (ids.length ? store.getListsByIds(ids) : store.getLists());
export const deleteHighlight = (highlightId: number) => store.deleteHighlights([highlightId]);
export const deleteHighlights = store.deleteHighlights;
