import type { ReactNode } from "react";
import type { ImportSourceId } from "../sources";

/** How to get each source's export files off the e-reader. */
const STEPS: Record<ImportSourceId, ReactNode[]> = {
  boox: [
    <>
      On the Boox, install Highlights Export from the{" "}
      <a className="underline" href="https://github.com/wjkba/eink-highlights/releases/latest">
        latest release
      </a>{" "}
      (the APK file).
    </>,
    "Open it and tap Export all highlights. It saves every book's highlights to one file in Downloads.",
    "Tap Choose highlight files and choose Files, open Downloads from the ☰ menu and tap the boox-highlights file. Exporting again later is fine: only new highlights are added.",
    <>
      Without the app, export each book from NeoReader: open the table of contents, then Annotations, tap Select
      All, then Export. To import them all at once, tap Choose highlight files and choose Files, search for
      "annotation", then choose Select all from the ⋮ menu and tap Select.
    </>,
  ],
  kindle: [
    "Connect your Kindle to a computer with a USB cable.",
    "Open the Kindle drive, then the documents folder.",
    "Import My Clippings.txt. It holds the highlights from every book on the Kindle, and you choose which books to bring in. Importing the same file again later only adds what's new.",
  ],
  koreader: [
    "Open the book, then the tools menu (the wrench), and choose Export highlights.",
    "Turn on JSON among the export formats, then export the notes of this book.",
    "Repeat for each book, then import all the JSON files at once.",
  ],
};

export default function ExportSteps({ sourceId }: { sourceId: ImportSourceId }) {
  return (
    <ol className="grid list-decimal gap-3 pl-5">
      {STEPS[sourceId].map((step, index) => (
        <li key={index}>{step}</li>
      ))}
    </ol>
  );
}
