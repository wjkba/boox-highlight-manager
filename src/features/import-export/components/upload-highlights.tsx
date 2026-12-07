import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/ui/button";
import { errorTextClasses, labelClasses, metaTextClasses, sectionTitleClasses } from "@/components/ui/styles";
import { importHighlights } from "../api";
import { combineExports, type ImportSource } from "../sources";
import ReviewBooks, { type DraftBook } from "./review-books";
import { SOURCE_COPY } from "./source-copy";

// Years of Kindle clippings stay well under this.
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Step =
  | { name: "pick" }
  | { name: "review"; drafts: DraftBook[]; skippedNotes: number; unreadable: string[] }
  | { name: "done"; books: number; skippedDuplicates: boolean };

const errorMessage = (reason: unknown, fallback: string) => (reason instanceof Error ? reason.message : fallback);

/** Pick one or more export files, check the books they hold, save them. */
export default function UploadHighlights({ source }: { source: ImportSource }) {
  const copy = SOURCE_COPY[source.id];
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  function startOver() {
    setFiles([]);
    setError(null);
    setStep({ name: "pick" });
  }

  async function readFiles() {
    setError(null);
    if (files.length === 0) return setError("Choose a file first.");
    const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) return setError(`${tooLarge.name} is larger than 20 MB.`);
    setBusy(true);
    try {
      const contents = await Promise.all(files.map(async (file) => ({ name: file.name, content: await file.text() })));
      const { books, skippedNotes, unreadable } = combineExports(source, contents);
      if (books.length === 0) {
        // For a single file, the parser's own error says what's wrong with it.
        if (contents.length === 1) source.parse(contents[0].content, contents[0].name);
        throw new Error(`No highlights found. Check that ${files.length === 1 ? "this is" : "these are"} ${copy.fileName}.`);
      }
      setStep({ name: "review", drafts: books.map((book) => ({ ...book, include: true })), skippedNotes, unreadable });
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
        unreadable={step.unreadable}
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
        void readFiles();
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
          multiple
          onChange={(event) => {
            setFiles(Array.from(event.target.files ?? []));
            setError(null);
          }}
        />
      </div>
      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      <Button type="submit" text={busy ? "Reading…" : "Upload"} disabled={busy} className="w-full" />
    </form>
  );
}
