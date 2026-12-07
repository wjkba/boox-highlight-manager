import { useState } from "react";
import Button from "@/components/ui/button";
import {
  cardClasses,
  errorTextClasses,
  fieldClasses,
  labelClasses,
  metaTextClasses,
  sectionTitleClasses,
} from "@/components/ui/styles";
import type { ParsedBook } from "../sources";

export type DraftBook = ParsedBook & { include: boolean };

type ReviewBooksProps = {
  drafts: DraftBook[];
  skippedNotes: number;
  /** Chosen files with no highlights in them. */
  unreadable: string[];
  busy: boolean;
  /** "Saving book 5 of 27…" while a many-book save runs. */
  progress: string | null;
  error: string | null;
  onChange: (index: number, changes: Partial<DraftBook>) => void;
  onSave: () => void;
  onCancel: () => void;
};

type BookProps = { draft: DraftBook; index: number } & Pick<ReviewBooksProps, "onChange">;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function BookFields({ draft, index, onChange }: BookProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`import-title-${index}`} className={labelClasses}>Book title</label>
        <input
          id={`import-title-${index}`}
          value={draft.bookTitle}
          onChange={(event) => onChange(index, { bookTitle: event.target.value })}
          className={fieldClasses}
        />
      </div>
      <div>
        <label htmlFor={`import-author-${index}`} className={labelClasses}>Book author</label>
        <input
          id={`import-author-${index}`}
          value={draft.bookAuthor}
          onChange={(event) => onChange(index, { bookAuthor: event.target.value })}
          className={fieldClasses}
        />
      </div>
    </div>
  );
}

/** One book of a many-book file: a checkbox row, with the fields behind Edit. */
function BookRow({ draft, index, onChange }: BookProps) {
  const [editing, setEditing] = useState(false);
  const details = [draft.bookAuthor, plural(draft.highlights.length, "highlight")].filter(Boolean).join(" · ");
  return (
    <li className={`${cardClasses} grid gap-3 p-3`}>
      <div className="flex items-center gap-3">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-neutral-900 dark:accent-neutral-100"
            checked={draft.include}
            onChange={(event) => onChange(index, { include: event.target.checked })}
          />
          <span className="min-w-0">
            <span className="block font-medium">{draft.bookTitle || "Untitled"}</span>
            <span className={`block ${metaTextClasses}`}>{details}</span>
          </span>
        </label>
        <Button
          variant="ghost"
          className="shrink-0"
          aria-expanded={editing}
          aria-label={`Edit ${draft.bookTitle || "untitled book"}`}
          text={editing ? "Done" : "Edit"}
          onClick={() => setEditing(!editing)}
        />
      </div>
      {editing && <BookFields draft={draft} index={index} onChange={onChange} />}
    </li>
  );
}

/** Title and author check before saving. A file with many books gets a checkbox per book. */
export default function ReviewBooks({ drafts, skippedNotes, unreadable, busy, progress, error, onChange, onSave, onCancel }: ReviewBooksProps) {
  const isSingle = drafts.length === 1;
  const chosen = drafts.filter((draft) => draft.include);
  const highlightCount = drafts.reduce((sum, draft) => sum + draft.highlights.length, 0);
  const allChosen = chosen.length === drafts.length;
  const saveLabel = isSingle ? "Save highlights" : `Save ${plural(chosen.length, "book")}`;

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div>
        <h2 className={sectionTitleClasses}>Check before saving</h2>
        <p className={metaTextClasses}>
          Found {plural(highlightCount, "highlight")}
          {isSingle ? "" : ` in ${drafts.length} books`}.
          {skippedNotes > 0 && ` ${plural(skippedNotes, "note")} left out: only highlights are imported.`}
        </p>
        {unreadable.length > 0 && (
          <p className={metaTextClasses}>
            No highlights found in {unreadable.length === 1 ? "this file" : "these files"}, so{" "}
            {unreadable.length === 1 ? "it was" : "they were"} skipped: {unreadable.join(", ")}.
          </p>
        )}
      </div>

      {isSingle ? (
        <BookFields draft={drafts[0]} index={0} onChange={onChange} />
      ) : (
        <>
          <Button
            variant="ghost"
            className="justify-self-start"
            text={allChosen ? "Select none" : "Select all"}
            onClick={() => drafts.forEach((_, index) => onChange(index, { include: !allChosen }))}
          />
          <ul className="grid gap-3">
            {drafts.map((draft, index) => (
              <BookRow key={index} draft={draft} index={index} onChange={onChange} />
            ))}
          </ul>
        </>
      )}

      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      {progress && <output className={`block ${metaTextClasses}`}>{progress}</output>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="submit"
          disabled={busy || chosen.length === 0}
          text={busy ? "Saving…" : saveLabel}
        />
        <Button variant="ghost" onClick={onCancel} disabled={busy} text="Choose other files" />
      </div>
    </form>
  );
}
