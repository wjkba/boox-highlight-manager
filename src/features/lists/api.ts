import { store } from "@/lib/store";

export const getLists = () => store.getLists();
export const getList = (listId: number) => store.getList(listId);
export const getListsByIds = store.getListsByIds;
export const addList = store.addList;
export const updateList = store.updateList;
export const deleteList = store.deleteList;
/** Missing highlights are skipped. */
export const getListHighlights = store.getHighlightsByIds;
export const getStarredCount = async () => (await store.getStarredHighlights()).length;
export const getListBooks = () => store.getBooks();
