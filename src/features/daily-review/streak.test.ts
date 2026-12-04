import { describe, expect, test } from "bun:test";
import type { ReviewDay } from "@/lib/store";
import { reviewStatus } from "./streak";

// A zone with DST, so day arithmetic across the March change is exercised.
process.env.TZ = "Europe/Warsaw";

const done = (date: string): ReviewDay => ({ id: Number(date.replace(/-/g, "")), date, skipped: false });
const skipped = (date: string): ReviewDay => ({ ...done(date), skipped: true });
const at = (date: string) => new Date(`${date}T21:30:00`);

describe("reviewStatus", () => {
  test.each([
    ["streak survives until today's review", [done("2026-12-02"), done("2026-12-03")], "2026-12-04", false, 2],
    ["today's review extends it", [done("2026-12-02"), done("2026-12-03"), done("2026-12-04")], "2026-12-04", true, 3],
    ["a missed day ends it", [done("2026-12-01"), done("2026-12-02")], "2026-12-04", false, 0],
    ["skipping completes today but doesn't count", [done("2026-12-03"), skipped("2026-12-04")], "2026-12-04", true, 1],
    ["a skipped day breaks it the next day", [done("2026-12-02"), skipped("2026-12-03")], "2026-12-04", false, 0],
    ["counts across the DST change", [done("2026-03-28"), done("2026-03-29"), done("2026-03-30")], "2026-03-30", true, 3],
  ] as const)("%s", (_name, days, today, completedToday, streak) => {
    expect(reviewStatus([...days], at(today))).toEqual({ completedToday, streak });
  });
});
