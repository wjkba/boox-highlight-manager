import { useStoreQuery } from "@/lib/store";
import { getReviewBook } from "./api";
export const useReviewBook = (bookId: number | undefined) =>
  useStoreQuery(async () => (bookId === undefined ? undefined : getReviewBook(bookId)), [bookId]);
