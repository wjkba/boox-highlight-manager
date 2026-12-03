import { useStoreQuery } from "@/lib/store";
import { getBook, getBooks, getBookHighlights } from "./api";

export const useBooks = () => useStoreQuery(getBooks);
/** undefined while loading, null when the book does not exist. */
export const useBook = (bookId: number) => useStoreQuery(async () => (await getBook(bookId)) ?? null, [bookId]);
export const useBookHighlights = (bookId: number) => useStoreQuery(() => getBookHighlights(bookId), [bookId]);
