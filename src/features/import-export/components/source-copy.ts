import type { ImportSourceId } from "../sources";

type SourceCopy = {
  /** Option in the "Import from" picker. */
  option: string;
  title: string;
  description: string;
  fileLabel: string;
  /** What the file is, for "check that this is …" errors. */
  fileName: string;
};

/** How each import source is described. Listed in the order the picker shows them. */
export const SOURCE_COPY: Record<ImportSourceId, SourceCopy> = {
  kindle: {
    option: "Kindle clippings (TXT)",
    title: "Kindle clippings",
    description:
      "My Clippings.txt from the documents folder on your Kindle. It holds every book, and you choose which to import.",
    fileLabel: "Clippings file (.txt)",
    fileName: "a Kindle My Clippings.txt file",
  },
  boox: {
    option: "Boox annotations (TXT)",
    title: "Boox annotations",
    description: "The TXT file Boox exports from a book's annotations.",
    fileLabel: "Annotations file (.txt)",
    fileName: "a Boox annotations TXT export",
  },
  koreader: {
    option: "KOReader highlights (JSON)",
    title: "KOReader highlights",
    description: "The JSON file KOReader exports for a book.",
    fileLabel: "Highlights file (.json)",
    fileName: "a KOReader highlights JSON export",
  },
};
