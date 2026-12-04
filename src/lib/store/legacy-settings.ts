import type { HighlightStore } from "./store";
import { toLocalDay } from "./settings";
import type { Settings } from "./types";

const MOVED_FLAG = "settingsMovedToStore";
/** Longest streak rebuilt from the old counter, about ten years of days. */
const MAX_REBUILT_DAYS = 3650;

function readNumber(key: string): number | undefined {
  const raw = localStorage.getItem(key);
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function readExcludedBooks(): number[] | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem("excludedBooks") ?? "null");
    return Array.isArray(value) ? value.filter(Number.isInteger) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Moves settings and the review streak from localStorage, where versions
 * before 0.10 kept them, into the store. Runs once per browser; the old keys
 * stay, so going back to an older version still finds them.
 *
 * The streak was a counter plus the last review date, so it comes back as one
 * review day per counted day. With sync, devices then agree on the same days.
 */
export async function moveLegacySettings(store: HighlightStore): Promise<void> {
  try {
    if (localStorage.getItem(MOVED_FLAG)) return;

    const changes: Partial<Settings> = {
      reviewDelay: readNumber("reviewDelay"),
      cardsPerReview: readNumber("cardsPerReview"),
      excludedBooks: readExcludedBooks(),
    };
    if (Object.values(changes).some((value) => value !== undefined)) await store.updateSettings(changes);

    const lastReview = new Date(localStorage.getItem("lastDailyReview") ?? "");
    if (!Number.isNaN(lastReview.getTime())) {
      const streak = Math.min(MAX_REBUILT_DAYS, Math.max(1, readNumber("streakCount") ?? 1));
      for (let offset = 0; offset < streak; offset++) {
        const day = new Date(lastReview.getFullYear(), lastReview.getMonth(), lastReview.getDate() - offset);
        await store.setReviewDay(toLocalDay(day), "done");
      }
    }

    localStorage.setItem(MOVED_FLAG, new Date().toISOString());
  } catch (error) {
    // Settings fall back to defaults; the next start tries again.
    console.error("Couldn't move settings from localStorage:", error);
  }
}
