import {
  COLLECTIONS,
  MAX_PUSH_CHANGES,
  SYNC_EVENT,
  type Change,
  type MeResponse,
  type SyncResponse,
  type UnauthorizedResponse,
} from "@boox-highlights/shared";
import type { Table } from "dexie";
import type { LocalDatabase } from "../local/schema";
import { disableChangeTracking, pendingKey, type PendingChange } from "./change-tracking";
import { useSyncStatus, type SyncStatus } from "./status";

export type SyncDatabase = LocalDatabase & {
  _pending: Table<PendingChange, string>;
  _meta: Table<{ key: string; value: unknown }, string>;
};

export type SyncEngineOptions = {
  /** Server origin; empty for the page's own origin. */
  baseUrl?: string;
  fetch?: typeof fetch;
  /** Omit where EventSource doesn't exist; changes from other devices then arrive on the next sync. */
  EventSource?: typeof EventSource;
  /** Debounce between a local write and pushing it. */
  pushDelayMs?: number;
  /** Called when the server rejects the session. `initial` is true before the first successful sign-in check. */
  onSignedOut?: (loginPath: string | null, initial: boolean) => void;
};

class SyncError extends Error {
  constructor(
    readonly kind: "offline" | "signed-out" | "error",
    message: string,
    readonly loginPath: string | null = null,
  ) {
    super(message);
  }
}

const RETRY_MAX_MS = 60_000;
const FALLBACK_INTERVAL_MS = 5 * 60_000;

export function createSyncEngine(db: SyncDatabase, options: SyncEngineOptions = {}) {
  const baseUrl = options.baseUrl ?? "";
  const fetchImpl = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const pushDelayMs = options.pushDelayMs ?? 300;

  let timer: ReturnType<typeof setTimeout> | undefined;
  let interval: ReturnType<typeof setInterval> | undefined;
  let running: Promise<void> | null = null;
  let rerun = false;
  let failures = 0;
  let verifiedUser = false;
  let everVerified = false;
  let started = false;
  let events: EventSource | null = null;
  const cleanups: (() => void)[] = [];

  const setStatus = (patch: Partial<SyncStatus>) => useSyncStatus.setState(patch);

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, { credentials: "same-origin", ...init });
    } catch {
      throw new SyncError("offline", "Can't reach the server");
    }
    if (response.status === 401) {
      const body = (await response.json().catch(() => ({}))) as Partial<UnauthorizedResponse>;
      throw new SyncError("signed-out", "Signed out", body.login ?? null);
    }
    if (response.status === 400) {
      // Retrying won't help until the offending record changes, so say so instead of a bare status code.
      const body = (await response.json().catch(() => ({}))) as { issues?: { path?: unknown[]; message?: string }[] };
      const issue = body.issues?.[0];
      const detail = issue ? `: ${issue.path?.join(".") ?? ""} ${issue.message ?? ""}`.trimEnd() : "";
      throw new SyncError("error", `The server rejected a change from this device${detail}`);
    }
    if (!response.ok) throw new SyncError("error", `Server error (${response.status})`);
    return (await response.json()) as T;
  }

  /** Clears the cache when a different user signs in on this device. */
  async function verifyUser() {
    const me = await request<MeResponse>("/api/me");
    const stored = await db._meta.get("userId");
    if (stored && stored.value !== me.user.id) await clearLocalData();
    if (stored?.value !== me.user.id) await db._meta.put({ key: "userId", value: me.user.id });
    verifiedUser = true;
    everVerified = true;
    setStatus({ user: me.user, auth: me.auth, loginPath: null });
  }

  async function clearLocalData() {
    await db.transaction("rw", [db.books, db.highlights, db.lists, db._pending, db._meta], async (tx) => {
      disableChangeTracking(tx.idbtrans);
      await Promise.all([db.books, db.highlights, db.lists, db._pending, db._meta].map((table) => table.clear()));
    });
  }

  async function readCursor(): Promise<number> {
    return ((await db._meta.get("cursor"))?.value as number | undefined) ?? 0;
  }

  async function readEpoch(): Promise<string | undefined> {
    return (await db._meta.get("epoch"))?.value as string | undefined;
  }

  /** Current local state of each pending record; a missing record is a deletion. */
  async function readPending(): Promise<{ pending: PendingChange[]; changes: Change[] }> {
    return db.transaction("r", [db._pending, db.books, db.highlights, db.lists], async () => {
      const queued = await db._pending.toArray();
      // Both arrays share one order, so upload batches line up with their queue entries.
      const pending: PendingChange[] = [];
      const changes: Change[] = [];
      for (const collection of COLLECTIONS) {
        const entries = queued.filter((entry) => entry.table === collection);
        const records = await db.table(collection).bulkGet(entries.map((entry) => entry.id));
        entries.forEach((entry, index) => {
          pending.push(entry);
          changes.push({ collection, id: entry.id, data: records[index] ?? null } as Change);
        });
      }
      return { pending, changes };
    });
  }

  async function applyResponse(response: SyncResponse, pushed: PendingChange[]) {
    const tables = [db.books, db.highlights, db.lists, db._pending, db._meta];
    await db.transaction("rw", tables, async (tx) => {
      disableChangeTracking(tx.idbtrans);

      // Acknowledge pushed records, unless they were edited again while the request was out.
      const current = await db._pending.bulkGet(pushed.map((entry) => entry.key));
      await db._pending.bulkDelete(pushed.filter((entry, index) => current[index]?.rev === entry.rev).map((entry) => entry.key));

      // Unpushed local edits win over server data until they're pushed.
      const stillPending = new Set(await db._pending.toCollection().primaryKeys());
      // The server never echoes a request's own writes, so a reset must keep them.
      const keep = new Set([...stillPending, ...pushed.map((entry) => entry.key)]);

      for (const collection of COLLECTIONS) {
        const table = db.table(collection);
        if (response.reset) {
          const ids = (await table.toCollection().primaryKeys()) as number[];
          await table.bulkDelete(ids.filter((id) => !keep.has(pendingKey(collection, id))));
        }
        const incoming = response.changes.filter(
          (change) => change.collection === collection && !stillPending.has(pendingKey(collection, change.id)),
        );
        const puts = incoming.flatMap((change) => (change.data ? [change.data] : []));
        const deletes = incoming.filter((change) => !change.data).map((change) => change.id);
        if (puts.length > 0) await table.bulkPut(puts);
        if (deletes.length > 0) await table.bulkDelete(deletes);
      }
      await db._meta.bulkPut([
        { key: "cursor", value: response.cursor },
        { key: "epoch", value: response.epoch },
      ]);
    });
  }

  async function syncOnce() {
    if (!verifiedUser) await verifyUser();
    const { pending, changes } = await readPending();
    let cursor = await readCursor();
    let epoch = await readEpoch();
    let offset = 0;
    let more = false;
    do {
      const batch = changes.slice(offset, offset + MAX_PUSH_CHANGES);
      const batchPending = pending.slice(offset, offset + MAX_PUSH_CHANGES);
      offset += batch.length;
      const response = await request<SyncResponse>("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cursor, epoch, changes: batch }),
      });
      await applyResponse(response, batchPending);
      cursor = response.cursor;
      epoch = response.epoch;
      more = response.more;
    } while (offset < changes.length || more);
  }

  async function refreshPendingCount() {
    setStatus({ pending: await db._pending.count() });
  }

  /** One sync attempt. Never throws; the outcome goes to the status. */
  async function attempt() {
    setStatus({ state: everVerified ? "syncing" : "connecting" });
    try {
      await syncOnce();
      failures = 0;
      setStatus({ state: "synced", lastSyncedAt: Date.now(), error: null });
      if (!events) connectEvents();
    } catch (error) {
      const syncError = error instanceof SyncError ? error : new SyncError("error", String(error));
      if (syncError.kind === "signed-out") {
        verifiedUser = false;
        setStatus({ state: "signed-out", loginPath: syncError.loginPath, error: null });
        options.onSignedOut?.(syncError.loginPath, !everVerified);
      } else {
        failures++;
        setStatus({ state: syncError.kind, error: syncError.message });
        schedule(Math.min(RETRY_MAX_MS, 1000 * 2 ** failures));
      }
    } finally {
      await refreshPendingCount().catch(() => {});
    }
  }

  async function run() {
    timer = undefined;
    if (!started) return;
    if (running) {
      rerun = true;
      return;
    }
    running = attempt();
    try {
      await running;
    } finally {
      running = null;
      if (rerun) {
        rerun = false;
        schedule(0);
      }
    }
  }

  function schedule(delayMs: number) {
    if (!started) return;
    clearTimeout(timer);
    timer = setTimeout(() => void run(), delayMs);
  }

  function connectEvents() {
    const EventSourceImpl = options.EventSource ?? (typeof EventSource === "undefined" ? undefined : EventSource);
    if (!EventSourceImpl) return;
    events = new EventSourceImpl(`${baseUrl}/api/events`, { withCredentials: true });
    events.addEventListener(SYNC_EVENT, (event) => {
      const version = Number((event as MessageEvent<string>).data);
      // Lower than the cursor too: the server's history was replaced.
      void readCursor().then((cursor) => {
        if (version !== cursor) schedule(0);
      });
    });
    events.addEventListener("error", () => {
      // The browser reconnects by itself unless the server refused the stream (e.g. signed out).
      if (events?.readyState === EventSourceImpl.CLOSED) {
        events.close();
        events = null;
      }
    });
  }

  function listen(target: EventTarget, type: string, handler: () => void) {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  }

  return {
    /** Starts syncing now and whenever something changes. */
    start() {
      if (started) return;
      started = true;
      setStatus({ state: "connecting" });
      if (typeof window !== "undefined") {
        listen(window, "online", () => schedule(0));
        listen(document, "visibilitychange", () => {
          if (document.visibilityState === "visible") schedule(0);
        });
      }
      interval = setInterval(() => schedule(0), FALLBACK_INTERVAL_MS);
      void refreshPendingCount();
      schedule(0);
    },

    stop() {
      started = false;
      clearTimeout(timer);
      clearInterval(interval);
      events?.close();
      events = null;
      cleanups.splice(0).forEach((cleanup) => cleanup());
    },

    /** Called by the change tracker after each local write. */
    notifyLocalChange() {
      schedule(pushDelayMs);
    },

    /** Syncs now and resolves when done (or failed; see the status). */
    async syncNow() {
      while (running) await running;
      clearTimeout(timer);
      rerun = false;
      await run();
    },

    /** Drops this device's copy, including changes not yet uploaded. */
    clearLocalData,
  };
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;
