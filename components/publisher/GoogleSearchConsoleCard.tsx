"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, RefreshCw, Unlink } from "lucide-react";

type Props = {
  connected: boolean;
  lastSyncedAt: string | null;
  status?: string;
};

const STATUS_MESSAGES: Record<string, string> = {
  connected: "Google Search Console connected and synced.",
  "consent-saved": "Website sharing choices saved. Advertisers will only see metrics for approved websites.",
  "no-properties": "Connected, but this Google account has no Search Console properties. Reconnect with the Google account that owns or can access your verified sites.",
  "no-matches": "Connected, but none of your Search Console properties match your listed websites. Check the site URLs and Google account access.",
  "sync-failed": "Connected, but the first sync failed. Try syncing again.",
  "permission-required": "Google sign-in succeeded, but Search Console access was not granted. Connect it to fetch your reports.",
  cancelled: "Google connection was cancelled.",
  failed: "Could not connect Google Search Console. Please try again.",
  "invalid-state": "The connection expired. Start the Google connection again.",
};

export function GoogleSearchConsoleCard({ connected, lastSyncedAt, status }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(status ? STATUS_MESSAGES[status] ?? "" : "");

  async function syncMetrics() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/integrations/google/sync", { method: "POST" });
      const result = await response.json() as {
        message?: string;
        syncedWebsites?: number;
        checkedWebsites?: number;
        availableProperties?: number;
        matchedWebsites?: number;
      };
      if (!response.ok) throw new Error(result.message ?? "Unable to sync right now.");
      const checked = result.checkedWebsites ?? 0;
      const matched = result.matchedWebsites ?? 0;
      const synced = result.syncedWebsites ?? 0;
      const properties = result.availableProperties ?? 0;
      if (checked === 0) {
        setMessage("Add a website to your publisher account before syncing.");
      } else if (properties === 0) {
        setMessage("No Search Console properties are available to this Google account. Verify your sites in Search Console and try again.");
      } else if (matched === 0) {
        setMessage(`Found ${properties} Search Console propert${properties === 1 ? "y" : "ies"}, but none matched your ${checked} listed website(s). Check that the connected Google account has access to those sites.`);
      } else if (matched < checked) {
        setMessage(`Updated ${synced} of ${checked} website(s). ${checked - matched} listed website(s) had no matching Search Console property.`);
      } else {
        setMessage(`Updated Search Console data for ${synced} website(s).`);
      }
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sync right now.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/integrations/google/disconnect", { method: "POST" });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Unable to disconnect right now.");
      setMessage("Google Search Console disconnected.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to disconnect right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10 border-y border-[#dce4df] py-7" aria-labelledby="search-console-heading">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[#0e7a5a]">
            <Link2 size={17} aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.08em]">Publisher integration</span>
          </div>
          <h2 id="search-console-heading" className="mt-2 text-xl font-semibold tracking-tight">
            Google Search Console
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5f6f69]">
            {connected
              ? `Connected${lastSyncedAt ? ` · Last synced ${new Date(lastSyncedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}` : " · Not synced yet"}. Advertisers see aggregate performance for your approved websites.`
              : "Connect your account to verify listed websites and share their recent search performance with advertisers."}
          </p>
          {message && <p className="mt-2 text-sm text-[#28634d]" role="status">{message}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {connected ? (
            <>
              <button
                type="button"
                onClick={syncMetrics}
                disabled={busy}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#0e7a5a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0b6a4e] disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
                Sync now
              </button>
              <button
                type="button"
                onClick={disconnect}
                disabled={busy}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#dce4df] bg-white px-3 text-sm font-semibold text-[#52645d] transition-colors hover:border-[#b8c8c0] hover:text-[#12211c] disabled:cursor-wait disabled:opacity-60"
              >
                <Unlink size={15} />
                Disconnect
              </button>
            </>
          ) : (
            <a
              href="/api/integrations/google/connect"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#0e7a5a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0b6a4e]"
            >
              <Link2 size={15} />
              Connect Google Search Console
            </a>
          )}
        </div>
      </div>
    </section>
  );
}