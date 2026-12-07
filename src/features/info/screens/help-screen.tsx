import type { ReactNode } from "react";
import Page from "@/components/ui/page";
import { sectionTitleClasses } from "@/components/ui/styles";

function Steps({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h2 className={sectionTitleClasses}>{title}</h2>
      <ol className="grid list-decimal gap-3 pl-5">{children}</ol>
    </section>
  );
}

export default function HelpPage() {
  return (
    <Page title="Get your highlights" description="Where each e-reader keeps the file to import." width="narrow">
      <div className="grid gap-10">
        <Steps title="Kindle">
          <li>Connect your Kindle to a computer with a USB cable.</li>
          <li>Open the Kindle drive, then the documents folder.</li>
          <li>
            Import My Clippings.txt. It holds the highlights from every book on the Kindle, and you choose which
            books to bring in. Importing the same file again later only adds what's new.
          </li>
        </Steps>
        <Steps title="Boox">
          <li>Open the book and tap the screen to bring up the menu.</li>
          <li>Open the table of contents, then Annotations.</li>
          <li>Tap Select All, then Export. Boox saves the annotations as a TXT file. Repeat for each book.</li>
          <li>
            On the Boox, import them all at once: tap the file field and choose Files, search for "annotation", then
            choose Select all from the ⋮ menu and tap Select. Exporting a book again later is fine: only new
            highlights are added.
          </li>
        </Steps>
        <Steps title="KOReader">
          <li>Open the book, then the tools menu (the wrench), and choose Export highlights.</li>
          <li>Turn on JSON among the export formats, then export the notes of this book.</li>
          <li>Repeat for each book, then import all the JSON files at once.</li>
        </Steps>
      </div>
    </Page>
  );
}
