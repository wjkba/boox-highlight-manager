import { store, toLocalDay, type Settings } from "@/lib/store";

export const getSettingsBooks = () => store.getBooks();
export const getSettings = () => store.getSettings();
export const updateSettings = (changes: Partial<Settings>) => store.updateSettings(changes);

/** Today's review day if the review is finished or skipped, otherwise null. */
export async function getTodayReview() {
  const today = toLocalDay(new Date());
  return (await store.getReviewDays()).find((day) => day.date === today) ?? null;
}

/** Skips today's review, or with false makes it available again. */
export const setTodayReviewSkipped = (skipped: boolean) =>
  store.setReviewDay(toLocalDay(new Date()), skipped ? "skipped" : null);
