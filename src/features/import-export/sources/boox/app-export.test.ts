import { expect, test } from "bun:test";
import { importSources } from "..";

// The shape ExportFile.kt writes: optional fields are left out, not null.
const appExport = JSON.stringify({
  format: "eink-highlights-boox",
  version: 1,
  exportedAt: "2026-12-07T15:57:24.088Z",
  books: [
    {
      title: "Atomowe nawyki - James Clear",
      author: "James Clear",
      highlights: [
        {
          quote: "Nawyki kształtują tożsamość,\na tożsamość kształtuje nawyki.",
          chapter: "2. Jak nawyki kształtują tożsamość",
          page: 61,
          color: "#808080",
          createdAt: "2023-07-25T17:19:28.934Z",
        },
        { quote: "Small habits compound.", note: "Use this in the talk" },
        { quote: "   " },
      ],
    },
    { title: "Demian", author: "Hermann Hesse", highlights: [] },
  ],
});

test("a Highlights Export file becomes tidy books, with notes counted and blank quotes dropped", () => {
  const result = importSources.boox.parse(appExport, "boox-highlights-2026-12-07.json");

  expect(result.skippedNotes).toBe(1);
  expect(result.books).toEqual([
    {
      bookTitle: "Atomowe nawyki",
      bookAuthor: "James Clear",
      highlights: [
        {
          quote: "Nawyki kształtują tożsamość, a tożsamość kształtuje nawyki.",
          date: "2023-07-25T17:19:28.934Z",
          starred: false,
          lastReviewed: null,
        },
        { quote: "Small habits compound.", date: new Date(0).toISOString(), starred: false, lastReviewed: null },
      ],
    },
  ]);
});
