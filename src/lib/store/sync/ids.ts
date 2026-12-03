const TWO_POW_32 = 2 ** 32;

/**
 * Random record id in [2^32, 2^53), safe as a JavaScript number and an
 * IndexedDB key. Devices create records offline, so ids can't come from a
 * counter. 53 random-ish bits make a collision between two of one user's
 * records vanishingly unlikely, and the range never overlaps the small
 * auto-incremented ids found in backups from the browser-only app.
 *
 * Uses getRandomValues rather than randomUUID, which is missing on plain-http
 * LAN addresses.
 */
export function newRecordId(): number {
  const [high, low] = crypto.getRandomValues(new Uint32Array(2));
  return ((high & 0x1fffff) || 1) * TWO_POW_32 + low;
}

/** Opaque token that changes on every write to a record. */
export function newRevision(): string {
  const [a, b] = crypto.getRandomValues(new Uint32Array(2));
  return `${a.toString(36)}.${b.toString(36)}`;
}
