import type { ReactNode } from "react";
import type { ImportSourceId } from "../sources";

/** How to get each source's export files off the e-reader. */
const STEPS: Record<ImportSourceId, ReactNode[]> = {
  boox: [
    "Open the book and tap the screen to bring up the menu.",
    "Open the table of contents, then Annotations.",
    "Tap Select All, then Export. Boox saves the annotations as a TXT file. Repeat for each book.",
    <>
      On the Boox, import them all at once: tap Choose annotation files and choose Files, search for
      "annotation", then choose Select all from the ⋮ menu and tap Select. Exporting a book again later is
      fine: only new highlights are added.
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
