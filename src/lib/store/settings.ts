import type { SettingRecord, Settings } from "./types";

export const SETTING_LIMITS = {
  reviewDelay: { min: 0, max: 365 },
  cardsPerReview: { min: 1, max: 100 },
} as const;

export const DEFAULT_SETTINGS: Settings = {
  reviewDelay: 7,
  cardsPerReview: 5,
  excludedBooks: [],
};

/** Record id of each setting, the same on every device. Never renumber or reuse one. */
const SETTING_IDS: Record<keyof Settings, number> = {
  reviewDelay: 1,
  cardsPerReview: 2,
  excludedBooks: 3,
};
export const SETTING_RECORD_IDS = Object.values(SETTING_IDS);

function clampInteger(value: unknown, limits: { min: number; max: number }, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(limits.max, Math.max(limits.min, Math.round(value)));
}

/** Settings from stored records, using defaults for missing or invalid values. */
export function settingsFromRecords(records: (SettingRecord | undefined)[]): Settings {
  const value = (name: keyof Settings) => records.find((record) => record?.id === SETTING_IDS[name])?.value;
  const excludedBooks = value("excludedBooks");
  return {
    reviewDelay: clampInteger(value("reviewDelay"), SETTING_LIMITS.reviewDelay, DEFAULT_SETTINGS.reviewDelay),
    cardsPerReview: clampInteger(value("cardsPerReview"), SETTING_LIMITS.cardsPerReview, DEFAULT_SETTINGS.cardsPerReview),
    excludedBooks: Array.isArray(excludedBooks) ? excludedBooks.filter(Number.isInteger) : DEFAULT_SETTINGS.excludedBooks,
  };
}

/** One record per changed setting. */
export function settingRecords(changes: Partial<Settings>): SettingRecord[] {
  return (Object.keys(SETTING_IDS) as (keyof Settings)[])
    .filter((name) => changes[name] !== undefined)
    .map((name) => ({ id: SETTING_IDS[name], name, value: changes[name] }));
}

/** Local calendar date as YYYY-MM-DD. */
export function toLocalDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Record id of a review day: YYYY-MM-DD as the number YYYYMMDD. */
export const reviewDayId = (day: string) => Number(day.replace(/-/g, ""));
