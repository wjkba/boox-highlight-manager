import { useStoreQuery } from "@/lib/store";
import { getSettings, getSettingsBooks, getTodayReview } from "./api";

export const useSettingsBooks = () => useStoreQuery(getSettingsBooks);
export const useSettings = () => useStoreQuery(getSettings);
export const useTodayReview = () => useStoreQuery(getTodayReview);
