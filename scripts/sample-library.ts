/**
 * Sample library for screenshots and demos, written as a backup file that
 * Import → "Replace database" accepts.
 *
 *   bun scripts/sample-library.ts > sample-library.json
 *
 * Dates are relative to today, so the daily review streak is alive and
 * today's review is still open whenever the file is generated.
 *
 * Every quote is verbatim from the Project Gutenberg text named next to its
 * book (only "--" is set as an em dash). All books are public domain in the
 * US and the EU: published before 1931, author and translator dead 70+ years.
 */
import type { Book, Highlight, List, ReviewDay } from "../src/lib/store/types";
import { reviewDayId, toLocalDay } from "../src/lib/store/settings";

type SampleBook = {
  title: string;
  author: string;
  /** Days ago the book's highlights were imported. */
  importedDaysAgo: number;
  /** Quotes; a leading "*" marks a starred highlight. */
  quotes: string[];
};

const BOOKS: SampleBook[] = [
  {
    // gutenberg.org/ebooks/15877, translated by George Long
    title: "Meditations",
    author: "Marcus Aurelius",
    importedDaysAgo: 240,
    quotes: [
      "Begin the morning by saying to thyself, I shall meet with the busybody, the ungrateful, arrogant, deceitful, envious, unsocial.",
      "*Do not act as if thou wert going to live ten thousand years.",
      "The universe is transformation: life is opinion.",
      "nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul",
      "very little indeed is necessary for living a happy life",
      "No longer talk at all about the kind of man that a good man ought to be, but be such.",
      "Loss is nothing else than change.",
      "Nothing happens to any man which he is not formed by nature to bear.",
      "How much trouble he avoids who does not look to see what his neighbor says or does or thinks",
    ],
  },
  {
    // gutenberg.org/ebooks/205
    title: "Walden",
    author: "Henry David Thoreau",
    importedDaysAgo: 190,
    quotes: [
      "The mass of men lead lives of quiet desperation.",
      "*I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.",
      "Our life is frittered away by detail.",
      "Simplicity, simplicity, simplicity!",
      "Time is but the stream I go a-fishing in.",
      "Books are the treasured wealth of the world and the fit inheritance of generations and nations.",
      "To read well, that is, to read true books in a true spirit, is a noble exercise",
      "A written word is the choicest of relics.",
      "Morning brings back the heroic ages.",
    ],
  },
  {
    // gutenberg.org/ebooks/2274
    title: "How to Live on 24 Hours a Day",
    author: "Arnold Bennett",
    importedDaysAgo: 150,
    quotes: [
      "*You wake up in the morning, and lo! your purse is magically filled with twenty-four hours of the unmanufactured tissue of the universe of your life!",
      "The supply of time, though gloriously regular, is cruelly restricted.",
      "No one can take it from you. It is unstealable.",
      "You have to live on this twenty-four hours of daily time.",
      "Beware of undertaking too much at the start.",
      "The next year, the next day, the next hour are lying ready for you, as perfect, as unspoilt, as if you had never wasted or misapplied a single moment in all your career.",
      "You can turn over a new leaf every hour if you choose.",
    ],
  },
  {
    // gutenberg.org/ebooks/64576, translated by Aubrey Stewart
    title: "On the Shortness of Life",
    author: "Seneca",
    importedDaysAgo: 120,
    quotes: [
      "*Life is long enough, if you know how to use it.",
      "But all duration is time, not life",
      "postponement is the greatest waste of life: it wrings day after day from us, and takes away the present by promising something hereafter",
      "we play with what is the most precious of all things",
      "Our swiftness in making use of our time ought therefore to vie with the swiftness of time itself",
    ],
  },
  {
    // gutenberg.org/ebooks/10714 ("The Essays of Arthur Schopenhauer; The Art of
    // Literature"), translated by T. Bailey Saunders
    title: "Essays",
    author: "Arthur Schopenhauer",
    importedDaysAgo: 90,
    quotes: [
      "*Reading is thinking with some one else's head instead of one's own.",
      "The safest way of having no thoughts of one's own is to take up a book every moment one has nothing else to do.",
      "if a thing is new, it is seldom good; because if it is good, it is only for a short time new.",
      "When a right thought springs up in the mind, it strives after expression and is not long in reaching it; for clear thought easily finds words to fit it.",
      "A man should read only when his own thoughts stagnate at their source, which will happen often enough even with the best of minds.",
    ],
  },
  {
    // gutenberg.org/ebooks/18269, translated by W. F. Trotter
    title: "Pensées",
    author: "Blaise Pascal",
    importedDaysAgo: 70,
    quotes: [
      "*I have discovered that all the unhappiness of men arises from one single fact, that they cannot stay quietly in their own chamber.",
      "The heart has its reasons, which reason does not know.",
      "Man is but a reed, the most feeble thing in nature; but he is a thinking reed.",
      "So we never live, but we hope to live",
    ],
  },
  {
    // gutenberg.org/ebooks/84
    title: "Frankenstein",
    author: "Mary Shelley",
    importedDaysAgo: 45,
    quotes: [
      "Beware, for I am fearless and therefore powerful.",
      "Nothing is so painful to the human mind as a great and sudden change.",
      "I was benevolent and good; misery made me a fiend.",
      "Learn from me, if not by my precepts, at least by my example, how dangerous is the acquirement of knowledge",
    ],
  },
  {
    // gutenberg.org/ebooks/219
    title: "Heart of Darkness",
    author: "Joseph Conrad",
    importedDaysAgo: 30,
    quotes: [
      "*We live, as we dream--alone.",
      "I don't like work--no man does--but I like what is in the work--the chance to find yourself.",
      "The mind of man is capable of anything--because everything is in it, all the past as well as all the future.",
    ],
  },
  {
    // gutenberg.org/ebooks/64457
    title: "The Common Reader",
    author: "Virginia Woolf",
    importedDaysAgo: 12,
    quotes: [
      "*Life is not a series of gig lamps symmetrically arranged; but a luminous halo, a semi-transparent envelope surrounding us from the beginning of consciousness to the end.",
      "Let us record the atoms as they fall upon the mind in the order in which they fall",
    ],
  },
  {
    // gutenberg.org/ebooks/20203
    title: "The Autobiography of Benjamin Franklin",
    author: "Benjamin Franklin",
    importedDaysAgo: 4,
    quotes: ["Order. Let all your things have their places; let each part of your business have its time."],
  },
];

/** Lists name highlights by the start of their quote. */
const LISTS: { name: string; quotes: string[] }[] = [
  {
    name: "Attention",
    quotes: [
      "I have discovered that all",
      "Our life is frittered",
      "Simplicity, simplicity",
      "The supply of time",
      "postponement is the greatest",
      "How much trouble he avoids",
    ],
  },
  {
    name: "On reading",
    quotes: [
      "Reading is thinking",
      "The safest way of having",
      "A man should read only",
      "Books are the treasured",
      "To read well",
      "A written word",
      "Let us record the atoms",
    ],
  },
  {
    name: "Mornings",
    quotes: ["Begin the morning", "You wake up in the morning", "Morning brings back", "Order. Let all"],
  },
];

/**
 * Typed in by hand after the imports (Add highlight), newest first. Home shows
 * the three newest highlights, so these are the ones a screenshot opens with.
 */
const ADDED_BY_HAND = ["Reading is thinking", "Begin the morning", "Life is long enough"];

/** Days in a row with a finished review, ending yesterday. */
const STREAK_DAYS = 23;

export function buildSampleLibrary(now = new Date()) {
  const daysAgo = (days: number, hour = 21) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour);
    return date.toISOString();
  };

  const books: Book[] = [];
  const highlights: Highlight[] = [];
  BOOKS.forEach((book, bookIndex) => {
    const bookId = bookIndex + 1;
    books.push({ id: bookId, bookTitle: book.title, bookAuthor: book.author });
    book.quotes.forEach((raw, quoteIndex) => {
      const id = highlights.length + 1;
      // Read over the weeks before the import, a couple of highlights per sitting.
      const readDaysAgo = book.importedDaysAgo + 2 + (book.quotes.length - quoteIndex) * 2;
      // The newest import hasn't come up in review yet; older ones are spread
      // over the last three weeks, so some are due today and some are not.
      const reviewedDaysAgo = book.importedDaysAgo < 7 ? null : 1 + ((id * 5) % 20);
      const quote = raw.replace(/^\*/, "").replace(/--/g, "—");
      const byHand = ADDED_BY_HAND.findIndex((start) => quote.startsWith(start));
      highlights.push({
        id,
        bookId,
        quote,
        starred: raw.startsWith("*"),
        date: daysAgo(readDaysAgo, 20 + (quoteIndex % 3)),
        dateAdded: byHand === -1 ? daysAgo(book.importedDaysAgo, 18) : daysAgo(1 + byHand, 22),
        lastReviewed: reviewedDaysAgo === null ? null : daysAgo(reviewedDaysAgo, 8),
      });
    });
  });

  const lists: List[] = LISTS.map((list, index) => ({
    id: index + 1,
    name: list.name,
    highlightIds: list.quotes.map((start) => {
      const highlight = highlights.find((h) => h.quote.startsWith(start));
      if (!highlight) throw new Error(`No highlight starts with "${start}"`);
      return highlight.id;
    }),
  }));

  const reviewDays: ReviewDay[] = Array.from({ length: STREAK_DAYS }, (_, index) => {
    const date = toLocalDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - index - 1));
    return { id: reviewDayId(date), date, skipped: false };
  });

  return { books, highlights, lists, reviewDays };
}

if (import.meta.main) {
  console.log(JSON.stringify(buildSampleLibrary(), null, 2));
}
