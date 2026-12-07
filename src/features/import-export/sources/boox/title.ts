/**
 * NeoReader puts the book's file name in the export header, so titles arrive as
 * "Atomowe nawyki - James Clear", "Dlaczego_spimy" or the long Anna's Archive
 * name ("Platonic_ How the Science… -- Marisa G_ Franco -- 2022 -- … -- Anna’s Archive").
 * These rules only remove what is clearly file-name noise; anything unsure stays.
 */

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

// "Hess" and "Hesse", "Herman" and "Hermann": file names are often typed by hand.
const sameWord = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));

/**
 * True when every word of the author is in `part`, e.g. "Michael Greger _ Gene Stone"
 * for "Michael Greger". Not the other way round: a wrong author such as
 * "Fromm, O Sztuce Miłości" must not turn the title into "Erich Fromm".
 */
function namesAuthor(part: string, author: string) {
  const partWords = words(part);
  const authorWords = words(author);
  if (authorWords.length === 0 || partWords.length > 6) return false;
  return authorWords.every((word) => partWords.some((other) => sameWord(word, other)));
}

export function tidyBooxAuthor(author: string): string {
  return author
    .replace(/\s*\[[^\]]*\]/g, "") // "Jia Jiang [Jiang, Jia]"
    .replace(/,(?=\S)/g, ", ") // "Haemin Sunim,Chi-Young Kim"
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * "Miec czy byc erich fromm", "jak zdobyc … dale carnegie ebookpoint": the author's
 * name typed in lowercase on the end, maybe with the shop's name after it.
 * A capitalised name stays: "The Essential Erich Fromm" is a title.
 */
function withoutTypedAuthor(title: string, author: string) {
  const titleWords = title.split(" ");
  const authorWords = words(author);
  for (const after of [0, 1]) {
    const end = titleWords.length - after;
    const start = end - authorWords.length;
    const typed = titleWords.slice(start, end).join(" ");
    if (authorWords.length > 0 && start > 0 && typed === typed.toLowerCase() && words(typed).join(" ") === authorWords.join(" ")) {
      return titleWords.slice(0, start).join(" ");
    }
  }
  return title;
}

/** The title without file-name noise. `author` is the tidied header author. */
export function tidyBooxTitle(title: string, author: string): string {
  let tidy = title
    .split(" -- ")[0] // Anna's Archive and Library Genesis: "Title -- Author -- Year -- …"
    .replace(/(\S)_ /g, "$1: ") // file systems turn ":" into "_"
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const parts = tidy.split(" - ");
  if (parts.length > 1 && namesAuthor(parts[parts.length - 1], author)) tidy = parts.slice(0, -1).join(" - ");
  else if (parts.length > 1 && namesAuthor(parts[0], author)) tidy = parts.slice(1).join(" - ");
  else tidy = withoutTypedAuthor(tidy, author);

  tidy = tidy.trim();
  if (!tidy) return title.trim();
  // Capitalise a file name typed all in lowercase.
  return tidy === tidy.toLowerCase() ? tidy[0].toUpperCase() + tidy.slice(1) : tidy;
}

/** Compares two books by their tidied title and author, so a book saved under its raw file name still matches. */
export const tidyBookKey = (bookTitle: string, bookAuthor: string) => {
  const author = tidyBooxAuthor(bookAuthor);
  return `${words(tidyBooxTitle(bookTitle, author)).join(" ")}\n${words(author).join(" ")}`;
};
