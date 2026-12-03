type Listener = (version: number) => void;

/** Tells each user's open event streams when their data changes. */
export class SyncEvents {
  private listeners = new Map<string, Set<Listener>>();

  subscribe(userId: string, listener: Listener): () => void {
    let set = this.listeners.get(userId);
    if (!set) this.listeners.set(userId, (set = new Set()));
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.listeners.delete(userId);
    };
  }

  publish(userId: string, version: number) {
    this.listeners.get(userId)?.forEach((listener) => listener(version));
  }
}
