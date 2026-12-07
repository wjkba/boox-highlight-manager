import { expect, test } from "bun:test";
import { importSources } from ".";
import { combineExports } from "./combine";

/** A NeoReader annotations export: header, then dated highlights between dashed lines. */
const booxExport = (title: string, author: string, quotes: string[]) =>
  [
    `Reading Notes | <<${title}>>${author}`,
    ...quotes.flatMap((quote, i) => [`2026-12-0${i + 1} 10:00  |  Page No.: ${i + 1}`, quote, "-------------------"]),
  ].join("\n");

test("merges a book exported twice, keeps other books, and lists files without highlights", () => {
  const result = combineExports(importSources.boox, [
    { name: "Walden-annotation-1.txt", content: booxExport("Walden", "Henry David Thoreau", ["Simplicity.", "Be awake."]) },
    { name: "Meditations.txt", content: booxExport("Meditations", "Marcus Aurelius", ["Loss is change."]) },
    // Exported again later with only some annotations selected, plus a new one.
    { name: "Walden-annotation-2.txt", content: booxExport("Walden", "Henry David Thoreau", ["Be awake.", "Live deliberately."]) },
    { name: "shopping-list.txt", content: "milk\neggs" },
  ]);

  expect(result.books.map(({ bookTitle, highlights }) => [bookTitle, highlights.map(({ quote }) => quote)])).toEqual([
    ["Walden", ["Simplicity.", "Be awake.", "Live deliberately."]],
    ["Meditations", ["Loss is change."]],
  ]);
  expect(result.unreadable).toEqual(["shopping-list.txt"]);
});
