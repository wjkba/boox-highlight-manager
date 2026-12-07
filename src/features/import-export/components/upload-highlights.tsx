import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/ui/button";
import { errorTextClasses, metaTextClasses, sectionTitleClasses, summaryLinkClasses } from "@/components/ui/styles";
import { isSampleLoaded, removeSampleLibrary } from "@/lib/sample";
import { countHighlights, getExportBooks, importHighlights } from "../api";
import { combineExports, type ImportSource } from "../sources";
import { tidyBookKey } from "../sources/boox/title";
import ExportSteps from "./export-steps";
import ReviewBooks, { type DraftBook } from "./review-books";
import { SOURCE_COPY } from "./source-copy";

// Years of Kindle clippings stay well under this.
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type Step =
  | { name: "pick" }
  | { name: "review"; drafts: DraftBook[]; files: number; skippedNotes: number; unreadable: string[] }
  | { name: "done"; books: number; skippedDuplicates: boolean; libraryHighlights?: number };

/** Given on the welcome screen, where the first import leads into the first review. */
export type FirstRun = {
  /** Called whenever the form changes step. */
  onStep: (step: Step["name"]) => void;
  /** Saving started: keep this form on screen while the library fills up. */
  onSaving: () => void;
  onClose: () => void;
};

const errorMessage = (reason: unknown, fallback: string) => (reason instanceof Error ? reason.message : fallback);

type UploadHighlightsProps = {
  source: ImportSource;
  /** The source picker, shown until files are chosen. */
  picker?: ReactNode;
  firstRun?: FirstRun;
};

/** Choose one or more export files, check the books they hold, save them. */
export default function UploadHighlights({ source, picker, firstRun }: UploadHighlightsProps) {
  const copy = SOURCE_COPY[source.id];
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [reading, setReading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<{ book: number; of: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  function goTo(next: Step) {
    setStep(next);
    firstRun?.onStep(next.name);
  }

  function startOver() {
    setError(null);
    goTo({ name: "pick" });
  }

  async function readFiles(files: File[]) {
    setError(null);
    if (files.length === 0) return;
    const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) return setError(`${tooLarge.name} is larger than 20 MB.`);
    setReading(files.length);
    try {
      const contents = await Promise.all(files.map(async (file) => ({ name: file.name, content: await file.text() })));
      const { books, skippedNotes, unreadable } = combineExports(source, contents);
      if (books.length === 0) {
        // For a single file, the parser's own error says what's wrong with it.
        if (contents.length === 1) source.parse(contents[0].content, contents[0].name);
        throw new Error(`No highlights found. Check that ${files.length === 1 ? "this is" : "these are"} ${copy.fileName}.`);
      }
      const drafts = books.map((book) => ({ ...book, include: true }));
      goTo({ name: "review", drafts, files: files.length, skippedNotes, unreadable });
    } catch (reason) {
      setError(errorMessage(reason, "Could not read this file."));
    } finally {
      setReading(0);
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
      goTo({ name: "done", books: chosen.length, skippedDuplicates, libraryHighlights });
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
        files={step.files}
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
            You can import more files or view your highlights.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button text="Import more" onClick={startOver} />
          <Button text="View highlights" onClick={() => navigate("/all")} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {picker}
      <div>
        <h2 className={sectionTitleClasses}>{copy.title}</h2>
        <p className={metaTextClasses}>{copy.description}</p>
      </div>
      <details className="group">
        <summary className={summaryLinkClasses}>
          How to export from {copy.reader}
        </summary>
        <div className="pb-2 pt-1">
          <ExportSteps sourceId={source.id} />
        </div>
      </details>
      {isSampleLoaded() && (
        <p className={metaTextClasses}>The sample highlights are removed when you save your own.</p>
      )}
      <input
        ref={fileInput}
        id="import-file"
        className="hidden"
        type="file"
        accept={source.accept}
        multiple
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Choosing the same files again after an error still counts as a change.
          event.target.value = "";
          void readFiles(files);
        }}
      />
      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      <Button
        text={reading ? `Reading ${reading === 1 ? "the file" : `${reading} files`}…` : copy.chooseLabel}
        disabled={reading > 0}
        onClick={() => fileInput.current?.click()}
        className="min-h-14 w-full border-2"
      />
    </div>
  );
}

/** Saved books by their tidied title and author, as [title, author] the way they're stored. */
async function booksByTidyKey() {
  const books = await getExportBooks();
  return new Map(books.map((book) => [tidyBookKey(book.bookTitle, book.bookAuthor), [book.bookTitle, book.bookAuthor] as [string, string]]));
}
