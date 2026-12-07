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

/** How each import source is described. Listed in the order the picker shows them; the first is the default. */
export const SOURCE_COPY: Record<ImportSourceId, SourceCopy> = {
  boox: {
    option: "Boox annotations (TXT)",
    title: "Boox annotations",
    description: "The TXT files Boox exports from each book's annotations. Choose as many as you like at once.",
    fileLabel: "Annotations files (.txt)",
    fileName: "a Boox annotations TXT export",
  },
  kindle: {
    option: "Kindle clippings (TXT)",
    title: "Kindle clippings",
    description:
      "My Clippings.txt from the documents folder on your Kindle. It holds every book, and you choose which to import.",
    fileLabel: "Clippings file (.txt)",
    fileName: "a Kindle My Clippings.txt file",
  },
  koreader: {
    option: "KOReader highlights (JSON)",
    title: "KOReader highlights",
    description: "The JSON files KOReader exports for each book. Choose as many as you like at once.",
    fileLabel: "Highlights files (.json)",
    fileName: "a KOReader highlights JSON export",
  },
};
