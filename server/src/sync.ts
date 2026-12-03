import type { Database } from "bun:sqlite";
import type { Change, Collection, SyncRequest, SyncResponse } from "@boox-highlights/shared";

/** Most changes returned by one sync response; clients page with `more`. */
export const PULL_PAGE_SIZE = 2000;

export type UserProfile = { id: string; name: string | null; email: string | null };

type RecordRow = { collection: Collection; id: number; data: string | null; version: number };

export function upsertUser(db: Database, user: UserProfile) {
  db.query(
    `INSERT INTO users (id, name, email) VALUES (:id, :name, :email)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, email = excluded.email`,
  ).run(user);
}

export function currentVersion(db: Database, userId: string): number {
  const row = db.query("SELECT version FROM users WHERE id = ?").get(userId) as { version: number } | null;
  return row?.version ?? 0;
}

/**
 * Applies the pushed changes (each gets the next version) and returns the
 * changes the client hasn't seen, all in one transaction.
 */
export function sync(db: Database, userId: string, request: SyncRequest, epoch = ""): SyncResponse {
  return db.transaction((): SyncResponse => {
    const head = currentVersion(db, userId);
    // A restored database can reuse versions the client already saw, so a
    // cursor from another epoch can't be trusted even when it's behind head.
    const reset = request.cursor > head || (request.cursor > 0 && (request.epoch ?? "") !== epoch);
    const cursor = reset ? 0 : request.cursor;

    // Versions written by this request, so they aren't echoed back.
    const firstWritten = head + 1;
    const lastWritten = head + request.changes.length;
    if (request.changes.length > 0) {
      const write = db.query(
        `INSERT INTO records (user_id, collection, id, data, version)
         VALUES (:userId, :collection, :id, :data, :version)
         ON CONFLICT (user_id, collection, id) DO UPDATE SET
           data = excluded.data,
           version = excluded.version,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      );
      request.changes.forEach((change, index) => {
        write.run({
          userId,
          collection: change.collection,
          id: change.id,
          data: change.data === null ? null : JSON.stringify(change.data),
          version: firstWritten + index,
        });
      });
      db.query("UPDATE users SET version = ? WHERE id = ?").run(lastWritten, userId);
    }

    const rows = db
      .query(
        `SELECT collection, id, data, version FROM records
         WHERE user_id = :userId AND version > :cursor AND version NOT BETWEEN :firstWritten AND :lastWritten
         ORDER BY version
         LIMIT :limit`,
      )
      .all({ userId, cursor, firstWritten, lastWritten, limit: PULL_PAGE_SIZE + 1 }) as RecordRow[];

    const more = rows.length > PULL_PAGE_SIZE;
    const page = more ? rows.slice(0, PULL_PAGE_SIZE) : rows;
    const newHead = Math.max(head, lastWritten);
    return {
      // When paging, resume after the last row sent; otherwise the client has everything.
      cursor: more ? page[page.length - 1].version : newHead,
      changes: page.map(
        (row) =>
          ({
            collection: row.collection,
            id: row.id,
            data: row.data === null ? null : JSON.parse(row.data),
          }) as Change,
      ),
      more,
      reset,
      epoch,
    };
  })();
}
