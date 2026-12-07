import { store } from "@/lib/store";

export const getExportBooks = () => store.getBooks();
export const getExportBook = (bookTitle: string) => store.findBookByTitle(bookTitle);
export const getBookHighlightsForExport = async (bookTitle: string) => {
  const book = await store.findBookByTitle(bookTitle);
  return book ? store.getHighlightsForBook(book.id) : [];
};
export const importHighlights = store.importHighlights;
export const countHighlights = async () => (await store.getHighlights("dateAdded", "desc")).length;
export const exportDatabaseJson = () => store.exportJson();
export const replaceDatabaseFromJson = (json: string) => store.replaceFromJson(json);
