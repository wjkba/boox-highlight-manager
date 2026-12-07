import { useHighlightBooks, useRecentHighlights } from "../hooks";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import {
  cardClasses,
  errorTextClasses,
  metaTextClasses,
  pressableCardClasses,
  sectionDividerClasses,
  sectionTitleClasses,
  summaryLinkClasses,
} from "@/components/ui/styles";
import { useState, type ElementType } from "react";
import { Link, ScrollRestoration, useNavigate } from "react-router-dom";
import { canTrySample, isSampleLoaded, loadSampleLibrary, removeSampleLibrary } from "@/lib/sample";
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

/** Runs a sample library action, with its error shown in place. */
function useSampleAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function TrySample({ onLoaded }: { onLoaded: () => void }) {
  const { busy, error, run } = useSampleAction();
  return (
    <section className="grid gap-3">
      <div>
        <h2 className={sectionTitleClasses}>No export files at hand?</h2>
        <p className={metaTextClasses}>
          Look around with highlights from public-domain books. You can remove them in one tap.
        </p>
      </div>
      {error && <p className={errorTextClasses} role="alert">{error}</p>}
      <Button
        text={busy ? "Loading…" : "Try it with sample highlights"}
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await loadSampleLibrary();
            onLoaded();
          })
        }
        className="w-full"
      />
    </section>
  );
}

function SampleBanner({ onRemoved }: { onRemoved: () => void }) {
  const { busy, error, run } = useSampleAction();
  return (
    <section
      aria-label="Sample highlights"
      className={`${cardClasses} flex flex-col gap-2 border-dashed p-4 sm:flex-row sm:items-center sm:justify-between lg:px-5`}
    >
      <div>
        <p>You’re looking at sample highlights.</p>
        {error && <p className={errorTextClasses} role="alert">{error}</p>}
      </div>
      <Button
        variant="ghost"
        text={busy ? "Removing…" : "Remove and import mine"}
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await removeSampleLibrary();
            onRemoved();
          })
        }
        className="w-full shrink-0 underline sm:w-auto"
      />
    </section>
  );
}

const WELCOME_STEPS = [
  <>
    Export highlights from your e-reader.{" "}
    <Link to="/help" state={{ back: { to: "/", label: "Welcome" } }} className="underline">
      How to export
    </Link>
  </>,
  "Import the files here.",
  "Every day, 5 of them come back for a short review.",
];

export default function Home({
  ImportDatabaseComponent,
  ImportHighlightsComponent,
  reviewStatus,
}: {
  ImportDatabaseComponent: ElementType;
  /** Gets `firstRun`, so the welcome form stays on screen while it saves. */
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
  // Keeps the welcome form up while the first import saves, book by book.
  const [importing, setImporting] = useState(false);
  // The welcome text sits next to the file button only, not the book list after it.
  const [importStep, setImportStep] = useState("pick");
  const [sampleLoaded, setSampleLoaded] = useState(isSampleLoaded);

  // Avoid flashing the welcome screen while the database is still loading.
  if (highlights === undefined) return null;

  if (highlights.length > 0 && !importing)
    return (
      <Page title="Home">
        <div className="grid gap-8">
          {sampleLoaded && <SampleBanner onRemoved={() => setSampleLoaded(false)} />}
          <section
            aria-labelledby="home-review"
            className={`${cardClasses} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between lg:px-5`}
          >
            <div>
              <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
                <h2 id="home-review" className={sectionTitleClasses}>
                  Daily review
                </h2>
                {streakCount > 1 && (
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
                <li key={highlight.id} className="min-w-0">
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

  const intro = importStep === "pick" && !importing;
  return (
    <Page
      title="Welcome"
      description={
        intro &&
        "Get back the passages you highlighted, a few each day, instead of leaving them in your e-reader. Everything stays on this device."
      }
      width="narrow"
    >
      <div className="grid gap-10">
        {intro && (
          <ol className="grid gap-3">
            {WELCOME_STEPS.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className={`grid size-7 shrink-0 place-items-center tabular-nums ${cardClasses} text-sm font-medium`}
                >
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        )}
        <ImportHighlightsComponent
          firstRun={{
            onStep: setImportStep,
            onSaving: () => setImporting(true),
            onClose: () => {
              setImporting(false);
              setImportStep("pick");
            },
          }}
        />
        {intro && canTrySample && (
          <div className={sectionDividerClasses}>
            <TrySample onLoaded={() => setSampleLoaded(true)} />
          </div>
        )}
        {intro && (
          <details className={sectionDividerClasses}>
            <summary className={summaryLinkClasses}>
              Have a backup? Restore it
            </summary>
            <div className="pt-4">
              <ImportDatabaseComponent />
            </div>
          </details>
        )}
      </div>
    </Page>
  );
}
