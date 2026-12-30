"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Banknote,
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  MessageSquare,
} from "lucide-react";
import {
  PublisherProfileForm,
  type PublisherProfileValues,
} from "@/components/publisher/PublisherProfileForm";
import { OrderInfoModal } from "@/components/orders/OrderInfoModal";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

export type SetupItem = {
  id: string;
  title: string;
  summary: string;
  description: string;
  href: string;
  cta: string;
  done: boolean;
  auto: boolean;
};

export type SearchIntegration = {
  connected: boolean;
  lastSyncedAt: string | null;
  status?: string;
  domain?: string;
  clicks28d?: number;
};

export type GoogleSearchConsoleStatus = SearchIntegration;
export type BingWebmasterStatus = SearchIntegration;

export type PublisherOrdersReport = {
  totalOrders: number;
  monthlyData: {
    month: string;
    orderCount: number;
    earnings: { currency: string; amountMinor: number }[];
  }[];
};

export type PublisherSetup = {
  hasWebsites: boolean;
  profileComplete: boolean;
  hasServices?: boolean;
};

export type PublisherCounts = {
  websites?: number;
  ordersAwaitingReview?: number;
};

export type PublisherDashboardMessage = {
  id: string;
  title: string;
  websiteName: string;
  senderName: string;
  body: string;
  createdAt: string;
};

export type PublisherDashboardRequest = {
  id: string;
  websiteName: string;
  proposedBudget: number;
  proposedCurrency: string;
};

export type PublisherDashboardSummary = {
  currency: string;
  availableToWithdraw: number;
  earnedNotReleased: number;
  activeOrders: number;
  dueThisWeek: number;
  averageDeliveryDays: number | null;
  listedDeliveryDays: number | null;
};

export type IntegrationActions = {
  connectGoogleHref?: string;
  connectBingHref?: string;
  onSyncGoogle?: () => void | Promise<void>;
  onSyncBing?: () => void | Promise<void>;
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parseMonth(value: string): { y: number; m: number } | null {
  const iso = /^\d{4}-\d{2}/.exec(value);
  if (iso) {
    const parts = value.split("-");
    return { y: Number(parts[0]), m: Number(parts[1]) - 1 };
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : { y: d.getFullYear(), m: d.getMonth() };
}

function formatMoney(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(0)} ${currency}`;
  }
}

function formatCurrencyAmount(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function buildMonthly(report?: PublisherOrdersReport) {
  const parsed = (report?.monthlyData ?? []).map((m) => ({ ...m, p: parseMonth(m.month) }));
  const sortable = parsed.length > 0 && parsed.every((m) => m.p);
  const ordered = sortable ? [...parsed].sort((a, b) => a.p!.y * 12 + a.p!.m - (b.p!.y * 12 + b.p!.m)) : parsed;

  const totals = new Map<string, number>();
  ordered.forEach((m) => m.earnings.forEach((e) => totals.set(e.currency, (totals.get(e.currency) ?? 0) + e.amountMinor)));
  const currency = [...totals.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "USD";

  const rows = ordered.map((m) => ({
    month: m.month,
    label: m.p ? MONTHS_SHORT[m.p.m] : m.month.slice(0, 3),
    orders: m.orderCount,
    earnings: m.earnings.filter((e) => e.currency === currency).reduce((t, e) => t + e.amountMinor, 0),
  }));

  const first = ordered[0]?.p;
  const last = ordered[ordered.length - 1]?.p;
  const range =
    first && last
      ? first.y === last.y
        ? `${MONTHS_LONG[first.m]} – ${MONTHS_LONG[last.m]} ${last.y}`
        : `${MONTHS_LONG[first.m]} ${first.y} – ${MONTHS_LONG[last.m]} ${last.y}`
      : rows.length
        ? `Last ${rows.length} months`
        : "";

  return { rows, currency, range, total: totals.get(currency) ?? 0, multiCurrency: totals.size > 1 };
}

function Pill({ tone, children }: { tone: "green" | "amber" | "neutral"; children: React.ReactNode }) {
  const styles = {
    green: "bg-[#e3f1ea] text-[#0a6149]",
    amber: "bg-[#fff1d9] text-[#94621b]",
    neutral: "bg-[#eef3f0] text-[#52645d]",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}>
      {children}
    </span>
  );
}

function SetupBanner({ items, email, onOpenProfileSetup }: { items: SetupItem[]; email: string; onOpenProfileSetup: () => void }) {
  const [manual, setManual] = useState<Record<string, boolean>>({});

  const resolved = items.map((i) => ({ ...i, done: i.auto ? i.done : i.done || Boolean(manual[i.id]) }));
  const total = resolved.length;
  const done = resolved.filter((i) => i.done).length;
  const next = resolved.find((i) => !i.done);
  if (!next) return null;

  const percent = Math.round((done / total) * 100);


  return (


  <section aria-label="Account setup" className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6">
    <h2 className="text-base font-bold text-[#12211c]">Get listed</h2>
    <p className="mt-1 text-sm font-semibold text-[#203d33]">{done} of {total} done</p>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e6eeea]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
    <div className="h-full rounded-full bg-[#0e7a5a] transition-[width] duration-500" style={{ width: `${percent}%` }} />
    </div>

    <ul className="mt-4 divide-y divide-[#edf0ee] border-t border-[#edf0ee]">
    {resolved.map((item, index) => (
      <li key={item.id} className="flex min-h-[72px] items-center gap-3 py-3">
            <button
              type="button"
              disabled={item.auto}
              onClick={() => setManual((m) => ({ ...m, [item.id]: !m[item.id] }))}
              aria-label={item.done ? `${item.title}: done` : `Mark "${item.title}" as done`}
              aria-pressed={item.done}
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold transition-colors ${focusRing} ${
                item.done
                  ? "border-[#0e7a5a] bg-[#0e7a5a] text-white"
                  : "border-[#c5d9ce] bg-white text-[#52645d] hover:border-[#0e7a5a]"
              } ${item.auto ? "cursor-default" : ""}`}
            >
              {item.done ? <Check size={15} /> : index + 1}
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#203d33]">
                {item.title}
              </p>
              {(item.id === "verify-email" || !item.done) && (
                <p className="text-xs leading-5 text-[#52645d]">{item.id === "verify-email" ? email : item.description}</p>
              )}
            </div>
            {!item.done && (item.id === "publisher-profile" ? (
              <button
                type="button"
                onClick={onOpenProfileSetup}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border px-3.5 text-xs font-bold transition-colors ${focusRing} ${
                  next.id === item.id
                    ? "border-[#0e7a5a] bg-[#0e7a5a] !text-white hover:bg-[#0a6149]"
                    : "border-[#d5e0da] bg-white text-[#203d33] hover:bg-[#f3f8f5]"
                }`}
              >
                {item.cta}
              </button>
            ) : (
              <Link
                href={item.href}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border px-3.5 text-xs font-bold transition-colors ${focusRing} ${
                  next.id === item.id
                    ? "border-[#0e7a5a] bg-[#0e7a5a] !text-white hover:bg-[#0a6149]"
                    : "border-[#d5e0da] bg-white text-[#203d33] hover:bg-[#f3f8f5]"
                }`}
              >
                {item.cta}
              </Link>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function MonthlyPerformance({ data }: { data: ReturnType<typeof buildMonthly> }) {
  const [metric, setMetric] = useState<"earnings" | "orders">("earnings");
  const values = data.rows.map((r) => (metric === "earnings" ? r.earnings : r.orders));
  const max = Math.max(0, ...values);
  const peakIndex = max > 0 ? values.indexOf(max) : -1;
  const fmt = (v: number) => (metric === "earnings" ? formatMoney(v, data.currency) : String(v));
  const summary = data.rows.map((r, i) => `${r.label} ${fmt(values[i])}`).join(", ");

  return (
    <section className="rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-6" aria-labelledby="performance-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="performance-heading" className="text-lg font-bold text-[#12211c]">
            <span className="hidden sm:inline">Monthly performance</span>
            <span className="sm:hidden">Monthly {metric}</span>
          </h2>
          {data.range && (
            <p className="mt-0.5 text-xs text-[#82918b]">
              {data.range}
              {data.multiCurrency && metric === "earnings" ? ` · ${data.currency} only` : ""}
            </p>
          )}
        </div>
        <div className="hidden rounded-xl bg-[#eef3f0] p-1 sm:inline-flex" role="group" aria-label="Chart metric">
          {(["earnings", "orders"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              aria-pressed={metric === m}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${focusRing} ${
                metric === m ? "bg-white text-[#12211c] shadow-sm" : "text-[#52645d] hover:text-[#12211c]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        {peakIndex >= 0 && <p className="text-xs font-semibold text-[#203d33] sm:hidden">Peak: {fmt(max)}</p>}
      </div>

      {data.rows.length === 0 ? (
        <div className="mt-6 grid h-[220px] place-items-center rounded-xl bg-[#f7f9f8] text-center">
          <div>
            <Banknote size={24} className="mx-auto text-[#0e7a5a]" />
            <p className="mt-2 text-sm font-semibold text-[#203d33]">No orders yet</p>
            <p className="mt-1 text-xs text-[#718078]">Your monthly earnings will appear here.</p>
          </div>
        </div>
      ) : (
        <div className="mt-5" role="img" aria-label={`Bar chart of monthly ${metric}: ${summary}`}>
          <div className="relative h-[200px] border-b border-[#e3eae6] sm:h-[260px]">
            <div className="absolute inset-0 flex gap-2 sm:gap-6">
              {data.rows.map((r, i) => {
                const v = values[i];
                const pct = max > 0 ? (v / max) * 82 : 0;
                const peak = i === peakIndex;
                return (
                  <div key={r.month} className="relative flex-1">
                    <div
                      className={`absolute inset-x-1 bottom-0 rounded-t-lg transition-[height] duration-500 sm:inset-x-3 ${peak ? "bg-[#0e7a5a]" : "bg-[#dbe6df]"}`}
                      style={{ height: `${Math.max(pct, v > 0 ? 3 : 1)}%` }}
                    />
                    <span
                      className={`absolute inset-x-0 hidden text-center text-[11px] font-semibold tabular-nums sm:block ${peak ? "text-[#12211c]" : "text-[#52645d]"}`}
                      style={{ bottom: `calc(${Math.max(pct, 1)}% + 6px)` }}
                    >
                      {fmt(v)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2.5 flex gap-2 sm:gap-6">
            {data.rows.map((r) => (
              <span key={r.month} className="flex-1 text-center text-xs font-semibold text-[#52645d]">{r.label}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function IntegrationCard({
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
  status?: SearchIntegration;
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

export function PublisherDashboardView({
  email,
  googleSearchConsole,
  bingWebmaster,
  publisherOrdersReport,
  publisherMessages = [],
  publisherRequests = [],
  publisherSummary,
  publisherSetup,
  integrationActions,
  onOpenProfileSetup,
}: {
  email: string;
  googleSearchConsole?: GoogleSearchConsoleStatus;
  bingWebmaster?: BingWebmasterStatus;
  publisherOrdersReport?: PublisherOrdersReport;
  publisherMessages?: PublisherDashboardMessage[];
  publisherRequests?: PublisherDashboardRequest[];
  publisherSummary?: PublisherDashboardSummary;
  profile?: PublisherProfileValues;
  publisherSetup?: PublisherSetup;
  counts?: PublisherCounts;
  integrationActions?: IntegrationActions;
  onOpenProfileSetup: () => void;
}) {
  const monthly = buildMonthly(publisherOrdersReport);

  const items: SetupItem[] = [
    { id: "verify-email", title: "Verify your email", summary: "Verify your email for account updates and payment receipts.", description: "Your email is verified.", href: "#profile", cta: "Verified", done: true, auto: true },
    { id: "publisher-profile", title: "Complete your publisher profile", summary: "Complete your publisher profile.", description: "Name, country and a short introduction. Takes about 2 minutes.", href: "#profile", cta: "Complete profile", done: publisherSetup?.profileComplete ?? false, auto: true },
    { id: "first-website", title: "Add your first website", summary: "Add your first website so advertisers can find it.", description: "Our team reviews every website before it is listed.", href: "/publisher/websites/add", cta: "Add website", done: publisherSetup?.hasWebsites ?? false, auto: true },
    { id: "add-service", title: "Add a service and price", summary: "Add a service and price for your website.", description: "You can prepare services while your website is in review.", href: "/publisher/websites", cta: "Add service", done: publisherSetup?.hasServices ?? false, auto: true },
  ];

  return (
    <>
      <div className="mt-6 space-y-5">
        <SetupBanner items={items} email={email} onOpenProfileSetup={onOpenProfileSetup} />
        {/* <section className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6" aria-labelledby="payout-setup-heading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 id="payout-setup-heading" className="text-base font-bold text-[#12211c]">Getting paid</h2>
              <p className="mt-7 text-xs leading-5 text-[#52645d]">
                You can set up payouts whenever you like. Earnings collect in your wallet until you connect a bank account.
              </p>
            </div>
            <Link
              href="/publisher/wallet?connect=manage"
              className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#203d33] transition-colors hover:bg-[#f3f8f5] ${focusRing}`}
            >
              Set up payouts
            </Link>
          </div>
        </section> */}
      </div>

      {(publisherRequests.length > 0 || publisherMessages.length > 0) && (
        <section className="mt-6 rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6" aria-labelledby="waiting-for-you-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="waiting-for-you-heading" className="text-[15px] font-bold text-[#12211c]">Waiting for you</h2>
            </div>
            {/* <Link href="/publisher/messages" className={`text-[12px] font-bold text-[#0e7a5a] hover:underline ${focusRing}`}>
              View messages
            </Link> */}
          </div>
          <ul className="mt-3 divide-y divide-[#edf0ef]">
            {publisherRequests.length > 0 && (
              <li className="flex items-center gap-3 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e0eee6] text-[12px] font-bold uppercase text-[#0e7a5a]">
                  {publisherRequests[0].websiteName.split(/\s+/).slice(0, 2).map((word) => word[0]).join("") || "NO"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-[#20372d]">
                    {publisherRequests[0].websiteName} offers {new Intl.NumberFormat("en", { style: "currency", currency: publisherRequests[0].proposedCurrency }).format(publisherRequests[0].proposedBudget)}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[#718078]">
                    {publisherRequests.length === 1 ? "One request is" : publisherRequests.length === 2 ? "Two requests are" : `${publisherRequests.length} requests are`} waiting for a reply.
                  </p>
                </div>
                <Link href="/publisher/requests" className={`inline-flex h-10 shrink-0 items-center rounded-lg border border-[#d5e0da] bg-white px-3.5 text-[12px] font-bold text-[#263b32] hover:bg-[#f3f8f5] ${focusRing}`}>
                  See requests
                </Link>
              </li>
            )}
            {publisherMessages.slice(0, 3).map((message) => (
              <li key={message.id} className="flex items-center gap-3 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e0eee6] text-[#0e7a5a]">
                  <MessageSquare size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-[#20372d]">{message.senderName} · {message.websiteName}</p>
                  <p className="mt-0.5 truncate text-[12px] text-[#718078]">{message.body}</p>
                </div>
                <Link href={`/publisher/messages?orderId=${message.id}`} className={`inline-flex h-10 shrink-0 items-center rounded-lg border border-[#d5e0da] bg-white px-3.5 text-[12px] font-bold text-[#263b32] hover:bg-[#f3f8f5] ${focusRing}`}>
                  Reply
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {publisherSetup?.profileComplete && publisherSetup.hasWebsites && publisherSetup.hasServices && (
        <div className="mt-16 space-y-5">
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#dce5df] bg-white sm:grid-cols-4">
            <div className="min-w-0 border-b border-[#e0e7e3] px-4 py-4 sm:border-b-0 sm:px-5">
              <p className="text-[11px] font-semibold text-[#52645d]">Available to withdraw</p>
              <p className="mt-1 truncate text-[24px] font-bold leading-none tabular-nums text-[#12211c]">{formatCurrencyAmount(publisherSummary?.availableToWithdraw ?? 0, publisherSummary?.currency ?? "USD")}</p>
              <p className="mt-2 text-[11px] text-[#718078]">{publisherSummary?.currency ?? "USD"} wallet</p>
            </div>
            <div className="min-w-0 border-b border-l border-[#e0e7e3] px-4 py-4 sm:border-b-0 sm:px-5">
              <p className="text-[11px] font-semibold text-[#52645d]">Earned, not yet released</p>
              <p className="mt-1 truncate text-[24px] font-bold leading-none tabular-nums text-[#12211c]">{formatCurrencyAmount(publisherSummary?.earnedNotReleased ?? 0, publisherSummary?.currency ?? "USD")}</p>
              <p className="mt-2 text-[11px] text-[#718078]">{publisherSummary?.activeOrders ?? 0} orders in progress</p>
            </div>
            <div className="min-w-0 border-[#e0e7e3] px-4 py-4 sm:border-l sm:px-5">
              <p className="text-[11px] font-semibold text-[#52645d]">Active orders</p>
              <p className="mt-1 truncate text-[24px] font-bold leading-none tabular-nums text-[#12211c]">{publisherSummary?.activeOrders ?? 0}</p>
              <p className="mt-2 text-[11px] text-[#718078]">{publisherSummary?.dueThisWeek ?? 0} due this week</p>
            </div>
            <div className="min-w-0 border-l border-[#e0e7e3] px-4 py-4 sm:px-5">
              <p className="text-[11px] font-semibold text-[#52645d]">Average delivery</p>
              <p className="mt-1 truncate text-[24px] font-bold leading-none tabular-nums text-[#12211c]">{publisherSummary?.averageDeliveryDays === null || publisherSummary?.averageDeliveryDays === undefined ? "—" : `${publisherSummary.averageDeliveryDays.toFixed(1)} days`}</p>
              <p className="mt-2 text-[11px] text-[#718078]">Listed: {publisherSummary?.listedDeliveryDays === null || publisherSummary?.listedDeliveryDays === undefined ? "—" : `${publisherSummary.listedDeliveryDays.toFixed(1)} days`}</p>
            </div>
          </div>
          <div className="mt-5 space-y-5">
          <MonthlyPerformance data={monthly} />

          <section id="integrations" className="scroll-mt-24" aria-labelledby="integrations-heading">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="integrations-heading" className="text-lg font-bold text-[#12211c]">Search data</h2>
              <span className="hidden text-xs text-[#82918b] sm:inline">Connect traffic sources</span>
            </div>
            <div className="rounded-xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
              <p className="text-[12px] leading-5 text-[#718078]">Connect a search provider to view traffic and crawl information.</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <OrderInfoModal title="Google Search Console">
                  <IntegrationCard
                    name="Google Search Console"
                    status={googleSearchConsole}
                    description="Show Google clicks and impressions"
                    setupNote="Takes ~1 minute via Google"
                    connectLabel="Connect Google"
                    connectHref={integrationActions?.connectGoogleHref ?? "/api/integrations/google/signin?role=publisher"}
                    connectClass="bg-[#0e7a5a] hover:bg-[#0a6149]"
                    onSync={integrationActions?.onSyncGoogle}
                  />
                </OrderInfoModal>
                <OrderInfoModal title="Bing Webmaster">
                  <IntegrationCard
                    name="Bing Webmaster"
                    status={bingWebmaster}
                    description="Show Bing clicks and crawl health"
                    setupNote="Takes ~1 minute via Microsoft"
                    connectLabel="Connect Bing"
                    connectHref={integrationActions?.connectBingHref ?? "#integrations"}
                    connectClass="bg-[#3a5a8c] hover:bg-[#2f4a75]"
                    onSync={integrationActions?.onSyncBing}
                  />
                </OrderInfoModal>
              </div>
            </div>
          </section>
          </div>
        </div>
      )}

    </>
  );
}

export function PublisherProfileSetupView({
  profile,
  onBack,
}: {
  profile?: PublisherProfileValues;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto w-full px-4 pb-16 pt-6 sm:px-8 sm:pt-8 lg:px-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-1 text-sm font-semibold text-[#5f746b] transition-colors hover:text-[#0e7a5a] ${focusRing}`}
          >
            <ChevronLeft size={16} />
            Setup checklist
          </button>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#12211c] sm:text-[28px]">
            Your publisher profile
          </h1>
          <p className="mt-1.5 text-sm text-[#718078]">
            Advertisers see this next to every website you list.
          </p>
        </div>
        <button
          type="button"
          aria-label="Notifications"
          className={`grid size-10 shrink-0 place-items-center rounded-full border border-[#e0e7e3] bg-white text-[#203d33] ${focusRing}`}
        >
          <Bell size={16} />
        </button>
      </div>

      <div id="profile" className="mt-6">
        <PublisherProfileForm profile={profile ?? null} layout="setup" />
      </div>
    </div>
  );
}
