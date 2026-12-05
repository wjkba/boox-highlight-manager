import { store } from "@/lib/store";

export const getBooks = () => store.getBooks();
export const getBook = (bookId: number) => store.getBook(bookId);
export const updateBook = store.updateBook;
/** Deletes the book together with its highlights. */
export const deleteBook = (bookId: number) => store.deleteBook(bookId);
/** Number of highlights per book id. */
export const getHighlightCounts = async () => {
  const counts = new Map<number, number>();
  for (const { bookId } of await store.getHighlights("dateAdded", "desc")) {
    counts.set(bookId, (counts.get(bookId) ?? 0) + 1);
  }
  return counts;
};
export const getBookHighlights = (bookId: number) => store.getHighlightsForBook(bookId);
