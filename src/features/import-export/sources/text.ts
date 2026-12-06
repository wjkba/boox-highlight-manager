/**
 * One line of text from an export: line breaks and no-break spaces become plain
 * spaces. Imports skip quotes that are already saved, so changing this changes
 * which re-imported highlights count as new.
 */
export function cleanText(text: string): string {
  return text.replace(/\n/g, " ").replace(/\xa0/g, " ").trim();
}

/** Stand-in when an export has no readable date, so one bad entry doesn't sink the file. */
export const UNKNOWN_DATE = new Date(0).toISOString();
