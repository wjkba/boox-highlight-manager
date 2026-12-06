import Page from "@/components/ui/page";
import { sectionDividerClasses } from "@/components/ui/styles";
import ImportDatabase from "../components/import-database";
import ImportHighlights from "../components/import-highlights";

export default function ImportPage() {
  return (
    <Page title="Import" description="Bring in highlights from your e-reader, or restore a backup." width="narrow">
      <div className="grid gap-10">
        <ImportHighlights />
        <section className={sectionDividerClasses}>
          <ImportDatabase />
        </section>
      </div>
    </Page>
  );
}
