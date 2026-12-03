import { create } from "zustand";
import type { AuthMode, MeResponse } from "@boox-highlights/shared";

export type SyncState =
  /** Not talking to a server: the browser-only build. */
  | "disabled"
  | "connecting"
  | "syncing"
  | "synced"
  /** Server unreachable. Changes stay on this device until it's back. */
  | "offline"
  | "signed-out"
  | "error";

export type SyncStatus = {
  state: SyncState;
  user: MeResponse["user"] | null;
  auth: AuthMode | null;
  /** Changes saved on this device and not yet on the server. */
  pending: number;
  lastSyncedAt: number | null;
  error: string | null;
  /** Where to sign in when signed out, if the server offers it. */
  loginPath: string | null;
};

export const useSyncStatus = create<SyncStatus>(() => ({
  state: "disabled",
  user: null,
  auth: null,
  pending: 0,
  lastSyncedAt: null,
  error: null,
  loginPath: null,
}));
