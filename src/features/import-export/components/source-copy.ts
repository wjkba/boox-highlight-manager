import type { ImportSourceId } from "../sources";

type SourceCopy = {
  /** Option in the "Import from" picker. */
  option: string;
  /** The e-reader, as a heading in Help. */
  reader: string;
  title: string;
  description: string;
  /** The file button. */
  chooseLabel: string;
  /** What the file is, for "check that this is …" errors. */
  fileName: string;
};

/** How each import source is described. Listed in the order the picker shows them; the first is the default. */
export const SOURCE_COPY: Record<ImportSourceId, SourceCopy> = {
  boox: {
    option: "Boox highlights (JSON or TXT)",
    reader: "Boox",
    title: "Boox highlights",
    description:
      "The file the Highlights Export app saves with every book at once, or the TXT files NeoReader exports for each book. Choose as many as you like at once.",
    chooseLabel: "Choose highlight files",
    fileName: "a Highlights Export file or a Boox annotations TXT export",
  },
  kindle: {
    option: "Kindle clippings (TXT)",
    reader: "Kindle",
    title: "Kindle clippings",
    description:
      "My Clippings.txt from the documents folder on your Kindle. It holds every book, and you choose which to import.",
    chooseLabel: "Choose My Clippings.txt",
    fileName: "a Kindle My Clippings.txt file",
  },
  koreader: {
    option: "KOReader highlights (JSON)",
    reader: "KOReader",
    title: "KOReader highlights",
    description: "The JSON files KOReader exports for each book. Choose as many as you like at once.",
    chooseLabel: "Choose highlight files",
    fileName: "a KOReader highlights JSON export",
  },
};
