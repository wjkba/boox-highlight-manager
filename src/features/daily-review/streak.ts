import type { ReviewDay } from "@/lib/store";
// Imported directly rather than from "@/lib/store", whose index opens the database.
import { toLocalDay } from "@/lib/store/settings";

export type ReviewStatus = {
  /** Today's review is finished or was skipped in Settings. */
  completedToday: boolean;
  /** Days in a row with a finished review. Stays alive until a whole day passes without one. */
  streak: number;
};

export function reviewStatus(days: ReviewDay[], now: Date): ReviewStatus {
  const today = toLocalDay(now);
  const reviewed = new Set(days.filter((day) => !day.skipped).map((day) => day.date));
  // Calendar arithmetic on local dates, so DST changes don't skip or repeat a day.
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!reviewed.has(today)) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (reviewed.has(toLocalDay(day))) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return { completedToday: days.some((reviewDay) => reviewDay.date === today), streak };
}
