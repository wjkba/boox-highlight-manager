import { useHighlightBooks, useRecentHighlights } from "../hooks";
import Attribution from "@/components/ui/attribution";
import { BiSolidFlame } from "react-icons/bi";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import {
  cardClasses,
  metaTextClasses,
  quoteClasses,
  ruledListClasses,
  ruledRowLinkClasses,
  sectionDividerClasses,
  sectionTitleClasses,
} from "@/components/ui/styles";
import type { ElementType } from "react";
import type { Highlight } from "@/lib/store";
import { Link, ScrollRestoration, useNavigate } from "react-router-dom";

/** Stable fallback so the books query isn't re-subscribed on every render while loading. */
const NO_HIGHLIGHTS: Highlight[] = [];

export default function Home({
  ImportDatabaseComponent,
  UploadBooxComponent,
  reviewStatus,
}: {
  ImportDatabaseComponent: ElementType;
  UploadBooxComponent: ElementType;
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
                  <p
                    className={`flex items-center gap-1 tabular-nums ${metaTextClasses}`}
                  >
                    <BiSolidFlame size={16} aria-hidden="true" />
                    {streakCount} {streakCount === 1 ? "day" : "days"} streak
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
                className="min-h-11 content-center text-sm font-medium underline"
              >
                See all
              </Link>
            </div>
            <ul className={ruledListClasses}>
              {highlights.map((highlight) => (
                <li key={highlight.id}>
                  <Link to={`/highlight/${highlight.id}`} className={`${ruledRowLinkClasses} py-5`}>
                    <blockquote className={`${quoteClasses} line-clamp-4`}>{highlight.quote}</blockquote>
                    <Attribution
                      book={books?.[highlight.bookId]}
                      starred={highlight.starred}
                      className="mt-3"
                    />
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
        <UploadBooxComponent />
        <section className={sectionDividerClasses}>
          <ImportDatabaseComponent />
        </section>
      </div>
    </Page>
  );
}
