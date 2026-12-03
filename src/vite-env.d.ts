/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "server" builds the self-hosted app that syncs with its server. Unset: browser-only. */
  readonly VITE_BACKEND?: "local" | "server";
}
