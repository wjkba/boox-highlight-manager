import Dexie from "dexie";
import { createDexieStore } from "../local/local-store";
import { SYNC_DATABASE_NAME, SYNC_DATABASE_SCHEMA, SYNC_DATABASE_VERSION } from "../local/schema";
import type { HighlightStore } from "../store";
import { changeTrackingMiddleware } from "./change-tracking";
import { createSyncEngine, type SyncDatabase, type SyncEngineOptions } from "./engine";

export { useSyncStatus, type SyncState, type SyncStatus } from "./status";
export type { SyncEngine } from "./engine";

/**
 * Store backed by a local IndexedDB cache that syncs with the server. Reads and
 * writes stay local and instant; the engine moves changes in the background.
 */
export function createSyncedStore(options: SyncEngineOptions & { databaseName?: string } = {}) {
  const db = new Dexie(options.databaseName ?? SYNC_DATABASE_NAME) as SyncDatabase;
  // The engine doesn't exist yet when the middleware is created.
  let notify = () => {};
  db.use(changeTrackingMiddleware(() => notify()));
  db.version(SYNC_DATABASE_VERSION)
    .stores(SYNC_DATABASE_SCHEMA)
    // An older app version skipped collections it didn't know and moved its
    // cursor past them, so pull everything again to pick those records up.
    .upgrade((tx) => tx.table("_meta").delete("cursor"));
  const engine = createSyncEngine(db, options);
  notify = engine.notifyLocalChange;
  const store: HighlightStore = createDexieStore(db);
  return { store, engine, db };
}
