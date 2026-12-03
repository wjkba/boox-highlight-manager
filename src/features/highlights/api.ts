import { store, type HighlightSortField, type SortOrder } from "@/lib/store";

export const findBook = (bookTitle: string) => store.findBookByTitle(bookTitle);
export const addBook = store.addBook;

export const getRecentHighlights = () => store.getRecentHighlights(3);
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
