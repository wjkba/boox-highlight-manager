import type { DBCore, DBCoreMutateRequest, DBCoreTable, DBCoreTransaction, Middleware } from "dexie";
import { COLLECTIONS, type Collection } from "@boox-highlights/shared";
import { newRecordId, newRevision } from "./ids";

export const PENDING_TABLE = "_pending";

/** A record written locally and not yet acknowledged by the server. */
export type PendingChange = { key: string; table: Collection; id: number; rev: string };

export const pendingKey = (table: Collection, id: number) => `${table}:${id}`;

const isSynced = (name: string): name is Collection => (COLLECTIONS as readonly string[]).includes(name);

type TrackableTransaction = DBCoreTransaction & { disableChangeTracking?: boolean };

/**
 * Marks a transaction as applying server data, so its writes aren't queued for
 * upload. Pass Dexie's `tx.idbtrans`.
 */
export function disableChangeTracking(idbtrans: unknown) {
  (idbtrans as TrackableTransaction).disableChangeTracking = true;
}

/**
 * Dexie middleware that queues every write to a synced table in `_pending`,
 * inside the same transaction, and gives new records a device-generated id.
 * The store code above it stays unaware of sync.
 */
export function changeTrackingMiddleware(onChange: () => void): Middleware<DBCore> {
  return {
    stack: "dbcore",
    name: "changeTracking",
    create: (down) => ({
      ...down,
      // Widen write transactions on synced tables so they can also write the queue.
      transaction: (stores, mode, options) =>
        down.transaction(
          mode === "readwrite" && stores.some(isSynced) && !stores.includes(PENDING_TABLE)
            ? [...stores, PENDING_TABLE]
            : stores,
          mode,
          options,
        ),
      table: (name) => {
        const table = down.table(name);
        if (!isSynced(name)) return table;
        return {
          ...table,
          mutate: (request) => trackMutation(down, table, name, request, onChange),
        };
      },
    }),
  };
}

async function trackMutation(
  down: DBCore,
  table: DBCoreTable,
  name: Collection,
  request: DBCoreMutateRequest,
  onChange: () => void,
) {
  if ((request.trans as TrackableTransaction).disableChangeTracking) return table.mutate(request);

  let ids: number[];
  switch (request.type) {
    case "add": {
      const values = request.values.map((value) => (value.id == null ? { ...value, id: newRecordId() } : value));
      request = { ...request, values };
      ids = values.map((value) => value.id);
      break;
    }
    case "put":
      ids = request.keys ?? request.values.map((value) => value.id);
      break;
    case "delete":
      ids = request.keys;
      break;
    case "deleteRange": {
      const { result } = await table.query({
        trans: request.trans,
        values: false,
        query: { index: table.schema.primaryKey, range: request.range },
      });
      ids = result;
      break;
    }
  }

  const response = await table.mutate(request);
  const changed = ids.filter((_, index) => !response.failures[index]);
  if (changed.length > 0) {
    const rev = newRevision();
    await down.table(PENDING_TABLE).mutate({
      type: "put",
      trans: request.trans,
      values: changed.map((id): PendingChange => ({ key: pendingKey(name, id), table: name, id, rev })),
    });
    onChange();
  }
  return response;
}
