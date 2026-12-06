/**
 * The "Added on …" part of a clipping, in whatever language and order the
 * Kindle wrote it:
 *
 *   Added on Saturday, 7 October 2017 15:02:32
 *   Added on Sunday, August 11, 2019 11:19:01 PM
 *   Added on Sunday, 30 August 15 10:42:16 GMT+00:59
 *   Hinzugefügt am Donnerstag, 29. September 2016 00:11:07
 *
 * Month names are known in the European languages a Kindle offers; Japanese
 * and Chinese Kindles write the date as 2016年9月29日.
 *
 * The time has no zone, so it is read as local time, like the device showed it.
 */

const MONTH_NAMES = [
  // English, German, French, Spanish, Italian, Portuguese, Dutch
  "january february march april may june july august september october november december",
  "januar februar märz april mai juni juli august september oktober november dezember",
  "janvier février mars avril mai juin juillet août septembre octobre novembre décembre",
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
  "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre",
  "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro",
  "januari februari maart april mei juni juli augustus september oktober november december",
];

const MONTHS = new Map<string, number>(
  MONTH_NAMES.flatMap((names) => names.split(" ").map((name, month) => [name, month] as const)),
);

const TIME = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i;
const CJK_DATE = /(\d{4})年(\d{1,2})月(\d{1,2})日/;

function findMonth(text: string): number | undefined {
  for (const [word] of text.toLowerCase().matchAll(/\p{L}+/gu)) {
    const month = MONTHS.get(word);
    if (month !== undefined) return month;
  }
}

/** Day, month (0-based) and year from the text before the time. */
function parseDay(text: string): [day: number, month: number, year: number] | null {
  const cjk = CJK_DATE.exec(text);
  if (cjk) return [Number(cjk[3]), Number(cjk[2]) - 1, Number(cjk[1])];

  const month = findMonth(text);
  const numbers = text.match(/\d+/g) ?? [];
  if (month === undefined || numbers.length < 2) return null;
  // Older Kindles write two-digit years ("5 June 11").
  const yearIndex = numbers.findIndex((n) => n.length === 4);
  const year = yearIndex === -1 ? 2000 + Number(numbers.at(-1)) : Number(numbers[yearIndex]);
  const day = numbers.find((_, index) => index !== (yearIndex === -1 ? numbers.length - 1 : yearIndex));
  return [Number(day), month, year];
}

/** ISO date string, or null when the text doesn't hold a date this can read. */
export function parseKindleDate(text: string): string | null {
  const time = TIME.exec(text);
  // Everything after the time (a zone like "GMT+00:59") would add stray numbers.
  const parts = parseDay(time ? text.slice(0, time.index) : text);
  if (!parts) return null;

  const [day, month, year] = parts;
  let hours = time ? Number(time[1]) : 0;
  const meridiem = time?.[4]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;

  const date = new Date(year, month, day, hours, time ? Number(time[2]) : 0, time?.[3] ? Number(time[3]) : 0);
  // Rejects impossible dates instead of letting 31 February roll into March.
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date.toISOString();
}
