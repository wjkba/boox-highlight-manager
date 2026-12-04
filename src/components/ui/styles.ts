/**
 * Shared class strings so every screen draws fields, cards, menus and status text
 * the same way. Follows EINK_UI_STYLE_GUIDE.md: flat borders, square corners,
 * inversion for pressed states, one grey for meta text.
 */

/**
 * Pressed state: full inversion, readable in grayscale and fast-refresh modes.
 * Repeated under `can-hover:` because that variant is a media query emitted after
 * plain `active:`, so a `can-hover:hover:` fill or text colour would otherwise
 * win while a mouse button is held and leave half the inversion (white on grey).
 */
export const pressedClasses =
  "active:bg-neutral-900 active:text-white dark:active:bg-neutral-100 dark:active:text-neutral-900 can-hover:active:bg-neutral-900 can-hover:active:text-white can-hover:dark:active:bg-neutral-100 can-hover:dark:active:text-neutral-900";

/** A whole card that is a link (book, list, quote preview). */
export const pressableCardClasses = `can-hover:hover:bg-stone-100 can-hover:dark:hover:bg-neutral-900 ${pressedClasses}`;

/** Thin rule above a secondary section of a page, e.g. "Restore a backup". */
export const sectionDividerClasses =
  "border-t border-stone-400 pt-8 dark:border-stone-500";

/** Text inputs, selects and textareas. */
export const fieldClasses =
  "min-h-11 w-full min-w-0 border border-neutral-900 bg-white px-3 py-2 text-base text-neutral-900 placeholder:text-neutral-500 dark:border-neutral-100 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400";

export const labelClasses = "mb-1 block text-sm font-medium";

/** Heading of a section inside a page (an h2, or a fieldset legend). */
export const sectionTitleClasses = "text-lg font-medium";

/** Secondary text: authors, descriptions, helper copy. */
export const metaTextClasses = "text-sm text-neutral-600 dark:text-neutral-300";

/**
 * Collections (highlights, books, lists) are columns of entries separated by
 * rules and whitespace, not boxes (style guide §4). Boxes are kept for state and
 * action: a panel with a button, a warning, an empty state, an edit form.
 */
export const ruledListClasses = "divide-y divide-neutral-600 dark:divide-neutral-400";

/** The same rule as a single edge, for a ruled list that ends right before an action. */
export const ruleBottomClasses = "border-b border-neutral-600 dark:border-neutral-400";

/**
 * A whole ruled entry that is a link. It fills the row from rule to rule, and
 * bleeds 12px past the text on both sides so the hover fill and pressed
 * inversion frame the text instead of touching it.
 */
export const ruledRowLinkClasses = `group -mx-3 block px-3 ${pressableCardClasses}`;

/**
 * The ⋮ button of a ruled row, laid over the row's link in its top-right corner.
 * The row needs `relative`, and its link `pr-14` so text never runs under it.
 */
export const rowActionClasses = "absolute -right-3";

/** A quote in a list. */
export const quoteClasses =
  "max-w-prose text-pretty break-words font-literata leading-[clamp(1.4em,_1.5em+0.5vw,_1.65em)] lg:text-lg";

/**
 * A quote that is the whole screen: a single highlight, daily review. Short quotes
 * get a larger size; long passages stay at a book-like size so they don't turn
 * into a wall. The optical size is pinned to text so large sizes keep sturdy
 * strokes and even spacing (Literata's display cut is thin, which e-ink dithers).
 */
export function readingQuoteClasses(text: string) {
  const size =
    text.length <= 140
      ? "text-xl leading-[1.55] lg:text-[1.625rem] lg:leading-[1.5]"
      : "text-lg leading-[1.7] lg:text-xl lg:leading-[1.7]";
  return `max-w-prose text-pretty break-words font-literata [font-variation-settings:'opsz'_14] ${size}`;
}

/** Resting card border. Editing/confirming cards use `activeCardClasses`. */
export const cardClasses = "border border-stone-400 dark:border-stone-500";
export const activeCardClasses = "border border-neutral-900 dark:border-neutral-100";

export const errorTextClasses = "text-sm text-red-700 dark:text-red-400";
export const successTextClasses = "text-sm text-green-700 dark:text-green-400";

/** Pop-over menu opened from a card's options button. */
export const menuClasses =
  "absolute right-0 top-full z-10 w-max min-w-[11rem] max-w-[calc(100vw-2rem)] divide-y divide-neutral-300 border border-neutral-900 bg-white p-1 text-neutral-900 dark:divide-neutral-600 dark:border-neutral-100 dark:bg-neutral-900 dark:text-neutral-100";
export const menuItemClasses = `flex min-h-11 w-full items-center gap-2 px-2 text-left text-sm can-hover:hover:bg-neutral-100 can-hover:dark:hover:bg-neutral-700 ${pressedClasses}`;

/** Square icon-only button (card options, star). */
export const iconButtonClasses = `grid size-11 shrink-0 place-items-center text-neutral-700 can-hover:hover:bg-neutral-200 dark:text-neutral-300 can-hover:dark:hover:bg-neutral-700 ${pressedClasses}`;
