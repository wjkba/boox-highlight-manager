import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/ui/button";
import { errorTextClasses, labelClasses, metaTextClasses, sectionTitleClasses } from "@/components/ui/styles";
import { isSampleLoaded, removeSampleLibrary } from "@/lib/sample";
import { countHighlights, getExportBooks, importHighlights } from "../api";
import { combineExports, type ImportSource } from "../sources";
import { tidyBookKey } from "../sources/boox/title";
import ReviewBooks, { type DraftBook } from "./review-books";
import { SOURCE_COPY } from "./source-copy";

// Years of Kindle clippings stay well under this.
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Step =
  | { name: "pick" }
  | { name: "review"; drafts: DraftBook[]; skippedNotes: number; unreadable: string[] }
  | { name: "done"; books: number; skippedDuplicates: boolean; libraryHighlights?: number };

/** Given on the welcome screen, where the first import leads into the first review. */
export type FirstRun = {
  /** Saving started: keep this form on screen while the library fills up. */
  onSaving: () => void;
  onClose: () => void;
};

const errorMessage = (reason: unknown, fallback: string) => (reason instanceof Error ? reason.message : fallback);

/** Pick one or more export files, check the books they hold, save them. */
export default function UploadHighlights({ source, firstRun }: { source: ImportSource; firstRun?: FirstRun }) {
  const copy = SOURCE_COPY[source.id];
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<{ book: number; of: number } | null>(null);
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
    firstRun?.onSaving();
    try {
      if (isSampleLoaded()) await removeSampleLibrary();
      const existing = source.id === "boox" ? await booksByTidyKey() : null;
      let skippedDuplicates = false;
      // One book at a time. If saving stops partway, trying again is safe:
      // highlights that were already saved are skipped.
      for (const [index, draft] of chosen.entries()) {
        setSaving({ book: index + 1, of: chosen.length });
        const title = draft.bookTitle.trim();
        const author = draft.bookAuthor.trim();
        // Re-imports join a book saved under its raw file name instead of starting a new one.
        const [bookTitle, bookAuthor] = existing?.get(tidyBookKey(title, author)) ?? [title, author];
        const skipped = await importHighlights(bookTitle, bookAuthor, draft.highlights);
        skippedDuplicates ||= skipped;
      }
      const libraryHighlights = firstRun ? await countHighlights() : undefined;
      setStep({ name: "done", books: chosen.length, skippedDuplicates, libraryHighlights });
    } catch (reason) {
      setError(errorMessage(reason, "Could not save these highlights. Try again."));
    } finally {
      setBusy(false);
      setSaving(null);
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
        progress={saving && saving.of > 1 ? `Saving book ${saving.book} of ${saving.of}…` : null}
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

  if (step.name === "done" && firstRun) {
    const saved = step.books === 1 ? "Your highlights are saved" : `${step.books} books saved`;
    return (
      <div className="grid gap-4">
        <div>
          <output className={`${sectionTitleClasses} block`}>{saved}</output>
          <p className={metaTextClasses}>
            {step.libraryHighlights !== undefined &&
              `${step.libraryHighlights.toLocaleString("en")} ${step.libraryHighlights === 1 ? "highlight is" : "highlights are"} in your library. `}
            Each day, a few of them come back for a short review.
          </p>
        </div>
        <Button text="Start your first review" onClick={() => navigate("/review")} className="w-full border-2" />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" text="Import more" onClick={startOver} />
          <Button variant="ghost" text="Go to Home" onClick={firstRun.onClose} />
        </div>
      </div>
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
      {isSampleLoaded() && (
        <p className={metaTextClasses}>The sample highlights are removed when you save your own.</p>
      )}
      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      <Button type="submit" text={busy ? "Reading…" : "Upload"} disabled={busy} className="w-full" />
    </form>
  );
}

/** Saved books by their tidied title and author, as [title, author] the way they're stored. */
async function booksByTidyKey() {
  const books = await getExportBooks();
  return new Map(books.map((book) => [tidyBookKey(book.bookTitle, book.bookAuthor), [book.bookTitle, book.bookAuthor] as [string, string]]));
}
