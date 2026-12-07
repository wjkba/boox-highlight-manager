import { useHighlightBooks, useRecentHighlights } from "../hooks";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import {
  cardClasses,
  metaTextClasses,
  pressableCardClasses,
  sectionDividerClasses,
  sectionTitleClasses,
} from "@/components/ui/styles";
import type { ElementType } from "react";
import { Link, ScrollRestoration, useNavigate } from "react-router-dom";
import type { Book, Highlight } from "@/lib/store";

const NO_HIGHLIGHTS: Highlight[] = [];

/**
 * "Title · Author" on one line in the single-column layout. In the three-column
 * grid the title and author get a line each, cut short instead of wrapping.
 */
function SourceLine({ book, loading }: { book: Book | undefined; loading: boolean }) {
  if (loading) return <span className="block">{"\u00a0"}</span>; // keep the line's height while books load
  if (!book) return <span className="block truncate">Book details unavailable</span>;
  return (
    <span className="block truncate">
      <span className="sm:block sm:truncate">{book.bookTitle}</span>
      <span className="sm:hidden"> · </span>
      <span className="sm:block sm:truncate">{book.bookAuthor}</span>
    </span>
  );
}

export default function Home({
  ImportDatabaseComponent,
  ImportHighlightsComponent,
  reviewStatus,
}: {
  ImportDatabaseComponent: ElementType;
  ImportHighlightsComponent: ElementType;
  /** Undefined while loading. */
  reviewStatus: { completedToday: boolean; streak: number } | undefined;
}) {
  const navigate = useNavigate();
  const highlights = useRecentHighlights();
  const books = useHighlightBooks(highlights ?? NO_HIGHLIGHTS);
  // Treated as done while loading, so the review prompt doesn't flash.
  const isReviewCompleted = reviewStatus?.completedToday ?? true;
  const streakCount = reviewStatus?.streak ?? 0;

  // Avoid flashing the welcome screen while the database is still loading.
  if (highlights === undefined) return null;

  if (highlights && highlights.length > 0)
    return (
      <Page title="Home">
        <div className="grid gap-8">
          <section
            aria-labelledby="home-review"
            className={`${cardClasses} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between lg:px-5`}
          >
            <div>
              <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
                <h2 id="home-review" className={sectionTitleClasses}>
                  Daily review
                </h2>
                {streakCount > 0 && (
                  <p className={`tabular-nums ${metaTextClasses}`}>
                    {streakCount}-day streak
                  </p>
                )}
              </div>
              <p>
                {isReviewCompleted
                  ? "You’ve finished today’s review. Come back tomorrow."
                  : "A few highlights are waiting for you today."}
              </p>
            </div>
            {!isReviewCompleted && (
              <Button
                text="Start daily review"
                onClick={() => navigate("/review")}
                className="w-full shrink-0 sm:w-auto"
              />
            )}
          </section>

          <section aria-labelledby="home-newest">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 id="home-newest" className={sectionTitleClasses}>
                Newest highlights
              </h2>
              <Link
                to="/all"
                className="-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm px-2 text-sm font-medium underline"
              >
                See all
              </Link>
            </div>
            <ul className="grid gap-2 sm:grid-cols-3">
              {highlights.map((highlight) => (
                <li key={highlight.id}>
                  <Link
                    to={`/highlight/${highlight.id}`}
                    className={`${cardClasses} flex h-full flex-col p-4 lg:px-5 ${pressableCardClasses}`}
                  >
                    <span className="line-clamp-5 font-literata leading-relaxed">{highlight.quote}</span>
                    <cite className={`mt-auto pt-3 not-italic ${metaTextClasses}`}>
                      <SourceLine book={books?.[highlight.bookId]} loading={!books} />
                    </cite>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <ScrollRestoration />
      </Page>
    );

  return (
    <Page
      title="Welcome"
      description="Import your highlights to get started. Everything stays on this device."
      width="narrow"
    >
      <div className="grid gap-10">
        <ImportHighlightsComponent />
        <section className={sectionDividerClasses}>
          <ImportDatabaseComponent />
        </section>
      </div>
    </Page>
  );
}
