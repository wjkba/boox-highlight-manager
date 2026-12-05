import { useState } from "react";
import Button from "@/components/ui/button";
import { metaTextClasses, sectionTitleClasses } from "@/components/ui/styles";
import { redirectToLogin, sync, useSyncStatus, type SyncStatus } from "@/lib/store";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function describeSyncStatus({ state, pending }: Pick<SyncStatus, "state" | "pending">): string | null {
  const waiting = pending > 0 ? ` · ${plural(pending, "change")} on this device` : "";
  switch (state) {
    case "disabled":
      return null;
    case "connecting":
      return "Connecting to server…";
    case "syncing":
      return "Syncing…";
    case "synced":
      return pending > 0 ? `${plural(pending, "change")} waiting to sync` : "Synced";
    case "offline":
      return `Offline${waiting}`;
    case "signed-out":
      return `Signed out${waiting}`;
    case "error":
      return `Sync failed, retrying${waiting}`;
  }
}

/** One line of sync state, for the sidebar and the More screen. Renders nothing in the browser-only build. */
export function SyncStatusText({ className = "" }: { className?: string }) {
  const status = useSyncStatus();
  const text = describeSyncStatus(status);
  if (!text) return null;
  return (
    <p role="status" className={`${metaTextClasses} ${className}`}>
      {text}
    </p>
  );
}

/** Shown above every screen when the server no longer accepts this device's session. */
export function SignedOutBanner() {
  const { state, loginPath } = useSyncStatus();
  if (state !== "signed-out") return null;
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded border border-neutral-900 p-4 dark:border-neutral-100">
      <p className="min-w-0 flex-1">
        {loginPath
          ? "You're signed out. Changes stay on this device until you sign in again."
          : "The server didn't recognize you. Sign in through your proxy, then reload."}
      </p>
      {loginPath && (
        <Button variant="primary" onClick={() => redirectToLogin(loginPath)}>
          Sign in
        </Button>
      )}
    </div>
  );
}

/** Settings section: who is signed in, sync state, and sign-out. */
export function AccountSettings() {
  const status = useSyncStatus();
  const [busy, setBusy] = useState(false);
  if (!sync || status.state === "disabled") return null;
  const engine = sync;

  async function syncNow() {
    setBusy(true);
    try {
      await engine.syncNow();
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await engine.syncNow();
      const { pending } = useSyncStatus.getState();
      if (
        pending > 0 &&
        !window.confirm(`${plural(pending, "change")} haven't reached the server and will be lost. Sign out anyway?`)
      ) {
        return;
      }
      engine.stop();
      // Don't leave a copy of the library on a shared device.
      await engine.clearLocalData();
      // Logout is a POST so other sites can't sign people out with a link.
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/auth/logout";
      document.body.append(form);
      form.submit();
    } finally {
      setBusy(false);
    }
  }

  const who = status.user ? (status.user.name ?? status.user.email ?? status.user.id) : null;

  return (
    <section aria-labelledby="account-heading" className="flex flex-col gap-2">
      <h2 id="account-heading" className={sectionTitleClasses}>
        Server
      </h2>
      {who && status.auth !== "none" && (
        <p>
          Signed in as <span className="font-medium">{who}</span>
          {status.user?.email && status.user.email !== who && <span className={metaTextClasses}> ({status.user.email})</span>}
        </p>
      )}
      <SyncStatusText />
      {status.lastSyncedAt && (
        <p className={metaTextClasses}>Last synced {new Date(status.lastSyncedAt).toLocaleString()}</p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button onClick={syncNow} disabled={busy}>
          Sync now
        </Button>
        {status.auth === "oidc" && (
          <Button onClick={signOut} disabled={busy}>
            Sign out
          </Button>
        )}
      </div>
    </section>
  );
}
