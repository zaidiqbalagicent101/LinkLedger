"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Clock3 } from "lucide-react";

export type SearchIntegrationStatus = {
  connected: boolean;
  lastSyncedAt: string | null;
  status?: string;
  domain?: string;
  clicks28d?: number;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

function Pill({ tone, children }: { tone: "green" | "amber"; children: React.ReactNode }) {
  const styles = tone === "green"
    ? "bg-[#e3f1ea] text-[#0a6149]"
    : "bg-[#fff1d9] text-[#94621b]";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}>
      {children}
    </span>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SearchIntegrationCard({
  name,
  status,
  description,
  setupNote,
  connectLabel,
  connectHref,
  connectClass,
  onSync,
}: {
  name: string;
  status?: SearchIntegrationStatus;
  description: string;
  setupNote: string;
  connectLabel: string;
  connectHref: string;
  connectClass: string;
  onSync?: () => void | Promise<void>;
}) {
  const connected = Boolean(status?.connected);
  const [syncing, setSyncing] = useState(false);
  const synced = status?.lastSyncedAt ? formatDate(status.lastSyncedAt) : "Not yet";
  const clicks = status?.clicks28d !== undefined ? formatNumber(status.clicks28d) : "—";

  const sync = async () => {
    if (!onSync) return;
    setSyncing(true);
    try {
      await onSync();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-[#12211c]">{name}</h3>
          {connected && status?.domain ? (
            <p className="mt-0.5 truncate font-mono text-xs text-[#52645d]">{status.domain}</p>
          ) : !connected ? (
            <p className="mt-0.5 text-xs text-[#718078]">{description}</p>
          ) : null}
        </div>
        {connected ? (
          <Pill tone="green"><CheckCircle2 size={12} /> Connected</Pill>
        ) : (
          <Pill tone="amber"><Clock3 size={12} /> Not connected</Pill>
        )}
      </div>

      {connected ? (
        <>
          <div className="mt-4 hidden items-end justify-between gap-4 rounded-xl bg-[#f3f7f4] p-4 sm:flex">
            <div>
              <p className="text-xs text-[#52645d]">28-day clicks</p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#12211c]">{clicks}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#52645d]">Last synced</p>
              <p className="mt-0.5 text-sm font-bold text-[#12211c]">{synced}</p>
            </div>
          </div>
          <p className="mt-2 text-xs text-[#718078] sm:hidden">{clicks} clicks · Last synced {synced}</p>
          <div className="mt-4 hidden justify-end sm:flex">
            <button
              type="button"
              onClick={sync}
              disabled={!onSync || syncing}
              title={onSync ? undefined : "Sync isn't connected to an action yet"}
              className={`inline-flex min-h-10 items-center rounded-xl border border-[#e0e7e3] bg-white px-4 text-sm font-bold text-[#203d33] hover:bg-[#f3f8f5] disabled:opacity-50 ${focusRing}`}
            >
              {syncing ? "Syncing…" : "Sync now"}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-[#718078] sm:block">{setupNote}</p>
          <Link href={connectHref} className={`inline-flex min-h-10 w-full items-center justify-center rounded-xl px-4 text-sm font-bold !text-white sm:w-auto ${connectClass} ${focusRing}`}>
            {connectLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
