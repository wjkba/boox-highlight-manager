import { useStoreQuery } from "@/lib/store";
import { getSettingsBooks } from "./api";
export const useSettingsBooks = () => useStoreQuery(getSettingsBooks);
