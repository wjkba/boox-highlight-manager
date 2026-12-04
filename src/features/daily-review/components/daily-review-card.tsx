import type { Book } from "@/lib/store";
import type { MouseEvent } from "react";
import { BiDotsVerticalRounded, BiSolidStar, BiSolidTrash, BiStar } from "react-icons/bi";
import Attribution from "@/components/ui/attribution";
import {
  iconButtonClasses,
  menuClasses,
  menuItemClasses,
  readingQuoteClasses,
} from "@/components/ui/styles";

type DailyReviewCardProps = {
  book?: Book;
  text: string;
  starred: boolean;
  onStar: () => void | Promise<void>;
  onDelete: () => void;
  isDeleted: boolean;
  isFinishing: boolean;
  isStarUpdating: boolean;
};

export default function DailyReviewCard({
  book,
  text,
  starred,
  onStar,
  onDelete,
  isDeleted,
  isFinishing,
  isStarUpdating,
}: DailyReviewCardProps) {
  function handleDeleteClick(event: MouseEvent<HTMLButtonElement>) {
    onDelete();
    event.currentTarget.closest("details")?.removeAttribute("open");
  }

  return (
    <article className="flex items-start gap-2 pt-2">
      <div className="min-w-0 flex-1">
        <blockquote className={readingQuoteClasses(text)}>{text}</blockquote>
        {/* The star button already shows the starred state, so the line only names the book. */}
        <Attribution book={book} size="base" className="mt-6" />
        {isDeleted && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-medium">
            <BiSolidTrash size={16} aria-hidden="true" className="shrink-0" />
            Will be deleted when you finish the review
          </p>
        )}
      </div>

      <div className="-mr-3 -mt-1 flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => void onStar()}
          disabled={isFinishing || isStarUpdating}
          aria-pressed={starred}
          aria-label={starred ? "Unstar highlight" : "Star highlight"}
          className={`${iconButtonClasses} disabled:pointer-events-none disabled:opacity-50`}
        >
          {starred ? (
            <BiSolidStar aria-hidden="true" size={22} />
          ) : (
            <BiStar aria-hidden="true" size={22} />
          )}
        </button>

        <details className="relative">
          <summary className={`${iconButtonClasses} cursor-pointer list-none marker:hidden [&::-webkit-details-marker]:hidden`}>
            <span className="sr-only">More highlight actions</span>
            <BiDotsVerticalRounded aria-hidden="true" size={24} />
          </summary>
          <div className={menuClasses}>
            <button
              type="button"
              onClick={handleDeleteClick}
              disabled={isFinishing || isStarUpdating}
              aria-pressed={isDeleted}
              aria-label={
                isDeleted
                  ? "Undo delete for highlight"
                  : "Mark highlight for deletion"
              }
              className={`${menuItemClasses} disabled:opacity-50`}
            >
              {isDeleted ? "Undo delete" : "Delete highlight"}
            </button>
          </div>
        </details>
      </div>
    </article>
  );
}
