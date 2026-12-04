import { useEffect, useState } from "react";
import { getHighlight, updateHighlight } from "../api";
import HighlightCardOptions, {
  type CardOptions,
} from "./highlight-card-options";
import { useHighlightCardEditStore } from "../highlight-card-store";
import { type Book } from "@/lib/store";
import Button from "@/components/ui/button";
import Attribution from "@/components/ui/attribution";
import { Link } from "react-router-dom";
import {
  fieldClasses,
  quoteClasses,
  readingQuoteClasses,
  rowActionClasses,
  ruledRowLinkClasses,
} from "@/components/ui/styles";

interface HighlightCardProps {
  id: number;
  text: string;
  bookId: number;
  book?: Book;
  starred: boolean;
  options?: CardOptions[];
  /** On a book's own page the attribution would repeat the page title. */
  hideBook?: boolean;
  /** "reading" when the highlight is the whole screen: larger type, no rules around it. */
  variant?: "row" | "reading";
}
export default function HighlightCard({
  id,
  text,
  bookId,
  book,
  starred,
  options,
  hideBook = false,
  variant = "row",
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
    await updateHighlight(highlight.id, { quote: editValue });
    setEditingHighlightId(null);
  }

  function handleEditChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    setEditValue(event.target.value);
  }

  const menu = (
    <HighlightCardOptions highlightId={id} bookId={bookId} options={options} starred={starred} />
  );

  const editor = (
    <>
      <textarea
        aria-label="Highlight text"
        className={`${fieldClasses} mb-4 min-h-[12rem] resize-none font-literata leading-relaxed lg:text-lg`}
        value={editValue}
        onChange={handleEditChange}
      />
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button variant="ghost" onClick={handleEditCancel} text="Cancel" />
        <Button onClick={handleEditConfirm} text="Save" />
      </div>
    </>
  );

  if (variant === "reading") {
    return (
      <article className="flex items-start gap-2 pt-2">
        <div className="min-w-0 flex-1">
          {isEditing ? (
            editor
          ) : (
            <>
              <blockquote className={readingQuoteClasses(text)}>{text}</blockquote>
              <Attribution book={book} starred={starred} size="base" className="mt-6" />
            </>
          )}
        </div>
        <div className="-mr-3 -mt-1">{menu}</div>
      </article>
    );
  }

  return (
    <article className="relative">
      {isEditing ? (
        <div className="py-5 pr-12">{editor}</div>
      ) : (
        // In a list the whole entry opens the highlight, like on Home.
        <Link to={`/highlight/${id}`} className={`${ruledRowLinkClasses} py-5 pr-14`}>
          <blockquote className={quoteClasses}>{text}</blockquote>
          <Attribution book={hideBook ? null : book} starred={starred} className="mt-3" />
        </Link>
      )}
      <div className={`${rowActionClasses} top-3`}>{menu}</div>
    </article>
  );
}
