import { describe, expect, test } from "bun:test";
import type { Change, SyncResponse } from "@boox-highlights/shared";
import { createApp } from "../src/app";
import { createHeaderAuth, createNoAuth } from "../src/auth/simple";
import { openDatabase } from "../src/db";
import { PULL_PAGE_SIZE, sync, upsertUser } from "../src/sync";

const book = (id: number, bookTitle = `Book ${id}`): Change => ({
  collection: "books",
  id,
  data: { id, bookTitle, bookAuthor: "Author" },
});

function setup() {
  const db = openDatabase(":memory:");
  upsertUser(db, { id: "u1", name: null, email: null });
  upsertUser(db, { id: "u2", name: null, email: null });
  return db;
}

describe("sync", () => {
  test("pushes, then another device pulls them", () => {
    const db = setup();
    const pushed = sync(db, "u1", { cursor: 0, changes: [book(1), book(2)] });
    expect(pushed).toEqual({ cursor: 2, changes: [], more: false, reset: false, epoch: "" });

    const pulled = sync(db, "u1", { cursor: 0, changes: [] });
    expect(pulled.cursor).toBe(2);
    expect(pulled.changes.map((change) => change.id)).toEqual([1, 2]);
  });

  test("returns other writes but not the request's own", () => {
    const db = setup();
    sync(db, "u1", { cursor: 0, changes: [book(1)] });
    const response = sync(db, "u1", { cursor: 0, changes: [book(2)] });
    expect(response.changes.map((change) => change.id)).toEqual([1]);
    expect(response.cursor).toBe(2);
  });

  test("last write wins and deletions are kept as tombstones", () => {
    const db = setup();
    sync(db, "u1", { cursor: 0, changes: [book(1, "Old")] });
    sync(db, "u1", { cursor: 1, changes: [book(1, "New")] });
    expect(sync(db, "u1", { cursor: 0, changes: [] }).changes).toEqual([book(1, "New")]);

    sync(db, "u1", { cursor: 2, changes: [{ collection: "books", id: 1, data: null }] });
    expect(sync(db, "u1", { cursor: 2, changes: [] }).changes).toEqual([{ collection: "books", id: 1, data: null }]);
  });

  test("keeps users apart", () => {
    const db = setup();
    sync(db, "u1", { cursor: 0, changes: [book(1)] });
    expect(sync(db, "u2", { cursor: 0, changes: [] })).toEqual({ cursor: 0, changes: [], more: false, reset: false, epoch: "" });
  });

  test("pages large pulls", () => {
    const db = setup();
    const total = PULL_PAGE_SIZE + 5;
    for (let start = 0; start < total; start += 1000) {
      const changes = Array.from({ length: Math.min(1000, total - start) }, (_, index) => book(start + index + 1));
      sync(db, "u1", { cursor: 0, changes });
    }
    const first = sync(db, "u1", { cursor: 0, changes: [] });
    expect(first.more).toBe(true);
    expect(first.changes.length).toBe(PULL_PAGE_SIZE);
    const second = sync(db, "u1", { cursor: first.cursor, changes: [] });
    expect(second.more).toBe(false);
    expect(second.changes.length).toBe(5);
    expect(second.cursor).toBe(total);
  });

  test("tells a client that is ahead of the server to reset", () => {
    const db = setup();
    sync(db, "u1", { cursor: 0, changes: [book(1)] });
    const response = sync(db, "u1", { cursor: 50, changes: [] });
    expect(response.reset).toBe(true);
    expect(response.changes.map((change) => change.id)).toEqual([1]);
  });

  test("resets a client from another epoch even when its cursor is behind", () => {
    const db = setup();
    const first = sync(db, "u1", { cursor: 0, changes: [book(1), book(2)] }, "e1");
    expect(sync(db, "u1", { cursor: 1, epoch: first.epoch, changes: [] }, "e1").reset).toBe(false);
    const after = sync(db, "u1", { cursor: 1, epoch: first.epoch, changes: [] }, "e2");
    expect(after.reset).toBe(true);
    expect(after.epoch).toBe("e2");
    expect(after.changes.map((change) => change.id)).toEqual([1, 2]);
    // A brand-new client has nothing to reset.
    expect(sync(db, "u1", { cursor: 0, changes: [] }, "e2").reset).toBe(false);
  });
});

describe("http api", () => {
  const app = (auth = createNoAuth()) =>
    createApp({ db: openDatabase(":memory:"), auth, config: { webDir: null, auth: { mode: "none" } }, heartbeatMs: 20 });

  const post = (body: unknown, headers: Record<string, string> = {}) =>
    new Request("http://localhost/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  test("syncs over HTTP", async () => {
    const server = app();
    const pushed = await server.request(post({ cursor: 0, changes: [book(7)] }));
    expect(pushed.status).toBe(200);
    const pulled = (await (await server.request(post({ cursor: 0, changes: [] }))).json()) as SyncResponse;
    expect(pulled.changes).toEqual([book(7)]);
  });

  test("rejects malformed changes", async () => {
    const response = await app().request(
      post({ cursor: 0, changes: [{ collection: "books", id: 1, data: { id: 2, bookTitle: "x", bookAuthor: "y" } }] }),
    );
    expect(response.status).toBe(400);
    const unknownCollection = await app().request(post({ cursor: 0, changes: [{ collection: "users", id: 1, data: null }] }));
    expect(unknownCollection.status).toBe(400);
  });

  test("keeps unknown record fields", async () => {
    const server = app();
    const highlight: Change = {
      collection: "highlights",
      id: 3,
      data: { id: 3, bookId: 1, quote: "q", starred: false, date: "d", dateAdded: "d", lastReviewed: null, lists: [] },
    };
    await server.request(post({ cursor: 0, changes: [highlight] }));
    const pulled = (await (await server.request(post({ cursor: 0, changes: [] }))).json()) as SyncResponse;
    expect(pulled.changes).toEqual([highlight]);
  });

  test("header auth requires the header and scopes data per user", async () => {
    const server = app(createHeaderAuth({ userHeader: "Remote-User", emailHeader: null, nameHeader: null, allowedUsers: ["alice"] }));
    expect((await server.request(post({ cursor: 0, changes: [] }))).status).toBe(401);
    expect((await server.request(post({ cursor: 0, changes: [] }, { "Remote-User": "mallory" }))).status).toBe(401);
    expect((await server.request(post({ cursor: 0, changes: [book(1)] }, { "Remote-User": "Alice" }))).status).toBe(200);

    const me = await server.request("/api/me", { headers: { "Remote-User": "alice" } });
    expect(((await me.json()) as { user: { id: string } }).user.id).toBe("header:alice");
  });

  test("blocks cross-site form posts", async () => {
    const response = await app().request(
      new Request("http://localhost/api/sync", {
        method: "POST",
        headers: { "Content-Type": "text/plain", Origin: "https://evil.example" },
        body: JSON.stringify({ cursor: 0, changes: [book(1)] }),
      }),
    );
    expect(response.status).toBe(403);
  });

  test("event stream announces new versions", async () => {
    const server = app();
    const response = await server.request("/api/events");
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    const readUntil = async (needle: string) => {
      while (!text.includes(needle)) text += decoder.decode((await reader.read()).value);
    };
    await readUntil("data: 0");
    await server.request(post({ cursor: 0, changes: [book(1)] }));
    await readUntil("data: 1");
    await reader.cancel();
  });

  test("unknown api routes are 404 json", async () => {
    const response = await app().request("/api/nope");
    expect(response.status).toBe(404);
  });
});
