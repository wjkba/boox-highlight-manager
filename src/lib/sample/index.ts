import { isServerBuild, store } from "@/lib/store";

/**
 * The welcome screen's sample library, so someone without export files at
 * hand can see the app. Browser-only build: a synced library is shared, and
 * a demo doesn't belong in it.
 */
export const canTrySample = !isServerBuild;

const FLAG = "sampleLibrary";

function setFlag(loaded: boolean) {
  try {
    if (loaded) localStorage.setItem(FLAG, "1");
    else localStorage.removeItem(FLAG);
  } catch {
    // Private mode: the sample banner just doesn't show.
  }
}

export function isSampleLoaded() {
  try {
    return canTrySample && localStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
}

export async function loadSampleLibrary() {
  const { buildSampleLibrary } = await import("./library");
  await store.replaceFromJson(JSON.stringify(buildSampleLibrary(new Date(), { streakDays: 0 })));
  setFlag(true);
}

/** Empties the library. Settings stay as they are. */
export async function removeSampleLibrary() {
  await store.replaceFromJson(JSON.stringify({ books: [], highlights: [], lists: [], reviewDays: [] }));
  setFlag(false);
}

/** A restored backup replaced the sample. */
export const forgetSampleLibrary = () => setFlag(false);
