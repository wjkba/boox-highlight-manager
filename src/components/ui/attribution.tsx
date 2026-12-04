import { BiSolidStar } from "react-icons/bi";
import { metaTextClasses } from "./styles";

const baseMetaClasses = "text-base text-neutral-600 dark:text-neutral-300";

type AttributionProps = {
  /** Undefined while loading or when the book is gone; null when the page already names the book. */
  book: { bookTitle: string; bookAuthor: string } | undefined | null;
  starred?: boolean;
  className?: string;
  /** "base" under a reading-size quote, where 14px would read as a footnote. */
  size?: "sm" | "base";
};

function sourceText(book: AttributionProps["book"]) {
  if (book === null) return null;
  if (!book) return "Book details unavailable";
  return `${book.bookTitle} · ${book.bookAuthor}`;
}

/** The line under a quote: where it comes from, and a star when it is starred. Inverts with a pressed `group` row. */
export default function Attribution({ book, starred = false, className = "", size = "sm" }: AttributionProps) {
  const source = sourceText(book);
  if (!source && !starred) return null;

  return (
    <p
      className={`flex items-start gap-1.5 ${size === "base" ? baseMetaClasses : metaTextClasses} group-active:text-inherit ${className}`}
    >
      {starred && (
        <BiSolidStar
          size={size === "base" ? 18 : 16}
          role={source ? "img" : undefined}
          aria-label={source ? "Starred" : undefined}
          aria-hidden={source ? undefined : true}
          className="mt-0.5 shrink-0 text-neutral-900 group-active:text-inherit dark:text-neutral-100 dark:group-active:text-inherit"
        />
      )}
      {source ? <cite className="min-w-0 break-words not-italic">{source}</cite> : "Starred"}
    </p>
  );
}
