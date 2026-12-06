import { describe, expect, test } from "bun:test";
import { parseKindleClippings } from "./parser";

process.env.TZ = "Europe/Warsaw";

const ADDED = "Added on Saturday, 7 October 2017 15:02:32";
/** A My Clippings.txt as a Kindle writes it: CRLF line ends, a BOM before entries. */
const clippings = (...entries: [title: string, meta: string, text?: string][]) =>
  entries.map(([title, meta, text = ""]) => `\uFEFF${title}\r\n- ${meta}\r\n\r\n${text}\r\n==========\r\n`).join("");

describe("parseKindleClippings", () => {
  test("groups highlights by book, newest book first, and leaves out bookmarks, notes and replaced edits", () => {
    const result = parseKindleClippings(
      clippings(
        ["Meditations (Marcus Aurelius)", `Your Highlight on page 12 | location 170-171 | ${ADDED}`, "Loss is nothing else"],
        ["Meditations (Marcus Aurelius)", `Your Bookmark at location 200 | ${ADDED}`],
        ["Meditations (Marcus Aurelius)", `Your Note at location 171 | ${ADDED}`, "Remember this"],
        // The highlight above, extended on the device.
        ["Meditations (Marcus Aurelius)", `Your Highlight on page 12 | location 170-172 | ${ADDED}`, "Loss is nothing else than change."],
        ["Walden, Annotated (2nd ed.) (Henry David Thoreau)", `Highlight Loc. 1524-26  | ${ADDED}`, "Simplicity, simplicity,\r\nsimplicity!"],
        ["Walden, Annotated (2nd ed.) (Henry David Thoreau)", `Highlight Loc. 1524-26  | ${ADDED}`, "Simplicity, simplicity,\r\nsimplicity!"],
        ["Notes from a sideloaded file", `Your Highlight at location 5-6 | ${ADDED}`, "No author here."],
        ["Meditations (Marcus Aurelius)", `Your Highlight at location 300-301 | ${ADDED}`, "Begin the morning"],
      ),
    );

    expect(result.skippedNotes).toBe(1);
    expect(result.books.map(({ bookTitle, bookAuthor, highlights }) => [bookTitle, bookAuthor, highlights.map((h) => h.quote)])).toEqual([
      ["Notes from a sideloaded file", "", ["No author here."]],
      ["Walden, Annotated (2nd ed.)", "Henry David Thoreau", ["Simplicity, simplicity, simplicity!"]],
      ["Meditations", "Marcus Aurelius", ["Loss is nothing else than change.", "Begin the morning"]],
    ]);
  });

  test.each([
    ["Added on Saturday, 7 October 2017 15:02:32", [2017, 9, 7, 15, 2, 32]],
    ["Added on Sunday, August 11, 2019 11:19:01 PM", [2019, 7, 11, 23, 19, 1]],
    ["Added on Saturday, March 08, 2014, 12:51 AM", [2014, 2, 8, 0, 51, 0]],
    ["Added on Sunday, 30 August 15 10:42:16 GMT+00:59", [2015, 7, 30, 10, 42, 16]],
    ["Hinzugefügt am Donnerstag, 29. September 2016 00:11:07", [2016, 8, 29, 0, 11, 7]],
    ["Added on a day nobody wrote down", [1970, 0, 1, 1, 0, 0]],
  ] as const)("reads the date in %s", (added, [year, month, day, hours, minutes, seconds]) => {
    const [book] = parseKindleClippings(clippings(["Walden (Thoreau)", `Your Highlight at location 1-2 | ${added}`, "Text"])).books;
    expect(book.highlights[0].date).toBe(new Date(year, month, day, hours, minutes, seconds).toISOString());
  });

  test("rejects a file that isn't My Clippings.txt", () => {
    expect(() => parseKindleClippings("<<Meditations>> Marcus Aurelius\n2024-01-01 10:00  |  Page 3\nText\n")).toThrow(
      "doesn't look like a Kindle",
    );
  });
});
