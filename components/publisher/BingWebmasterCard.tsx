"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, KeyRound, Link2, RefreshCw, Unlink } from "lucide-react";

type Props = {
  connected: boolean;
  lastSyncedAt: string | null;
};

export function BingWebmasterCard({ connected, lastSyncedAt }: Props) {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function connect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/integrations/bing/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Unable to connect Bing Webmaster Tools.");
      setApiKey("");
      setMessage("Bing Webmaster Tools API key saved. Run Sync now to import performance data.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect Bing Webmaster Tools.");
    } finally {
      setBusy(false);
    }
  }

  async function syncMetrics() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/integrations/bing/sync", { method: "POST" });
      const result = await response.json() as { message?: string; syncedWebsites?: number; checkedWebsites?: number; availableProperties?: number; matchedWebsites?: number };
      if (!response.ok) throw new Error(result.message ?? "Unable to sync Bing Webmaster Tools.");
      if ((result.checkedWebsites ?? 0) === 0) setMessage("Add a website to your publisher account before syncing.");
      else if ((result.availableProperties ?? 0) === 0) setMessage("No verified Bing Webmaster properties are available to this API key.");
      else if ((result.matchedWebsites ?? 0) === 0) setMessage("Found Bing properties, but none matched your listed websites.");
      else setMessage(`Updated Bing Webmaster data for ${result.syncedWebsites ?? 0} of ${result.checkedWebsites ?? 0} website(s).`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sync Bing Webmaster Tools.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/integrations/bing/disconnect", { method: "POST" });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Unable to disconnect Bing Webmaster Tools.");
      setMessage("Bing Webmaster Tools disconnected.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to disconnect Bing Webmaster Tools.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10 border-y border-[#dce4df] py-7" aria-labelledby="bing-webmaster-heading">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[#4f63a5]"><Link2 size={17} /><span className="text-xs font-semibold uppercase tracking-[0.08em]">Publisher integration</span></div>
          <h2 id="bing-webmaster-heading" className="mt-2 text-xl font-semibold tracking-tight">Microsoft Bing Webmaster Tools</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5f6f69]">
            {connected
              ? `Connected${lastSyncedAt ? ` · Last synced ${new Date(lastSyncedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}` : " · Not synced yet"}. Advertisers can see Bing traffic reports for your approved websites.`
              : "Add a Bing Webmaster API key to share verified Bing traffic, queries, and page performance with advertisers."}
          </p>
          {message && <p className="mt-2 text-sm text-[#28634d]" role="status">{message}</p>}
        </div>

        {connected ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" onClick={syncMetrics} disabled={busy} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#4f63a5] px-4 text-sm font-semibold text-white disabled:opacity-60"><RefreshCw size={15} className={busy ? "animate-spin" : ""} />Sync now</button>
            <button type="button" onClick={disconnect} disabled={busy} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#dce4df] bg-white px-3 text-sm font-semibold text-[#52645d] disabled:opacity-60"><Unlink size={15} />Disconnect</button>
          </div>
        ) : (
          <div className="w-full max-w-xl rounded-xl border border-[#dfe5ef] bg-[#f8f9fd] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[12px] font-bold text-[#203d33]"><KeyRound size={15} className="text-[#4f63a5]" />Create your Bing API key</div>
                <p className="mt-1 text-[11px] leading-5 text-[#718078]">You only need to copy this once. LinkLedger stores it encrypted and never shows it again.</p>
              </div>
              <a href="https://www.bing.com/webmasters" target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#d5dcf0] bg-white px-3 py-2 text-[10px] font-bold text-[#4f63a5] hover:border-[#aeb8d8]">
                Open Bing <ExternalLink size={11} />
              </a>
            </div>

            <ol className="mt-3 space-y-2 text-[10px] leading-5 text-[#52645d]">
              <li><b>1.</b> Open Bing Webmaster Tools and sign in with Microsoft.</li>
              <li><b>2.</b> Add or verify the same website URL listed in your LinkLedger profile.</li>
              <li><b>3.</b> Open <b>Settings → API Access</b>, generate an API key, and copy it.</li>
              <li><b>4.</b> Paste the key below, then click <b>Connect</b> and <b>Sync now</b>.</li>
            </ol>

            <div className="mt-3 flex flex-wrap gap-3">
              <a href="https://learn.microsoft.com/bingwebmaster/getting-started" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#4f63a5] hover:underline">Microsoft setup guide <ExternalLink size={10} /></a>
              <a href="https://www.bing.com/webmasters/help" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#4f63a5] hover:underline">Bing Webmaster help <ExternalLink size={10} /></a>
            </div>

            <label htmlFor="bing-api-key" className="mt-4 block text-xs font-semibold text-[#52645d]">Bing Webmaster API key</label>
            <div className="mt-1.5 flex gap-2">
              <input id="bing-api-key" type="password" autoComplete="off" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Paste your API key" className="min-w-0 flex-1 rounded-md border border-[#dce4df] bg-white px-3 py-2 text-sm outline-none focus:border-[#4f63a5]" />
              <button type="button" onClick={connect} disabled={busy || !apiKey.trim()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#4f63a5] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"><Link2 size={15} />Connect</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
