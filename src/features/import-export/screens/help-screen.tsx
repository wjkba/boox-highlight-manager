import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Page from "@/components/ui/page";
import { sectionTitleClasses } from "@/components/ui/styles";
import type { ImportSourceId } from "../sources";
import ExportSteps from "../components/export-steps";
import { SOURCE_COPY } from "../components/source-copy";

/** Links here can pass `state: { back }` for a way back to where the reader was. */
type HelpLinkState = { back?: { to: string; label: string } };

export default function HelpPage() {
  const { hash, state } = useLocation();
  const back = (state as HelpLinkState | null)?.back;

  // "/help#boox" opens at that e-reader's steps.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <Page
      title="Get your highlights"
      description="Where each e-reader keeps the file to import."
      back={back}
      width="narrow"
    >
      <div className="grid gap-10">
        {(Object.keys(SOURCE_COPY) as ImportSourceId[]).map((id) => (
          <section key={id} id={id} className="grid scroll-mt-6 gap-3">
            <h2 className={sectionTitleClasses}>{SOURCE_COPY[id].reader}</h2>
            <ExportSteps sourceId={id} />
          </section>
        ))}
      </div>
    </Page>
  );
}
