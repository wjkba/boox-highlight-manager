import { parseBooxAppExport, parseBooxText } from "./boox";
import { parseKindleClippings } from "./kindle";
import { parseKoreaderText } from "./koreader";
import type { ImportSource, ImportSourceId, ParsedBook } from "./types";

export type { ImportSource, ImportSourceId, ParsedBook, ParsedExport } from "./types";
export { combineExports } from "./combine";

const oneBook = (book: ParsedBook) => ({ books: [book], skippedNotes: 0 });

/** Parsing only; how each source is described and picked is up to the UI. */
export const importSources: Record<ImportSourceId, ImportSource> = {
  kindle: { id: "kindle", accept: ".txt,text/plain", parse: parseKindleClippings },
  boox: {
    id: "boox",
    accept: ".txt,.json,text/plain,application/json",
    // The Highlights Export app saves JSON; NeoReader's own export is text.
    parse: (content) =>
      content.trimStart().startsWith("{") ? parseBooxAppExport(content) : oneBook(parseBooxText(content)),
  },
  koreader: {
    id: "koreader",
    accept: ".json,application/json",
    parse: (content, fileName) => oneBook(parseKoreaderText(content, fileName)),
  },
};
