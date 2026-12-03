import { store } from "@/lib/store";

export const getBooks = () => store.getBooks();
export const getBook = (bookId: number) => store.getBook(bookId);
export const updateBook = store.updateBook;
/** Deletes the book together with its highlights. */
export const deleteBook = (bookId: number) => store.deleteBook(bookId);
export const getBookHighlights = (bookId: number) => store.getHighlightsForBook(bookId);
