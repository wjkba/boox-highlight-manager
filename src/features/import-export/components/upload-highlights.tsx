import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/ui/button";
import { errorTextClasses, labelClasses, metaTextClasses, sectionTitleClasses } from "@/components/ui/styles";
import { importHighlights } from "../api";
import type { ImportSource } from "../sources";
import ReviewBooks, { type DraftBook } from "./review-books";
import { SOURCE_COPY } from "./source-copy";

// Years of Kindle clippings stay well under this.
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Step =
  | { name: "pick" }
  | { name: "review"; drafts: DraftBook[]; skippedNotes: number }
  | { name: "done"; books: number; skippedDuplicates: boolean };

const errorMessage = (reason: unknown, fallback: string) => (reason instanceof Error ? reason.message : fallback);

/** Pick an export file, check the books it holds, save them. */
export default function UploadHighlights({ source }: { source: ImportSource }) {
  const copy = SOURCE_COPY[source.id];
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  function startOver() {
    setFile(null);
    setError(null);
    setStep({ name: "pick" });
  }

  async function readFile() {
    setError(null);
    if (!file) return setError("Choose a file first.");
    if (file.size > MAX_FILE_SIZE) return setError("This file is larger than 20 MB.");
    setBusy(true);
    try {
      const { books, skippedNotes } = source.parse(await file.text(), file.name);
      if (books.length === 0) throw new Error(`No highlights found. Check that this is ${copy.fileName}.`);
      setStep({ name: "review", drafts: books.map((book) => ({ ...book, include: true })), skippedNotes });
    } catch (reason) {
      setError(errorMessage(reason, "Could not read this file."));
    } finally {
      setBusy(false);
    }
  }

  async function save(drafts: DraftBook[]) {
    setError(null);
    const chosen = drafts.filter((draft) => draft.include);
    if (chosen.some((draft) => !draft.bookTitle.trim())) return setError("Every book needs a title.");
    setBusy(true);
    try {
      let skippedDuplicates = false;
      // One book at a time. If saving stops partway, trying again is safe:
      // highlights that were already saved are skipped.
      for (const draft of chosen) {
        const skipped = await importHighlights(draft.bookTitle.trim(), draft.bookAuthor.trim(), draft.highlights);
        skippedDuplicates ||= skipped;
      }
      setStep({ name: "done", books: chosen.length, skippedDuplicates });
    } catch (reason) {
      setError(errorMessage(reason, "Could not save these highlights. Try again."));
    } finally {
      setBusy(false);
    }
  }

  if (step.name === "review") {
    const { drafts } = step;
    return (
      <ReviewBooks
        drafts={drafts}
        skippedNotes={step.skippedNotes}
        busy={busy}
        error={error}
        onChange={(index, changes) =>
          setStep((current) =>
            current.name === "review"
              ? { ...current, drafts: current.drafts.map((draft, i) => (i === index ? { ...draft, ...changes } : draft)) }
              : current,
          )
        }
        onSave={() => save(drafts)}
        onCancel={startOver}
      />
    );
  }

  if (step.name === "done") {
    return (
      <div className="grid gap-4">
        <div>
          <output className={`${sectionTitleClasses} block`}>
            {step.books === 1 ? "Highlights saved" : `Highlights from ${step.books} books saved`}
          </output>
          <p className={metaTextClasses}>
            {step.skippedDuplicates && "Highlights already in your library were skipped. "}
            You can import another file or view your highlights.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button text="Import another" onClick={startOver} />
          <Button text="View highlights" onClick={() => navigate("/all")} />
        </div>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void readFile();
      }}
    >
      <div>
        <h2 className={sectionTitleClasses}>{copy.title}</h2>
        <p className={metaTextClasses}>
          {copy.description}{" "}
          <Link to="/help" className="underline">
            How to get this file
          </Link>
        </p>
      </div>
      <div>
        <label htmlFor="import-file" className={labelClasses}>
          {copy.fileLabel}
        </label>
        <input
          id="import-file"
          className="w-full"
          type="file"
          accept={source.accept}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError(null);
          }}
        />
      </div>
      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      <Button type="submit" text={busy ? "Reading file…" : "Upload"} disabled={busy} className="w-full" />
    </form>
  );
}
