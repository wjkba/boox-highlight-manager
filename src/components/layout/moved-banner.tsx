import { useEffect, useState } from "react";
import { saveAs } from "file-saver";
import Button from "@/components/ui/button";
import { errorTextClasses } from "@/components/ui/styles";
import { useExportBooks } from "@/features/import-export";
import { exportDatabaseJson } from "@/features/import-export/api";

const NEW_ORIGIN = "https://eink-highlights.netlify.app";

/**
 * Shown only by the frozen build deployed to booxmanager.netlify.app. The
 * library lives in this origin's IndexedDB, so people with books are asked to
 * carry a backup over; an empty library has nothing to lose and is sent on.
 */
export function MovedBanner() {
  const books = useExportBooks();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (books?.length === 0) {
      window.location.replace(NEW_ORIGIN + window.location.pathname + window.location.search);
    }
  }, [books]);

  async function downloadBackup() {
    setError(null);
    try {
      const json = await exportDatabaseJson();
      saveAs(new Blob([json], { type: "application/json" }), "MyHighlightsDB.json");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Backup failed.");
    }
  }

  return (
    <div role="alert" className="mb-6 grid gap-3 rounded border border-neutral-900 p-4 dark:border-neutral-100">
      <p className="font-medium">This app is now Eink Highlights, at eink-highlights.netlify.app.</p>
      <p>
        Your library is saved in this site, so it won't appear there on its own. Download a
        backup, open Eink Highlights, and load the file under Import → Restore a backup. This site
        stays up, but it won't get updates.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={downloadBackup}>
          Download backup
        </Button>
        <Button onClick={() => window.location.assign(NEW_ORIGIN)}>Open Eink Highlights</Button>
      </div>
      {error && <p className={errorTextClasses}>{error}</p>}
    </div>
  );
}
