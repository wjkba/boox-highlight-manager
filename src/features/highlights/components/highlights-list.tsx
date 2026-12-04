import { useHighlightBooks } from "../hooks";
import HighlightCard from "./highlight-card";
import { type Highlight } from "@/lib/store";
import { ruledListClasses } from "@/components/ui/styles";

interface HighlightListProps {
  highlights: Highlight[];
  hideBook?: boolean;
}

export default function HighlightsList({
  highlights = [],
  hideBook = false,
}: HighlightListProps) {
  const books = useHighlightBooks(highlights);
  return (
    <div className={ruledListClasses}>
      {highlights.map((highlight) => (
        <HighlightCard
          key={highlight.id}
          text={highlight.quote}
          bookId={highlight.bookId}
          book={books?.[highlight.bookId]}
          starred={highlight.starred}
          id={highlight.id!}
          hideBook={hideBook}
        />
      ))}
    </div>
  );
}
