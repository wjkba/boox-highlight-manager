import { expect, test } from "bun:test";
import { parseBooxText } from "./parser";
import { tidyBookKey } from "./title";

// Headers from real NeoReader exports: [title, author] in the file, then the tidied pair.
const HEADERS: [string, string, string, string][] = [
  ["Atomowe nawyki - James Clear", "James Clear", "Atomowe nawyki", "James Clear"],
  [
    "Platonic_ How the Science of Attachment Can Help You -- Marisa G_ Franco, PhD -- 2022 -- Penguin Publishing Group -- 626d813638b4fd4a628a838504e69036 -- Anna’s Archive",
    "Marisa G. Franco, PhD",
    "Platonic: How the Science of Attachment Can Help You",
    "Marisa G. Franco, PhD",
  ],
  ["Siddhartha - Hermann Hess", "Hermann Hesse", "Siddhartha", "Hermann Hesse"],
  ["Jak nie umrzec przedwczesnie - Michael Greger _ Gene Stone", "Michael Greger", "Jak nie umrzec przedwczesnie", "Michael Greger"],
  ["Resch & Evelyn Tribole_Elyse - Jedzenie intuicyjne", "Evelyn Tribole", "Jedzenie intuicyjne", "Evelyn Tribole"],
  ["Miec czy byc erich fromm ", "Erich Fromm", "Miec czy byc", "Erich Fromm"],
  [
    "jak zdobyc przyjaciol i zjednac sobie ludzi dale carnegie ebookpoint",
    "Dale Carnegie",
    "Jak zdobyc przyjaciol i zjednac sobie ludzi",
    "Dale Carnegie",
  ],
  ["The Essential Erich Fromm", "Erich Fromm", "The Essential Erich Fromm", "Erich Fromm"],
  ["Dlaczego_spimy", "Matthew Walker", "Dlaczego spimy", "Matthew Walker"],
  ["Rejection Proof_ How I Beat Fear -- Jia] Jia Jiang -- 2015", "Jia Jiang [Jiang, Jia]", "Rejection Proof: How I Beat Fear", "Jia Jiang"],
  // Wrong author metadata: the title must not become the author's name.
  ["Erich Fromm - O Sztuce Miłości", "Fromm, O Sztuce Miłości", "Erich Fromm - O Sztuce Miłości", "Fromm, O Sztuce Miłości"],
  ["Robert Greene", "Robert Greene", "Robert Greene", "Robert Greene"],
  ["Star Wars - A New Hope", "Alan Dean Foster", "Star Wars - A New Hope", "Alan Dean Foster"],
];

test("removes file-name noise from Boox titles and authors", () => {
  for (const [title, author, bookTitle, bookAuthor] of HEADERS) {
    const book = parseBooxText(`Reading Notes | <<${title}>>${author}\n`);
    expect([book.bookTitle, book.bookAuthor]).toEqual([bookTitle, bookAuthor]);
  }
});

test("a book saved under its raw file name matches the tidied import", () => {
  expect(tidyBookKey("Atomowe nawyki - James Clear", "James Clear")).toBe(tidyBookKey("Atomowe nawyki", "James Clear"));
  expect(tidyBookKey("Atomowe nawyki", "James Clear")).not.toBe(tidyBookKey("Praca gleboka", "Cal Newport"));
});
