import { useObservable } from "dexie-react-hooks";
import { moveLegacySettings } from "./legacy-settings";
import { createLocalStore } from "./local/local-store";
import type { HighlightStore } from "./store";
import { createSyncedStore, type SyncEngine } from "./sync";

export type { Book, Highlight, List, NewHighlight, ReviewDay, Settings } from "./types";
export { DEFAULT_SETTINGS, SETTING_LIMITS, toLocalDay } from "./settings";
export type { HighlightSortField, HighlightStore, SortOrder, StoreObservable } from "./store";
export { useSyncStatus, type SyncState, type SyncStatus } from "./sync";

/** Set at build time. The Docker image builds with "server"; everything else is browser-only. */
export const isServerBuild = import.meta.env.VITE_BACKEND === "server";

function createBackend(): { store: HighlightStore; sync: SyncEngine | null } {
  if (!isServerBuild) return { store: createLocalStore(), sync: null };
  const { store, engine } = createSyncedStore({
    onSignedOut(loginPath, initial) {
      // Opening the app signed out goes straight to sign-in. Later (an expired
      // session) the app keeps working offline and shows a sign-in prompt.
      if (initial && loginPath) redirectToLogin(loginPath);
    },
  });
  return { store, sync: engine };
}

export function redirectToLogin(loginPath: string) {
  const returnTo = `${window.location.pathname}${window.location.search}`;
  window.location.assign(`${loginPath}?returnTo=${encodeURIComponent(returnTo)}`);
}

const backend = createBackend();

/** The active data source. */
export const store: HighlightStore = backend.store;
/** Server sync, or null in the browser-only build. */
export const sync: SyncEngine | null = backend.sync;

void moveLegacySettings(store);

/** Live result of `querier`: undefined while loading, refreshed when the data changes. */
export function useStoreQuery<T>(querier: () => Promise<T>, deps: unknown[] = []): T | undefined {
  return useObservable(() => store.observe(querier), deps);
}
