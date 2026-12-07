import FocusHeader from "@/components/layout/focus-header";
import { completeDailyReview, getDailyReviewQuotes, setHighlightStarred } from "../api";
import { useHasHighlights, useReviewBook, useReviewStatus } from "../hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import { Highlight } from "@/lib/store";
import Button from "@/components/ui/button";
import Page from "@/components/ui/page";
import EmptyState from "@/components/ui/empty-state";
import { cardClasses, errorTextClasses, metaTextClasses } from "@/components/ui/styles";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { ElementType } from "react";

/** Full-screen review: no tab bar, just a way back home, in one centred column. */
function ReviewShell({
  children,
  busy = false,
  padForButtons = false,
}: {
  children: ReactNode;
  busy?: boolean;
  padForButtons?: boolean;
}) {
  return (
    <div
      aria-busy={busy || undefined}
      className={`flex min-h-svh justify-center dark:bg-neutral-800 dark:text-white ${
        padForButtons ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-0" : ""
      }`}
    >
      <div className="w-full max-w-[600px] px-4">
        <FocusHeader />
        <main className="lg:pt-8">{children}</main>
      </div>
    </div>
  );
}

export default function DailyReviewPage({
  DailyReviewButtonsComponent,
  HighlightCardComponent,
}: {
  DailyReviewButtonsComponent: ElementType;
  HighlightCardComponent: ElementType;
}) {
  const [dailyHighlights, setDailyHighlights] = useState<Highlight[] | null>(
    null,
  );
  const [activeHighlight, setActiveHighlight] = useState<Highlight | null>(
    null,
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [toDeleteIds, setToDeleteIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isStarUpdating, setIsStarUpdating] = useState(false);
  const starMutationInFlight = useRef(false);
  const reviewStatus = useReviewStatus();
  const libraryHasHighlights = useHasHighlights();
  const reviewIsCompleted = reviewStatus?.completedToday ?? false;
  const navigate = useNavigate();
  const activeBook = useReviewBook(activeHighlight?.bookId);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const fetchDaily = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setActionError(null);

    try {
      const daily = await getDailyReviewQuotes();
      setDailyHighlights(daily);
      setActiveHighlight(daily[0] ?? null);
      setCurrentIndex(0);
    } catch (error) {
      console.error("Failed to fetch daily highlights:", error);
      setLoadError(
        "We couldn’t load today’s review. Try again or import more highlights.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDaily();
  }, [fetchDaily]);

  async function handleNext() {
    if (dailyHighlights && !isFinishing && !isStarUpdating) {
      const nextIndex = currentIndex + 1;
      if (nextIndex > dailyHighlights.length - 1) {
        setIsFinishing(true);
        setActionError(null);
        try {
          // Recording today's review switches this screen to "Done for today".
          await updateReviewedQuotes();
        } catch (error) {
          console.error("Failed to finish daily review:", error);
          setActionError(
            "Your review could not be saved. Try finishing again.",
          );
        } finally {
          setIsFinishing(false);
        }
      } else {
        setActiveHighlight(dailyHighlights[nextIndex]);
        setCurrentIndex(nextIndex);
      }
    }
  }

  function handleBack() {
    if (dailyHighlights && !isFinishing && !isStarUpdating) {
      const nextIndex = currentIndex - 1;
      if (nextIndex < 0) {
        return;
      } else {
        setActiveHighlight(dailyHighlights[nextIndex]);
        setCurrentIndex(nextIndex);
      }
    }
  }
  async function handleAddToStarred() {
    if (activeHighlight && !isStarUpdating && !starMutationInFlight.current) {
      const starred = !activeHighlight.starred;
      starMutationInFlight.current = true;
      setIsStarUpdating(true);
      setActionError(null);
      try {
        await setHighlightStarred(activeHighlight.id, starred);
        const updatedDailyHighlights = dailyHighlights?.map((highlight) =>
          highlight.id === activeHighlight.id
            ? { ...highlight, starred }
            : highlight,
        );
        if (updatedDailyHighlights) setDailyHighlights(updatedDailyHighlights);
        setActiveHighlight({ ...activeHighlight, starred });
        setActionStatus(
          starred ? "Highlight starred." : "Highlight unstarred.",
        );
      } catch (error) {
        console.error("Failed to update starred highlight:", error);
        setActionError("The star could not be saved. Try again.");
      } finally {
        starMutationInFlight.current = false;
        setIsStarUpdating(false);
      }
    }
  }
  function handleMarkForDelete() {
    if (activeHighlight && !isStarUpdating && !isFinishing) {
      const activeHighlightId = activeHighlight.id;
      if (!toDeleteIds.includes(activeHighlightId)) {
        setToDeleteIds((s) => [...s, activeHighlightId]);
        setActionStatus(
          "Highlight marked for deletion. Select undo to keep it.",
        );
        return;
      }
      setToDeleteIds((s) => s.filter((id) => id !== activeHighlightId));
      setActionStatus("Highlight kept.");
    }
  }

  async function updateReviewedQuotes() {
    if (!dailyHighlights) throw new Error("No daily highlights loaded");
    await completeDailyReview(
      dailyHighlights.map(({ id }) => id),
      toDeleteIds,
    );
  }

  if (isLoading || reviewStatus === undefined || libraryHasHighlights === undefined) {
    return (
      <ReviewShell busy>
        <Page title="Daily review" width="reading">
          <div className={`${cardClasses} p-6`}>
            <output aria-live="polite" className="font-literata text-lg">
              Loading today’s highlights…
            </output>
            <div className="mt-6 grid gap-3" aria-hidden="true">
              <div className="h-3 w-1/3 bg-stone-200 dark:bg-neutral-700" />
              <div className="h-3 w-full bg-stone-200 dark:bg-neutral-700" />
              <div className="h-3 w-4/5 bg-stone-200 dark:bg-neutral-700" />
            </div>
          </div>
        </Page>
      </ReviewShell>
    );
  }

  if (loadError) {
    return (
      <ReviewShell>
        <Page title="Daily review" width="reading">
          <EmptyState
            title="Review unavailable"
            action={
              <div className="grid gap-2 sm:flex">
                <Button text="Try again" onClick={fetchDaily} />
                <Button variant="ghost" text="Import highlights" onClick={() => navigate("/import")} />
              </div>
            }
          >
            {loadError}
          </EmptyState>
        </Page>
      </ReviewShell>
    );
  }

  if (
    !reviewIsCompleted &&
    (!dailyHighlights || dailyHighlights.length === 0)
  ) {
    return (
      <ReviewShell>
        <Page title="Daily review" width="reading">
          {libraryHasHighlights === false ? (
            <EmptyState
              title="No highlights yet"
              action={
                <Button text="Import highlights" onClick={() => navigate("/import")} className="w-full sm:w-auto" />
              }
            >
              Import highlights from your e-reader, and a few of them will come back here each day.
            </EmptyState>
          ) : (
            <EmptyState
              title="Nothing to review"
              action={<Button text="Open Settings" onClick={() => navigate("/settings")} className="w-full sm:w-auto" />}
            >
              All your books are left out of daily review. You can bring them back in Settings.
            </EmptyState>
          )}
        </Page>
      </ReviewShell>
    );
  }

  if (reviewIsCompleted) {
    const { streak } = reviewStatus;
    return (
      <ReviewShell>
        <Page title="Daily review" width="reading">
          <EmptyState
            title={streak > 1 ? `Done for today · ${streak} days in a row` : "Done for today"}
            action={
              <Button
                text="Back to home"
                onClick={() => navigate("/home")}
                className="w-full sm:w-auto"
              />
            }
          >
            <output aria-live="polite" className="grid gap-1">
              <span>A new set of highlights will be waiting tomorrow. Starred ones stay in Starred.</span>
              {toDeleteIds.length > 0 && (
                <span className={metaTextClasses}>
                  Deleted {toDeleteIds.length === 1 ? "1 highlight" : `${toDeleteIds.length} highlights`}
                </span>
              )}
            </output>
          </EmptyState>
        </Page>
      </ReviewShell>
    );
  }

  if (activeHighlight && dailyHighlights) {
    return (
      <ReviewShell padForButtons>
        <Page
          title="Daily review"
          description={
            <output aria-live="polite" className="tabular-nums">
              Highlight {currentIndex + 1} of {dailyHighlights.length}
            </output>
          }
          width="reading"
        >
          {actionError && (
            <p className={`mb-4 ${errorTextClasses}`} role="alert">
              {actionError}
            </p>
          )}
          {actionStatus && (
            <output className="sr-only" aria-live="polite">
              {actionStatus}
            </output>
          )}
          <HighlightCardComponent
            key={`${activeHighlight.id}-${currentIndex}`}
            bookId={activeHighlight.bookId}
            id={activeHighlight.id}
            starred={activeHighlight.starred}
            text={activeHighlight.quote}
            book={activeBook}
            onStar={handleAddToStarred}
            onDelete={handleMarkForDelete}
            isDeleted={toDeleteIds.includes(activeHighlight.id)}
            isFinishing={isFinishing}
            isStarUpdating={isStarUpdating}
            options={["hideDelete", "hideStar"]}
          />
          <DailyReviewButtonsComponent
            currentIndex={currentIndex}
            onBack={handleBack}
            onNext={handleNext}
            numberOfCards={dailyHighlights.length}
            isFinishing={isFinishing}
            isStarUpdating={isStarUpdating}
          />
        </Page>
      </ReviewShell>
    );
  }
}
