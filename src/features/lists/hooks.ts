import { useStoreQuery } from "@/lib/store";
import { getList, getLists, getListBooks, getListHighlights, getStarredCount } from "./api";

export const useLists = () => useStoreQuery(getLists);
/** undefined while loading, null when the list does not exist. */
export const useList = (listId: number) => useStoreQuery(async () => (await getList(listId)) ?? null, [listId]);
export const useStarredCount = () => useStoreQuery(getStarredCount);
export const useListBooks = () => useStoreQuery(getListBooks);
export const useListHighlights = (ids: number[]) => useStoreQuery(() => getListHighlights(ids), [ids]);
