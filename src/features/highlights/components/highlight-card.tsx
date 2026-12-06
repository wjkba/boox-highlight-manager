import { useEffect, useState } from "react";
import { getHighlight, updateHighlight } from "../api";
import HighlightCardOptions, {
  type CardOptions,
} from "./highlight-card-options";
import { useHighlightCardEditStore } from "../highlight-card-store";
import { type Book } from "@/lib/store";
import Button from "@/components/ui/button";
import { BiSolidStar } from "react-icons/bi";
import {
  activeCardClasses,
  cardClasses,
  fieldClasses,
  metaTextClasses,
  readingQuoteClasses,
} from "@/components/ui/styles";

interface HighlightCardProps {
  id: number;
  text: string;
  bookId: number;
  book?: Book;
  starred: boolean;
  options?: CardOptions[];
  /** "reading" on the single highlight page: book-page type and more room. */
  size?: "list" | "reading";
}
export default function HighlightCard({
  id,
  text,
  bookId,
  book,
  starred,
  options,
  size = "list",
}: HighlightCardProps) {
  const { editingHighlightId, setEditingHighlightId } =
    useHighlightCardEditStore();
  const [editValue, setEditValue] = useState<string>(text);

  const isEditing = editingHighlightId === id;

  useEffect(() => {
    if (isEditing) {
      setEditValue(text);
    }
  }, [text, isEditing]);

  function handleEditCancel() {
    setEditingHighlightId(null);
  }

  async function handleEditConfirm() {
    const highlight = await getHighlight(id);
    if (!highlight) return;
    const result = await updateHighlight(highlight.id, { quote: editValue });
    console.log(result);
    setEditingHighlightId(null);
  }

  function handleEditChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    setEditValue(event.target.value);
  }

  const isReading = size === "reading";

  return (
    <article
      className={`${isEditing ? activeCardClasses : cardClasses} flex items-start gap-3 ${isReading ? "p-5 sm:p-8" : "p-4 lg:px-5"}`}
    >
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <textarea
            aria-label="Highlight text"
            className={`${fieldClasses} mb-4 min-h-[12rem] resize-none font-literata ${isReading ? "text-lg" : ""}`}
            value={editValue}
            onChange={handleEditChange}
          />
        ) : (
          <blockquote
            className={`max-w-prose text-pretty font-literata ${isReading ? readingQuoteClasses(text) : "leading-[clamp(1.4em,_1.5em+0.5vw,_1.65em)]"}`}
          >
            {text}
          </blockquote>
        )}
        {isEditing ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
            <Button variant="ghost" onClick={handleEditCancel} text="Cancel" />
            <Button onClick={handleEditConfirm} text="Save" />
          </div>
        ) : (
          <p
            className={`flex items-start gap-1.5 break-words ${isReading ? "mt-5" : "mt-3"} ${metaTextClasses}`}
          >
            {starred && (
              <BiSolidStar
                size={16}
                role="img"
                aria-label="Starred"
                className="mt-0.5 shrink-0 text-neutral-900 dark:text-neutral-100"
              />
            )}
            <cite className="min-w-0 not-italic">
              {book ? `${book.bookTitle} · ${book.bookAuthor}` : "Book details unavailable"}
            </cite>
          </p>
        )}
      </div>
      <div className={`-mr-3 -mt-3 flex shrink-0 items-center ${isReading ? "sm:-mr-6 sm:-mt-6" : ""}`}>
        <HighlightCardOptions
          highlightId={id}
          bookId={bookId}
          options={options}
          starred={starred}
        />
      </div>
    </article>
  );
}
