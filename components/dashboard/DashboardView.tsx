"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Wallet,
  Clock3,
  Columns3,
  Globe2,
  LayoutGrid,
  Layers3,
  ListChecks,
  LogOut,
  Menu,
  PlusCircle,
  Rows3,
  Search,
  SearchX,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { logoutAction } from "@/lib/auth-actions";
import type { AuthenticatedUser } from "@/lib/auth";
import { PublisherProfileForm, type PublisherProfileValues } from "@/components/publisher/PublisherProfileForm";

/* -------------------------------------------------------------------------- */
/* Shared                                                                     */
/* -------------------------------------------------------------------------- */

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

export function PrimaryLink({
  href,
  icon: Icon,
  children,
  arrow = true,
  className = "",
}: {
  href: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold !text-white shadow-sm transition-colors hover:bg-[#0a6149] ${focusRing} ${className}`}
    >
      {Icon && <Icon size={16} />}
      {children}
      {arrow && <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />}
    </Link>
  );
}

function SummaryStrip({
  items,
}: {
  items: { label: string; value: string; hint: string; icon: LucideIcon }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#e0e7e3] bg-[#e7ece9] lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#0e7a5a]">
            <span className="text-xs font-semibold text-[#52645d]">{item.label}</span>
            <item.icon size={16} />
          </div>
          <p className="mt-2 truncate text-[28px] font-bold leading-none tabular-nums tracking-tight text-[#12211c]">{item.value}</p>
          <p className="mt-1.5 text-xs text-[#82918b]">{item.hint}</p>
        </div>
      ))}
    </div>
  );
}

type SearchConsoleDimensionRow = {
  name: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

type SearchConsoleDailyPoint = {
  date: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

export type AdvertiserWebsite = {
  id: string;
  websiteName: string;
  websiteUrl: string;
  websiteNiche: string;
  monthlyTraffic: number;
  websiteLanguage: string;
  targetAudienceCountry: string;
  websiteDescription: string;
  domainRating: number | null;
  domainAuthority: number | null;
  metricsVerified: boolean;
  services: { id: string }[];
  searchConsoleMetric: {
    clicks: number;
    impressions: number;
    clickThroughRate: number;
    averagePosition: number;
    dailyTrend: SearchConsoleDailyPoint[];
    topQueries: SearchConsoleDimensionRow[];
    topPages: SearchConsoleDimensionRow[];
    countries: SearchConsoleDimensionRow[];
    devices: SearchConsoleDimensionRow[];
    searchAppearances: SearchConsoleDimensionRow[];
    lastSyncedAt: Date;
  } | null;
  bingWebmasterMetric: {
    clicks: number;
    impressions: number;
    clickThroughRate: number;
    averagePosition: number;
    dailyTrend: SearchConsoleDailyPoint[];
    topQueries: SearchConsoleDimensionRow[];
    topPages: SearchConsoleDimensionRow[];
    crawlStats: Record<string, unknown>[];
    crawlIssues: Record<string, unknown>[];
    inboundLinks: Record<string, unknown>[];
    lastSyncedAt: Date;
  } | null;
};

type MetricsSource = "google" | "bing";
type SortKey =
  | "recommended"
  | "traffic"
  | "dr"
  | "da"
  | "services"
  | "google"
  | "name";
type ViewMode = "cards" | "table";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatPercent(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function sparkPoints(values: number[], width: number, height: number) {
  if (!values.length) return [] as [number, number][];
  const max = Math.max(...values, 1);
  return values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - (value / max) * (height - 4) - 2;
    return [x, y] as [number, number];
  });
}

function toPolyline(points: [number, number][]) {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function recordSummary(row: Record<string, unknown>) {
  return Object.entries(row)
    .filter(([, value]) => value !== null && value !== undefined)
    .slice(0, 4)
    .map(([key, value]) => {
      const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
      return `${label}: ${String(value)}`;
    })
    .join(" · ");
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] font-extrabold text-[#0e7a5a]"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

function SourceBadge({
  tone,
  children,
}: {
  tone: "google" | "bing" | "claimed";
  children: React.ReactNode;
}) {
  const styles = {
    google: "bg-[#eaf6f0] text-[#0a6149]",
    bing: "bg-[#eef1fb] text-[#4f63a5]",
    claimed: "bg-[#fff6e8] text-[#94621b]",
  }[tone];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {children}
    </span>
  );
}

function Trend({
  data,
  color,
  faint,
  height = 64,
  interactive = false,
}: {
  data: SearchConsoleDailyPoint[];
  color: string;
  faint: string;
  height?: number;
  interactive?: boolean;
}) {
  const width = 240;
  const [active, setActive] = useState<number | null>(null);
  const clicks = useMemo(() => sparkPoints(data.map((d) => d.clicks), width, height), [data, height]);
  const impressions = useMemo(
    () => sparkPoints(data.map((d) => d.impressions), width, height),
    [data, height],
  );

  if (!data.length) {
    return <p className="text-xs text-[#82918b]">No daily data returned yet.</p>;
  }

  const handleMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setActive(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  };

  const point = active !== null ? data[active] : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Daily clicks and impressions"
        className="w-full touch-none"
        style={{ height }}
        onPointerMove={handleMove}
        onPointerLeave={() => setActive(null)}
      >
        <polyline fill="none" stroke={faint} strokeWidth="2" points={toPolyline(impressions)} />
        <polyline fill="none" stroke={color} strokeWidth="2.5" points={toPolyline(clicks)} />
        {active !== null && (
          <>
            <line
              x1={clicks[active][0]}
              x2={clicks[active][0]}
              y1={0}
              y2={height}
              stroke="#c9d6cf"
              strokeDasharray="3 3"
            />
            <circle cx={clicks[active][0]} cy={clicks[active][1]} r="3.5" fill={color} />
          </>
        )}
      </svg>
      {interactive && (
        <p className="mt-1 h-4 text-xs text-[#52645d] tabular-nums">
          {point
            ? `${formatDate(point.date)}: ${formatNumber(point.clicks)} clicks, ${formatNumber(point.impressions)} impressions`
            : "Hover over the chart to see a day"}
        </p>
      )}
    </div>
  );
}

function DimensionList({
  title,
  rows,
  empty,
  mono,
}: {
  title: string;
  rows: SearchConsoleDimensionRow[];
  empty: string;
  mono?: boolean;
}) {
  const top = rows.slice(0, 6);
  const max = Math.max(...top.map((r) => r.clicks), 1);
  return (
    <div>
      <h4 className="text-xs font-bold text-[#203d33]">{title}</h4>
      {top.length ? (
        <ul className="mt-2 space-y-2">
          {top.map((row) => (
            <li key={row.name} className="text-xs">
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`truncate text-[#52645d] ${mono ? "uppercase" : ""}`}
                  title={row.name}
                >
                  {row.name}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[#203d33]">
                  {formatNumber(row.clicks)}
                </span>
              </div>
              <div className="mt-1 h-1 rounded-full bg-[#edf2ef]">
                <div
                  className="h-1 rounded-full bg-[#0e7a5a]/70"
                  style={{ width: `${Math.max(4, (row.clicks / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-[#82918b]">{empty}</p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Advertiser: website detail drawer                                          */
/* -------------------------------------------------------------------------- */

function DetailDrawer({
  site,
  starred,
  onToggleStar,
  onClose,
  onPrev,
  onNext,
}: {
  site: AdvertiserWebsite;
  starred: boolean;
  onToggleStar: () => void;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const google = site.searchConsoleMetric;
  const bing = site.bingWebmasterMetric;
  const [tab, setTab] = useState<"overview" | MetricsSource>("overview");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext]);

  const tabs: { id: "overview" | MetricsSource; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "google", label: google ? "Google" : "Google (not shared)" },
    { id: "bing", label: bing ? "Bing" : "Bing (not shared)" },
  ];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${site.websiteName} details`}>
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="ll-fade absolute inset-0 bg-[#08241c]/40 backdrop-blur-[2px]"
      />
      <aside className="ll-slide absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-[#e7ece9] p-5">
          <Avatar name={site.websiteName} size={48} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-[#12211c]">{site.websiteName}</h2>
            <a
              href={site.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1 text-sm text-[#0e7a5a] hover:underline ${focusRing}`}
            >
              {hostOf(site.websiteUrl)} <ArrowUpRight size={13} />
            </a>
          </div>
          <button
            type="button"
            onClick={onToggleStar}
            aria-pressed={starred}
            aria-label={starred ? "Remove from shortlist" : "Add to shortlist"}
            className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] transition-colors hover:bg-[#f3f8f5] ${focusRing}`}
          >
            <Star size={18} className={starred ? "fill-[#f09a19] text-[#f09a19]" : "text-[#82918b]"} />
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] text-[#52645d] transition-colors hover:bg-[#f3f8f5] ${focusRing}`}
          >
            <X size={18} />
          </button>
        </div>

        <div role="tablist" className="flex gap-1 border-b border-[#e7ece9] px-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${focusRing} ${
                tab === t.id
                  ? "border-[#0e7a5a] text-[#0a6149]"
                  : "border-transparent text-[#718078] hover:text-[#203d33]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === "overview" && (
            <div className="space-y-6">
              {site.websiteDescription && (
                <p className="text-sm leading-6 text-[#52645d]">{site.websiteDescription}</p>
              )}

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#203d33]">Reported by the publisher</h3>
                  <SourceBadge tone="claimed">Self-reported</SourceBadge>
                </div>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    ["Monthly traffic", formatNumber(site.monthlyTraffic)],
                    ["Domain rating", site.domainRating ?? "—"],
                    ["Domain authority", site.domainAuthority ?? "—"],
                    ["Language", site.websiteLanguage || "—"],
                    ["Audience", site.targetAudienceCountry || "—"],
                    ["Niche", site.websiteNiche || "—"],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-xl bg-[#fffaf2] p-3">
                      <dt className="text-xs text-[#94621b]">{label}</dt>
                      <dd className="mt-1 truncate text-sm font-bold tabular-nums text-[#203d33]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#203d33]">Search performance, last 28 days</h3>
                  <div className="flex gap-1.5">
                    {google && <SourceBadge tone="google"><Check size={11} /> Google</SourceBadge>}
                    {bing && <SourceBadge tone="bing"><Check size={11} /> Bing</SourceBadge>}
                  </div>
                </div>
                {google || bing ? (
                  <div className="grid grid-cols-2 gap-3">
                    {google && (
                      <div className="rounded-xl border border-[#dcebe2] p-3">
                        <p className="text-xs font-semibold text-[#0a6149]">Google clicks</p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-[#12211c]">{formatNumber(google.clicks)}</p>
                        <p className="text-xs text-[#82918b]">{formatCompact(google.impressions)} impressions</p>
                      </div>
                    )}
                    {bing && (
                      <div className="rounded-xl border border-[#dfe3f0] p-3">
                        <p className="text-xs font-semibold text-[#4f63a5]">Bing clicks</p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-[#12211c]">{formatNumber(bing.clicks)}</p>
                        <p className="text-xs text-[#82918b]">{formatCompact(bing.impressions)} impressions</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="rounded-xl bg-[#f7f9f8] p-4 text-sm text-[#52645d]">
                    This publisher hasn&apos;t shared Google or Bing data yet. Traffic and authority figures
                    above are self-reported, so confirm them before you order.
                  </p>
                )}
              </section>
            </div>
          )}

          {tab === "google" &&
            (google ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Clicks", formatNumber(google.clicks)],
                    ["Impressions", formatCompact(google.impressions)],
                    ["CTR", formatPercent(google.clickThroughRate)],
                    ["Avg. position", google.averagePosition.toFixed(1)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-[#f0f8f3] p-3">
                      <p className="text-xs text-[#0a6149]">{label}</p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-[#12211c]">{value}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <h4 className="mb-2 text-xs font-bold text-[#203d33]">Daily trend</h4>
                  <Trend data={google.dailyTrend} color="#0e7a5a" faint="#a8d9c3" height={96} interactive />
                  <p className="mt-1 text-[11px] text-[#82918b]">Dark line is clicks, light line is impressions.</p>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <DimensionList title="Top queries" rows={google.topQueries} empty="No query data returned." />
                  <DimensionList title="Top pages" rows={google.topPages} empty="No page data returned." />
                  <DimensionList title="Countries" rows={google.countries} empty="No country data returned." mono />
                  <DimensionList title="Devices" rows={google.devices} empty="No device data returned." mono />
                </div>
                <p className="text-xs text-[#82918b]">Last synced {formatDate(google.lastSyncedAt)}</p>
              </div>
            ) : (
              <p className="rounded-xl bg-[#f7f9f8] p-4 text-sm text-[#52645d]">
                This publisher hasn&apos;t shared Google Search Console data.
              </p>
            ))}

          {tab === "bing" &&
            (bing ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Clicks", formatNumber(bing.clicks)],
                    ["Impressions", formatCompact(bing.impressions)],
                    ["CTR", formatPercent(bing.clickThroughRate)],
                    ["Avg. position", bing.averagePosition.toFixed(1)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-[#f3f5fc] p-3">
                      <p className="text-xs text-[#4f63a5]">{label}</p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-[#12211c]">{value}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <h4 className="mb-2 text-xs font-bold text-[#203d33]">Daily trend</h4>
                  <Trend data={bing.dailyTrend} color="#4f63a5" faint="#aab6e3" height={96} interactive />
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <DimensionList title="Top queries" rows={bing.topQueries} empty="No query data returned." />
                  <DimensionList title="Top pages" rows={bing.topPages} empty="No page data returned." />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#203d33]">Crawl and links</h4>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg bg-[#f5f6fb] px-2.5 py-1 text-[#4f63a5]">{bing.crawlStats.length} crawl stats</span>
                    <span className="rounded-lg bg-[#f5f6fb] px-2.5 py-1 text-[#4f63a5]">{bing.crawlIssues.length} crawl issues</span>
                    <span className="rounded-lg bg-[#f5f6fb] px-2.5 py-1 text-[#4f63a5]">{bing.inboundLinks.length} inbound links</span>
                  </div>
                  {[
                    { label: "Crawl issues", rows: bing.crawlIssues },
                    { label: "Inbound links", rows: bing.inboundLinks },
                  ].map(({ label, rows }) =>
                    rows.length ? (
                      <div key={label} className="mt-3">
                        <p className="text-xs font-semibold text-[#82918b]">{label}</p>
                        {rows.slice(0, 2).map((row, i) => (
                          <p key={i} className="mt-1 break-words text-xs text-[#52645d]">{recordSummary(row)}</p>
                        ))}
                      </div>
                    ) : null,
                  )}
                </div>
                <p className="text-xs text-[#82918b]">Last synced {formatDate(bing.lastSyncedAt)}</p>
              </div>
            ) : (
              <p className="rounded-xl bg-[#f7f9f8] p-4 text-sm text-[#52645d]">
                This publisher hasn&apos;t shared Bing Webmaster data.
              </p>
            ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#e7ece9] bg-[#fbfcfb] p-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={onPrev} disabled={!onPrev} aria-label="Previous website" className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] bg-white text-[#203d33] hover:bg-[#f3f8f5] disabled:opacity-40 ${focusRing}`}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={onNext} disabled={!onNext} aria-label="Next website" className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] bg-white text-[#203d33] hover:bg-[#f3f8f5] disabled:opacity-40 ${focusRing}`}>
              <ChevronRight size={18} />
            </button>
            <span className="ml-1 hidden text-xs text-[#82918b] sm:inline">Browse with the arrow keys</span>
          </div>
          <PrimaryLink href="/advertiser/marketplace">See offers</PrimaryLink>
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Advertiser: compare modal                                                  */
/* -------------------------------------------------------------------------- */

type CompareRow = {
  label: string;
  get: (s: AdvertiserWebsite) => number | null;
  format: (n: number) => string;
  better: "high" | "low";
  group: "claimed" | "google" | "bing";
};

const COMPARE_ROWS: CompareRow[] = [
  { label: "Monthly traffic", get: (s) => s.monthlyTraffic, format: formatNumber, better: "high", group: "claimed" },
  { label: "Domain rating", get: (s) => s.domainRating, format: String, better: "high", group: "claimed" },
  { label: "Domain authority", get: (s) => s.domainAuthority, format: String, better: "high", group: "claimed" },
  { label: "Active services", get: (s) => s.services.length, format: String, better: "high", group: "claimed" },
  { label: "Google clicks", get: (s) => s.searchConsoleMetric?.clicks ?? null, format: formatNumber, better: "high", group: "google" },
  { label: "Google impressions", get: (s) => s.searchConsoleMetric?.impressions ?? null, format: formatCompact, better: "high", group: "google" },
  { label: "Google CTR", get: (s) => s.searchConsoleMetric?.clickThroughRate ?? null, format: formatPercent, better: "high", group: "google" },
  { label: "Google avg. position", get: (s) => s.searchConsoleMetric?.averagePosition ?? null, format: (n) => n.toFixed(1), better: "low", group: "google" },
  { label: "Bing clicks", get: (s) => s.bingWebmasterMetric?.clicks ?? null, format: formatNumber, better: "high", group: "bing" },
  { label: "Bing impressions", get: (s) => s.bingWebmasterMetric?.impressions ?? null, format: formatCompact, better: "high", group: "bing" },
  { label: "Bing CTR", get: (s) => s.bingWebmasterMetric?.clickThroughRate ?? null, format: formatPercent, better: "high", group: "bing" },
  { label: "Bing avg. position", get: (s) => s.bingWebmasterMetric?.averagePosition ?? null, format: (n) => n.toFixed(1), better: "low", group: "bing" },
];

function CompareModal({
  sites,
  onClose,
  onRemove,
}: {
  sites: AdvertiserWebsite[];
  onClose: () => void;
  onRemove: (id: string) => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const groupLabel = {
    claimed: "Reported by publisher (self-reported)",
    google: "Google Search Console",
    bing: "Microsoft Bing Webmaster",
  } as const;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Compare websites">
      <button type="button" aria-label="Close comparison" onClick={onClose} className="ll-fade absolute inset-0 bg-[#08241c]/50 backdrop-blur-[2px]" />
      <div className="ll-pop relative flex max-h-[90vh] w-full max-w-[860px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e7ece9] px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#12211c]">Compare websites</h2>
            <p className="text-xs text-[#718078]">The best value in each row is highlighted.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] hover:bg-[#f3f8f5] ${focusRing}`}>
            <X size={18} />
          </button>
        </div>

        <div className="overflow-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th className="w-[170px] border-b border-[#e7ece9] p-3" />
                {sites.map((s) => (
                  <th key={s.id} className="border-b border-[#e7ece9] p-3 text-left align-top">
                    <div className="flex items-center gap-2">
                      <Avatar name={s.websiteName} size={32} />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#12211c]">{s.websiteName}</p>
                        <button type="button" onClick={() => onRemove(s.id)} className={`text-xs font-medium text-[#718078] hover:text-[#0e7a5a] ${focusRing}`}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["claimed", "google", "bing"] as const).map((group) => (
                <GroupRows key={group} title={groupLabel[group]} rows={COMPARE_ROWS.filter((r) => r.group === group)} sites={sites} />
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t border-[#e7ece9] bg-[#fbfcfb] p-4">
          <PrimaryLink href="/advertiser/marketplace">See offers</PrimaryLink>
        </div>
      </div>
    </div>
  );
}

function GroupRows({
  title,
  rows,
  sites,
}: {
  title: string;
  rows: CompareRow[];
  sites: AdvertiserWebsite[];
}) {
  return (
    <>
      <tr>
        <td colSpan={sites.length + 1} className="bg-[#f7f9f8] px-3 py-2 text-xs font-bold text-[#52645d]">
          {title}
        </td>
      </tr>
      {rows.map((row) => {
        const values = sites.map((s) => row.get(s));
        const present = values.filter((v): v is number => v !== null);
        const best = present.length > 1 ? (row.better === "high" ? Math.max(...present) : Math.min(...present)) : null;
        return (
          <tr key={row.label} className="border-b border-[#edf0ee]">
            <th scope="row" className="p-3 text-left text-xs font-medium text-[#52645d]">{row.label}</th>
            {values.map((v, i) => (
              <td
                key={sites[i].id}
                className={`p-3 tabular-nums ${
                  v !== null && v === best ? "bg-[#eaf6f0] font-bold text-[#0a6149]" : "text-[#203d33]"
                }`}
              >
                {v === null ? <span className="text-[#a0aaa5]">Not shared</span> : row.format(v)}
              </td>
            ))}
          </tr>
        );
      })}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Advertiser: website card + row                                             */
/* -------------------------------------------------------------------------- */

function SiteCard({
  site,
  starred,
  compared,
  compareDisabled,
  onOpen,
  onToggleStar,
  onToggleCompare,
}: {
  site: AdvertiserWebsite;
  starred: boolean;
  compared: boolean;
  compareDisabled: boolean;
  onOpen: () => void;
  onToggleStar: () => void;
  onToggleCompare: () => void;
}) {
  const google = site.searchConsoleMetric;
  const bing = site.bingWebmasterMetric;

  const metrics: [string, string | number, string][] = [
    ["Traffic", formatCompact(site.monthlyTraffic), "Monthly visits, reported by the publisher"],
    ["DR", site.domainRating ?? "—", "Domain rating, reported by the publisher"],
    ["DA", site.domainAuthority ?? "—", "Domain authority, reported by the publisher"],
    ["Services", site.services.length, "Active services on LinkLedger"],
  ];

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-white p-5 transition-shadow hover:shadow-[0_16px_40px_-28px_rgba(14,122,90,0.55)] ${
        compared ? "border-[#0e7a5a] ring-1 ring-[#0e7a5a]" : "border-[#e0e7e3]"
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar name={site.websiteName} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpen} className={`block max-w-full truncate text-left text-base font-bold text-[#12211c] hover:text-[#0e7a5a] ${focusRing}`}>
            {site.websiteName}
          </button>
          <p className="truncate text-xs text-[#718078]">
            {[site.websiteNiche, site.websiteLanguage, site.targetAudienceCountry].filter(Boolean).join(" · ") || hostOf(site.websiteUrl)}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleStar}
          aria-pressed={starred}
          aria-label={starred ? `Remove ${site.websiteName} from shortlist` : `Add ${site.websiteName} to shortlist`}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-[#f3f8f5] ${focusRing}`}
        >
          <Star size={18} className={starred ? "fill-[#f09a19] text-[#f09a19]" : "text-[#a0aaa5]"} />
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-[#f7f9f8] p-3">
        {metrics.map(([label, value, hint]) => (
          <div key={label} title={hint}>
            <dt className="text-[11px] text-[#718078]">{label}</dt>
            <dd className="text-sm font-bold tabular-nums text-[#203d33]">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#52645d]">
        {google && (
          <span className="inline-flex items-center gap-1.5">
            <SourceBadge tone="google"><Check size={11} /> Google</SourceBadge>
            <b className="tabular-nums text-[#203d33]">{formatCompact(google.clicks)}</b> clicks
          </span>
        )}
        {bing && (
          <span className="inline-flex items-center gap-1.5">
            <SourceBadge tone="bing"><Check size={11} /> Bing</SourceBadge>
            <b className="tabular-nums text-[#203d33]">{formatCompact(bing.clicks)}</b> clicks
          </span>
        )}
        {!google && !bing && <SourceBadge tone="claimed">Self-reported numbers only</SourceBadge>}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#edf0ee] pt-4">
        <label className={`inline-flex cursor-pointer items-center gap-2 text-xs font-semibold ${compareDisabled && !compared ? "cursor-not-allowed text-[#a0aaa5]" : "text-[#52645d]"}`}>
          <input
            type="checkbox"
            checked={compared}
            disabled={compareDisabled && !compared}
            onChange={onToggleCompare}
            className="h-4 w-4 rounded border-[#b8d5c8] accent-[#0e7a5a]"
          />
          Compare
        </label>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpen} className={`rounded-lg border border-[#e0e7e3] px-3 py-2 text-xs font-bold text-[#203d33] transition-colors hover:bg-[#f3f8f5] ${focusRing}`}>
            Details
          </button>
          <Link href="/advertiser/marketplace" className={`inline-flex items-center gap-1 rounded-lg bg-[#0e7a5a] px-3 py-2 text-xs font-bold !text-white transition-colors hover:bg-[#0a6149] ${focusRing}`}>
            See offers <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function SitesTable({
  sites,
  sort,
  onSort,
  starred,
  compared,
  compareFull,
  onOpen,
  onToggleStar,
  onToggleCompare,
}: {
  sites: AdvertiserWebsite[];
  sort: SortKey;
  onSort: (key: SortKey) => void;
  starred: Set<string>;
  compared: string[];
  compareFull: boolean;
  onOpen: (id: string) => void;
  onToggleStar: (id: string) => void;
  onToggleCompare: (id: string) => void;
}) {
  const header = (label: string, key: SortKey, align: "left" | "right" = "right") => (
    <th scope="col" className={`px-3 py-3 text-${align}`} aria-sort={sort === key ? "descending" : "none"}>
      <button
        type="button"
        onClick={() => onSort(key)}
        className={`text-xs font-bold ${sort === key ? "text-[#0a6149]" : "text-[#52645d] hover:text-[#0e7a5a]"} ${focusRing}`}
      >
        {label}
        {sort === key ? " ↓" : ""}
      </button>
    </th>
  );

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#e0e7e3] bg-white">
      <table className="w-full min-w-[820px] border-collapse text-sm">
        <thead className="bg-[#f7f9f8]">
          <tr className="border-b border-[#e7ece9]">
            <th className="w-10 px-3 py-3"><span className="sr-only">Compare</span></th>
            {header("Website", "name", "left")}
            {header("Traffic", "traffic")}
            {header("DR", "dr")}
            {header("DA", "da")}
            {header("Services", "services")}
            {header("Google clicks", "google")}
            <th scope="col" className="px-3 py-3 text-right text-xs font-bold text-[#52645d]">Bing clicks</th>
            <th scope="col" className="px-3 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {sites.map((s) => {
            const isCompared = compared.includes(s.id);
            return (
              <tr key={s.id} className="border-b border-[#edf0ee] last:border-0 hover:bg-[#f7fbf9]">
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={isCompared}
                    disabled={compareFull && !isCompared}
                    onChange={() => onToggleCompare(s.id)}
                    aria-label={`Compare ${s.websiteName}`}
                    className="h-4 w-4 rounded accent-[#0e7a5a]"
                  />
                </td>
                <td className="px-3 py-3">
                  <button type="button" onClick={() => onOpen(s.id)} className={`flex items-center gap-2.5 text-left ${focusRing}`}>
                    <Avatar name={s.websiteName} size={32} />
                    <span className="min-w-0">
                      <span className="block max-w-[200px] truncate font-bold text-[#12211c]">{s.websiteName}</span>
                      <span className="block max-w-[200px] truncate text-xs text-[#718078]">{s.websiteNiche || hostOf(s.websiteUrl)}</span>
                    </span>
                  </button>
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{formatCompact(s.monthlyTraffic)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{s.domainRating ?? "—"}</td>
                <td className="px-3 py-3 text-right tabular-nums">{s.domainAuthority ?? "—"}</td>
                <td className="px-3 py-3 text-right tabular-nums">{s.services.length}</td>
                <td className="px-3 py-3 text-right tabular-nums">{s.searchConsoleMetric ? formatNumber(s.searchConsoleMetric.clicks) : "—"}</td>
                <td className="px-3 py-3 text-right tabular-nums">{s.bingWebmasterMetric ? formatNumber(s.bingWebmasterMetric.clicks) : "—"}</td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button type="button" onClick={() => onToggleStar(s.id)} aria-pressed={starred.has(s.id)} aria-label={starred.has(s.id) ? "Remove from shortlist" : "Add to shortlist"} className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-[#f3f8f5] ${focusRing}`}>
                      <Star size={16} className={starred.has(s.id) ? "fill-[#f09a19] text-[#f09a19]" : "text-[#a0aaa5]"} />
                    </button>
                    <Link href="/advertiser/marketplace" className={`rounded-lg bg-[#0e7a5a] px-3 py-1.5 text-xs font-bold !text-white hover:bg-[#0a6149] ${focusRing}`}>
                      See offers
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Advertiser workspace                                                       */
/* -------------------------------------------------------------------------- */

const TRAFFIC_STEPS = [
  { label: "Any traffic", value: 0 },
  { label: "10K+ visits", value: 10_000 },
  { label: "50K+ visits", value: 50_000 },
  { label: "100K+ visits", value: 100_000 },
  { label: "500K+ visits", value: 500_000 },
];

const PAGE_SIZE = 12;
const MAX_COMPARE = 3;

export function AdvertiserWorkspace({ websites }: { websites: AdvertiserWebsite[] }) {
  const [query, setQuery] = useState("");
  const [niche, setNiche] = useState("All");
  const [language, setLanguage] = useState("All");
  const [country, setCountry] = useState("All");
  const [minTraffic, setMinTraffic] = useState(0);
  const [connectedOnly, setConnectedOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("recommended");
  const [view, setView] = useState<ViewMode>("cards");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [ready, setReady] = useState(false);

  // Remember the shortlist and layout between visits.
  useEffect(() => {
    try {
      const raw = localStorage.getItem("ll:shortlist");
      if (raw) setStarred(new Set(JSON.parse(raw) as string[]));
      const savedView = localStorage.getItem("ll:view");
      if (savedView === "cards" || savedView === "table") setView(savedView);
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("ll:shortlist", JSON.stringify([...starred]));
      localStorage.setItem("ll:view", view);
    } catch {}
  }, [ready, starred, view]);
  const [compared, setCompared] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((message: string, undo?: () => void) => {
    setToast({ message, undo });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), undo ? 5000 : 2200);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  // Press "/" anywhere to jump to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const niches = useMemo(() => {
    const counts = new Map<string, number>();
    websites.forEach((w) => w.websiteNiche && counts.set(w.websiteNiche, (counts.get(w.websiteNiche) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [websites]);
  const languages = useMemo(() => [...new Set(websites.map((w) => w.websiteLanguage).filter(Boolean))].sort(), [websites]);
  const countries = useMemo(() => [...new Set(websites.map((w) => w.targetAudienceCountry).filter(Boolean))].sort(), [websites]);

  const totals = useMemo(() => ({
    traffic: websites.reduce((t, w) => t + w.monthlyTraffic, 0),
    services: websites.reduce((t, w) => t + w.services.length, 0),
    connected: websites.filter((w) => w.searchConsoleMetric !== null || w.bingWebmasterMetric !== null).length,
  }), [websites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = websites.filter((w) => {
      if (q && !`${w.websiteName} ${w.websiteUrl} ${w.websiteNiche} ${w.websiteDescription}`.toLowerCase().includes(q)) return false;
      if (niche !== "All" && w.websiteNiche !== niche) return false;
      if (language !== "All" && w.websiteLanguage !== language) return false;
      if (country !== "All" && w.targetAudienceCountry !== country) return false;
      if (w.monthlyTraffic < minTraffic) return false;
      if (connectedOnly && !w.searchConsoleMetric && !w.bingWebmasterMetric) return false;
      if (shortlistOnly && !starred.has(w.id)) return false;
      return true;
    });
    const hasData = (w: AdvertiserWebsite) => (w.searchConsoleMetric || w.bingWebmasterMetric ? 1 : 0);
    const sorters: Record<SortKey, (a: AdvertiserWebsite, b: AdvertiserWebsite) => number> = {
      recommended: (a, b) => hasData(b) - hasData(a) || b.monthlyTraffic - a.monthlyTraffic,
      traffic: (a, b) => b.monthlyTraffic - a.monthlyTraffic,
      dr: (a, b) => (b.domainRating ?? -1) - (a.domainRating ?? -1),
      da: (a, b) => (b.domainAuthority ?? -1) - (a.domainAuthority ?? -1),
      services: (a, b) => b.services.length - a.services.length,
      google: (a, b) => (b.searchConsoleMetric?.clicks ?? -1) - (a.searchConsoleMetric?.clicks ?? -1),
      name: (a, b) => a.websiteName.localeCompare(b.websiteName),
    };
    return [...list].sort(sorters[sort]);
  }, [websites, query, niche, language, country, minTraffic, connectedOnly, shortlistOnly, starred, sort]);

  useEffect(() => setVisible(PAGE_SIZE), [query, niche, language, country, minTraffic, connectedOnly, shortlistOnly, sort]);

  const activeFilters =
    (query ? 1 : 0) + (niche !== "All" ? 1 : 0) + (language !== "All" ? 1 : 0) +
    (country !== "All" ? 1 : 0) + (minTraffic ? 1 : 0) + (connectedOnly ? 1 : 0) + (shortlistOnly ? 1 : 0);

  const resetFilters = () => {
    setQuery(""); setNiche("All"); setLanguage("All"); setCountry("All");
    setMinTraffic(0); setConnectedOnly(false); setShortlistOnly(false);
  };

  const setStar = (id: string, on: boolean) =>
    setStarred((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggleStar = (id: string) => {
    const name = websites.find((w) => w.id === id)?.websiteName ?? "website";
    if (starred.has(id)) {
      setStar(id, false);
      notify(`Removed ${name} from shortlist`, () => setStar(id, true));
    } else {
      setStar(id, true);
      notify(`Added ${name} to shortlist`);
    }
  };

  const toggleCompare = (id: string) =>
    setCompared((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_COMPARE ? prev : [...prev, id]));

  const comparedSites = compared.map((id) => websites.find((w) => w.id === id)).filter((w): w is AdvertiserWebsite => Boolean(w));
  const openSite = openId ? websites.find((w) => w.id === openId) ?? null : null;
  const closeDrawer = useCallback(() => setOpenId(null), []);
  const closeCompare = useCallback(() => setShowCompare(false), []);

  const selectClass = `h-10 rounded-xl border border-[#e0e7e3] bg-white px-3 text-sm text-[#203d33] ${focusRing}`;

  const summary = [
    { label: "Websites", value: String(websites.length), hint: "Approved and ready to order", icon: Globe2 },
    { label: "With search data", value: String(totals.connected), hint: "Google or Bing connected", icon: CheckCircle2 },
    { label: "Services", value: String(totals.services), hint: "Across all websites", icon: Layers3 },
    { label: "Monthly traffic", value: formatNumber(totals.traffic), hint: "Combined, self-reported", icon: Clock3 },
  ];

  const advancedCount =
    (language !== "All" ? 1 : 0) + (country !== "All" ? 1 : 0) + (minTraffic ? 1 : 0) + (connectedOnly ? 1 : 0);

  const openIndex = openSite ? filtered.findIndex((w) => w.id === openSite.id) : -1;
  const goTo = (index: number) => {
    const target = filtered[index];
    if (target) setOpenId(target.id);
  };

  return (
    <section aria-labelledby="websites-heading" className="mt-8">
      <SummaryStrip items={summary} />

      {/* Toolbar */}
      <div className="mt-8">
        <div>
          <h2 id="websites-heading" className="text-2xl font-bold tracking-tight text-[#12211c]">Find a website</h2>
          <p className="mt-1 text-sm text-[#718078]">Search, then compare up to {MAX_COMPARE} sites side by side.</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#82918b]" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder="Search by name, topic or URL"
              aria-label="Search websites"
              className={`h-11 w-full rounded-xl border border-[#e0e7e3] bg-white pl-10 pr-10 text-sm text-[#203d33] placeholder:text-[#82918b] ${focusRing}`}
            />
            {!query && (
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-[#e0e7e3] bg-[#f7f9f8] px-1.5 text-[11px] text-[#82918b] sm:block">/</kbd>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="more-filters"
            className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${focusRing} ${
              showFilters || advancedCount ? "border-[#0e7a5a] bg-[#f0f8f3] text-[#0a6149]" : "border-[#e0e7e3] bg-white text-[#203d33] hover:bg-[#f3f8f5]"
            }`}
          >
            <SlidersHorizontal size={16} />
            Filters
            {advancedCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#0e7a5a] px-1 text-[11px] font-bold text-white">{advancedCount}</span>
            )}
          </button>

          <select className={`${selectClass} h-11`} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort by">
            <option value="recommended">Recommended</option>
            <option value="traffic">Most traffic</option>
            <option value="dr">Highest domain rating</option>
            <option value="da">Highest domain authority</option>
            <option value="services">Most services</option>
            <option value="google">Most Google clicks</option>
            <option value="name">Name A–Z</option>
          </select>

          <div className="inline-flex rounded-xl border border-[#e0e7e3] bg-white p-1" role="group" aria-label="Layout">
            {([["cards", LayoutGrid, "Cards"], ["table", Rows3, "Table"]] as const).map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-pressed={view === id}
                aria-label={`${label} view`}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${focusRing} ${view === id ? "bg-[#0e7a5a] text-white" : "text-[#52645d] hover:bg-[#f3f8f5]"}`}
              >
                <Icon size={14} /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {showFilters && (
          <div id="more-filters" className="ll-rise mt-3 grid gap-4 rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-semibold text-[#52645d]">
              Language
              <select className={`${selectClass} mt-1.5 w-full`} value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="All">Any language</option>
                {languages.map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#52645d]">
              Audience country
              <select className={`${selectClass} mt-1.5 w-full`} value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="All">Any country</option>
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#52645d]">
              Monthly traffic
              <select className={`${selectClass} mt-1.5 w-full`} value={minTraffic} onChange={(e) => setMinTraffic(Number(e.target.value))}>
                {TRAFFIC_STEPS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2.5 text-sm font-semibold text-[#203d33]">
              <input type="checkbox" checked={connectedOnly} onChange={(e) => setConnectedOnly(e.target.checked)} className="h-4 w-4 rounded accent-[#0e7a5a]" />
              Only sites with Google or Bing data
            </label>
          </div>
        )}

        <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Topics">
          {["All", ...niches.map(([n]) => n)].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNiche(n)}
              aria-pressed={niche === n}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${focusRing} ${
                niche === n ? "border-[#0e7a5a] bg-[#0e7a5a] text-white" : "border-[#e0e7e3] bg-white text-[#52645d] hover:border-[#b8d5c8]"
              }`}
            >
              {n === "All" ? "All topics" : n}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-[#e0e7e3]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setShortlistOnly((v) => !v)}
            aria-pressed={shortlistOnly}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${focusRing} ${
              shortlistOnly ? "border-[#f09a19] bg-[#fff6e8] text-[#94621b]" : "border-[#e0e7e3] bg-white text-[#52645d] hover:border-[#b8d5c8]"
            }`}
          >
            <Star size={12} className={shortlistOnly ? "fill-[#f09a19] text-[#f09a19]" : ""} />
            Shortlist{starred.size ? ` (${starred.size})` : ""}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#52645d]" aria-live="polite">
          <span>
            <strong className="text-[#12211c]">{filtered.length}</strong> {filtered.length === 1 ? "website" : "websites"}
            {activeFilters > 0 && " match your filters"}
          </span>
          {activeFilters > 0 && (
            <button type="button" onClick={resetFilters} className={`inline-flex items-center gap-1 text-sm font-semibold text-[#0e7a5a] hover:underline ${focusRing}`}>
              <X size={14} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="mt-4">
        {websites.length === 0 ? (
          <EmptyState
            icon={Globe2}
            title="No websites available yet"
            body="No approved websites with active services are listed yet. Check back soon, or browse the marketplace."
            action={<PrimaryLink href="/advertiser/marketplace">Browse marketplace</PrimaryLink>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No websites match these filters"
            body="Try removing a filter or searching for something broader."
            action={
              <button type="button" onClick={resetFilters} className={`inline-flex min-h-11 items-center rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] ${focusRing}`}>
                Clear all filters
              </button>
            }
          />
        ) : view === "cards" ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.slice(0, visible).map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                starred={starred.has(site.id)}
                compared={compared.includes(site.id)}
                compareDisabled={compared.length >= MAX_COMPARE}
                onOpen={() => setOpenId(site.id)}
                onToggleStar={() => toggleStar(site.id)}
                onToggleCompare={() => toggleCompare(site.id)}
              />
            ))}
          </div>
        ) : (
          <SitesTable
            sites={filtered.slice(0, visible)}
            sort={sort}
            onSort={setSort}
            starred={starred}
            compared={compared}
            compareFull={compared.length >= MAX_COMPARE}
            onOpen={setOpenId}
            onToggleStar={toggleStar}
            onToggleCompare={toggleCompare}
          />
        )}

        {filtered.length > visible && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className={`rounded-xl border border-[#e0e7e3] bg-white px-5 py-2.5 text-sm font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
            >
              Show {Math.min(PAGE_SIZE, filtered.length - visible)} more
            </button>
          </div>
        )}
      </div>

      <p className="mt-6 text-xs leading-5 text-[#82918b]">
        Traffic, DR and DA are entered by publishers. Google and Bing numbers come from the publisher&apos;s connected accounts. A dash means the data isn&apos;t available.
      </p>

      {/* Compare tray */}
      {comparedSites.length > 0 && (
        <div className="ll-rise fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:pl-[272px]">
          <div className="flex max-w-full items-center gap-3 rounded-2xl border border-[#0e7a5a]/30 bg-[#08241c] p-2.5 pl-4 text-white shadow-2xl">
            <div className="flex -space-x-2">
              {comparedSites.map((s) => (
                <span key={s.id} className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#08241c] bg-[#d6eee2] text-[11px] font-extrabold text-[#0a6149]" title={s.websiteName}>
                  {getInitials(s.websiteName)}
                </span>
              ))}
            </div>
            <span className="hidden text-sm sm:block">
              {comparedSites.length} of {MAX_COMPARE} selected
            </span>
            <button type="button" onClick={() => setCompared([])} className={`rounded-lg px-2 py-1.5 text-xs font-semibold text-[#bcd5c9] hover:text-white ${focusRing}`}>
              Clear
            </button>
            <button
              type="button"
              onClick={() => setShowCompare(true)}
              disabled={comparedSites.length < 2}
              className={`inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#08241c] transition-opacity disabled:opacity-50 ${focusRing}`}
            >
              <Columns3 size={15} />
              {comparedSites.length < 2 ? "Pick one more" : "Compare"}
            </button>
          </div>
        </div>
      )}

      {openSite && (
        <DetailDrawer
          key={openSite.id}
          site={openSite}
          starred={starred.has(openSite.id)}
          onToggleStar={() => toggleStar(openSite.id)}
          onClose={closeDrawer}
          onPrev={openIndex > 0 ? () => goTo(openIndex - 1) : undefined}
          onNext={openIndex >= 0 && openIndex < filtered.length - 1 ? () => goTo(openIndex + 1) : undefined}
        />
      )}
      {showCompare && comparedSites.length >= 2 && (
        <CompareModal sites={comparedSites} onClose={closeCompare} onRemove={(id) => setCompared((prev) => prev.filter((x) => x !== id))} />
      )}

      {/* Toast */}
      <div className="pointer-events-none fixed bottom-20 left-1/2 z-[60] -translate-x-1/2" role="status" aria-live="polite">
        {toast && (
          <div className="ll-rise pointer-events-auto flex items-center gap-3 rounded-xl bg-[#12211c] px-4 py-2.5 text-sm font-medium text-white shadow-xl">
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                className={`rounded-md px-1.5 font-bold text-[#8de0b9] hover:underline ${focusRing}`}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#c5d9ce] bg-white px-6 py-14 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]">
        <Icon size={26} />
      </div>
      <h3 className="mt-5 text-lg font-bold text-[#203d33]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718078]">{body}</p>
      <div className="mt-6 flex justify-center">{action}</div>
    </div>
  );
}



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

type SearchIntegration = {
  connected: boolean;
  lastSyncedAt: string | null;
  status?: string;
  /** Shown under the card title, e.g. "nordictechjournal.com" */
  domain?: string;
  /** Clicks over the last 28 days */
  clicks28d?: number;
};
type GoogleSearchConsoleStatus = SearchIntegration;
type BingWebmasterStatus = SearchIntegration;

type PublisherOrdersReport = {
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 totalOrders: number;
  monthlyData: {
    month: string;
    orderCount: number;
    earnings: { currency: string; amountMinor: number }[];
  }[];
};

/** Optional. Pass these so the setup steps show real progress. */
type PublisherSetup = {
  hasWebsites: boolean;
  profileComplete: boolean;
  hasServices?: boolean;
};

/** Optional numbers for the sidebar badges and the orders card. */
type PublisherCounts = {
  websites?: number;
  ordersAwaitingReview?: number;
};

/** Optional. Wire these to your existing connect and sync routes or server actions. */
type IntegrationActions = {
  connectGoogleHref?: string;
  connectBingHref?: string;
  onSyncGoogle?: () => void | Promise<void>;
  onSyncBing?: () => void | Promise<void>;
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parseMonth(value: string): { y: number; m: number } | null {
  const iso = /^(\d{4})-(\d{2})/.exec(value);
  if (iso) return { y: Number(iso[1]), m: Number(iso[2]) - 1 };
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

/* ---------------------------- Setup banner ---------------------------- */

function SetupBanner({ items }: { items: SetupItem[] }) {
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState(false);

  const resolved = items.map((i) => ({ ...i, done: i.auto ? i.done : i.done || Boolean(manual[i.id]) }));
  const total = resolved.length;
  const done = resolved.filter((i) => i.done).length;
  const next = resolved.find((i) => !i.done);
  if (!next) return null;

  const percent = Math.round((done / total) * 100);
  const line = total - done === 1 ? `One step left: ${next.summary}` : `Next: ${next.summary}`;
  const sentence = next.summary.charAt(0).toUpperCase() + next.summary.slice(1);

  const bar = (
    <div className="h-1.5 rounded-full bg-[#e6eeea]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
      <div className="h-1.5 rounded-full bg-[#0e7a5a] transition-[width] duration-500" style={{ width: `${percent}%` }} />
    </div>
  );

return (
  <section aria-label="Account setup" className="rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
    {/* Desktop */}
    <div className="hidden sm:block">
      <div className="flex items-center gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a]">
          <ListChecks size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[#12211c]">Get listed</h2>
            <Pill tone="neutral">{done} of {total} complete</Pill>
          </div>
          <p className="mt-0.5 text-sm text-[#52645d]">{line}</p>
        </div>
        <PrimaryLink href={next.href} className="min-h-10">{next.cta}</PrimaryLink>
      </div>
      <div className="mt-4">{bar}</div>
    </div>

    {/* Mobile */}
    <div className="sm:hidden">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#12211c]">Next setup step</h2>
        <Pill tone="neutral">{done} of {total}</Pill>
      </div>
      <div className="mt-3">{bar}</div>
      <p className="mt-3 text-sm leading-6 text-[#52645d]">{sentence}</p>
      <Link
        href={next.href}
        className={`mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#eaf6f0] px-4 text-sm font-bold text-[#0a6149] hover:bg-[#dff0e7] ${focusRing}`}
      >
        {next.title} <ArrowRight size={15} />
      </Link>
    </div>

    {/* Setup steps - Always visible */}
    <ul className="ll-rise mt-3 divide-y divide-[#edf0ee] border-t border-[#edf0ee]">
      {resolved.map((item) => (
        <li key={item.id} className="flex items-center gap-3 py-3">
          <button
            type="button"
            disabled={item.auto}
            onClick={() => setManual((m) => ({ ...m, [item.id]: !m[item.id] }))}
            aria-label={item.done ? `${item.title}: done` : `Mark "${item.title}" as done`}
            aria-pressed={item.done}
            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors ${focusRing} ${
              item.done
                ? "border-[#0e7a5a] bg-[#0e7a5a] text-white"
                : "border-[#c5d9ce] bg-white text-transparent hover:border-[#0e7a5a]"
            } ${item.auto ? "cursor-default" : ""}`}
          >
            <Check size={13} />
          </button>
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-semibold ${item.done ? "text-[#82918b] line-through" : "text-[#203d33]"}`}>
              {item.title}
            </p>
            {!item.done && (
              <p className="truncate text-xs text-[#718078]">{item.description}</p>
            )}
          </div>
          {!item.done && (
            <Link href={item.href} className={`shrink-0 text-xs font-bold text-[#0a6149] hover:underline ${focusRing}`}>
              {item.cta}
            </Link>
          )}
        </li>
      ))}
    </ul>
  </section>
);

}

/* ------------------------------ Stat cards ------------------------------ */

function StatCard({
  label,
  value,
  hint,
  mobileHint,
  icon: Icon,
  className = "",
}: {
  label: string;
  value: string;
  hint: string;
  mobileHint?: string;
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between text-[#0e7a5a]">
        <span className="text-xs font-semibold text-[#52645d]">{label}</span>
        <Icon size={17} />
      </div>
      <p className="mt-3 truncate text-[32px] font-bold leading-none tracking-[-1px] tabular-nums text-[#12211c] sm:text-[38px]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[#82918b]">
        {mobileHint !== undefined ? (
          <>
            <span className="sm:hidden">{mobileHint}</span>
            <span className="hidden sm:inline">{hint}</span>
          </>
        ) : (
          hint
        )}
      </p>
    </div>
  );
}

/* --------------------------- Monthly performance --------------------------- */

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

/* ---------------------------- Search data cards ---------------------------- */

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

/* ------------------------------ Publisher page ------------------------------ */

function PublisherWorkspace({
  googleSearchConsole,
  bingWebmaster,
  publisherOrdersReport,
  publisherSetup,
  profile,
  counts,
  organization,
  integrationActions,
}: {
  googleSearchConsole?: GoogleSearchConsoleStatus;
  bingWebmaster?: BingWebmasterStatus;
  publisherOrdersReport?: PublisherOrdersReport;
  profile?: PublisherProfileValues;
  /** Optional: lets the setup steps show real progress. */
  publisherSetup?: PublisherSetup;
  /** Optional: numbers for the sidebar badges ("My websites", "Orders"). */
  counts?: PublisherCounts;
  /** Optional: company name shown under the user's name in the sidebar. */
  organization?: string;
  /** Optional: connect links and sync actions for Google and Bing. */
  integrationActions?: IntegrationActions;
  /** No longer used: the sidebar has its own user row with sign out. */
  accountMenu?: React.ReactNode;
}) {
  const monthly = buildMonthly(publisherOrdersReport);
  const lastRow = monthly.rows[monthly.rows.length - 1];
  const peakOrders = monthly.rows.reduce<(typeof monthly.rows)[number] | null>(
    (best, r) => (r.orders > (best?.orders ?? 0) ? r : best),
    null,
  );

  const googleOn = Boolean(googleSearchConsole?.connected);
  const bingOn = Boolean(bingWebmaster?.connected);

  const items: SetupItem[] = [
    { id: "verify-email", title: "Verify your email", summary: "Verify your email for account updates and payment receipts.", description: "Your email is verified.", href: "#profile", cta: "Verified", done: true, auto: true },
    { id: "publisher-profile", title: "Complete your publisher profile", summary: "Complete your publisher profile.", description: "Name, country and a short introduction. Takes about 2 minutes.", href: "#profile", cta: "Complete profile", done: publisherSetup?.profileComplete ?? false, auto: true },
    { id: "first-website", title: "Add your first website", summary: "Add your first website so advertisers can find it.", description: "Our team reviews every website before it is listed.", href: "/publisher/websites", cta: "Add website", done: publisherSetup?.hasWebsites ?? false, auto: true },
    { id: "add-service", title: "Add a service and price", summary: "Add a service and price for your website.", description: "You can prepare services while your website is in review.", href: "/publisher/websites", cta: "Add service", done: publisherSetup?.hasServices ?? false, auto: true },
  ];

  const ordersHintParts = [
    counts?.ordersAwaitingReview ? `${counts.ordersAwaitingReview} awaiting your review` : null,
    peakOrders ? `Peak: ${peakOrders.label} (${peakOrders.orders})` : null,
  ].filter(Boolean);

  return (
    <div className="mt-6 space-y-5">
      <SetupBanner items={items} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
        <StatCard
          label="Earnings to date"
          icon={Banknote}
          value={formatMoney(monthly.total, monthly.currency)}
          hint={lastRow && lastRow.earnings > 0 ? `+${formatMoney(lastRow.earnings, monthly.currency)} in ${lastRow.label}` : "Earnings will appear here"}
        />
        <StatCard
          label="Total orders"
          icon={ClipboardCheck}
          value={String(publisherOrdersReport?.totalOrders ?? 0)}
          hint={ordersHintParts.length ? ordersHintParts.join(" · ") : "Orders will appear here"}
          mobileHint={counts?.ordersAwaitingReview ? `${counts.ordersAwaitingReview} awaiting review` : ordersHintParts.length ? String(ordersHintParts[ordersHintParts.length - 1]) : "Orders will appear here"}
        />
        <StatCard
          className="hidden sm:block"
          label="Verified search data"
          icon={ShieldCheck}
          value={`${Number(googleOn) + Number(bingOn)} of 2`}
          hint={`${googleOn ? "Google synced" : "Google ready to connect"} · ${bingOn ? "Bing synced" : "Bing ready to connect"}`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <MonthlyPerformance data={monthly} />

        <section id="integrations" className="scroll-mt-24" aria-labelledby="integrations-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="integrations-heading" className="text-lg font-bold text-[#12211c]">Search data</h2>
            <span className="hidden text-xs text-[#82918b] sm:inline">Verified traffic for advertisers</span>
          </div>
          <div className="space-y-4">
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
          </div>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page shell                                                                 */
/* -------------------------------------------------------------------------- */

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: { value: number; tone: "plain" | "pill" };
};

function SidebarContent({
  nav,
  roleName,
  user,
  organization,
  onNavigate,
}: {
  nav: NavItem[];
  roleName: string;
  user: AuthenticatedUser;
  organization?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || (pathname ? pathname.startsWith(`${href}/`) : false);

  return (
    <div className="flex h-full flex-col">
      <Link
        href="/"
        aria-label="LinkLedger home"
        onClick={onNavigate}
        className={`flex items-center gap-2.5 px-5 py-5 ${focusRing}`}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0e7a5a] text-lg font-bold text-white">L</span>
        <span>
          <span className="block text-[17px] font-extrabold leading-tight tracking-[-0.5px] text-[#12211c]">LinkLedger</span>
          <span className="block text-[11px] font-semibold leading-tight text-[#718078]">{roleName}</span>
        </span>
      </Link>

      <nav aria-label="Main" className="mt-2 flex-1 space-y-1 overflow-y-auto px-4">
        {nav.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${focusRing} ${
                active ? "bg-[#e3f1ea] text-[#0a6149]" : "text-[#2b3f37] hover:bg-[#f3f8f5]"
              }`}
            >
              <item.icon size={17} className={active ? "text-[#0e7a5a]" : "text-[#52645d]"} />
              <span className="flex-1">{item.label}</span>
              {item.badge &&
                (item.badge.tone === "pill" ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#dcefe5] px-1.5 text-[11px] font-bold text-[#0a6149]">{item.badge.value}</span>
                ) : (
                  <span className="text-xs font-bold text-[#52645d]">{item.badge.value}</span>
                ))}
            </Link>
          );
        })}
      </nav>

      <div className="mx-4 flex items-center gap-3 border-t border-[#e7ece9] py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0e7a5a] text-xs font-bold text-white" aria-hidden="true">
          {getInitials(user.fullName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-bold text-[#12211c]">{user.fullName}</span>
          <span className="block truncate text-[11px] text-[#718078]">{organization ?? user.email}</span>
        </span>
        <form action={logoutAction}>
          <button
            type="submit"
            title="Sign out"
            aria-label="Sign out"
            className={`grid h-9 w-9 place-items-center rounded-lg text-[#52645d] hover:bg-[#f3f8f5] ${focusRing}`}
          >
            <LogOut size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}

export function DashboardView({
  user,
  googleSearchConsole,
  bingWebmaster,
  advertiserWebsites,
  publisherOrdersReport,
  publisherSetup,
  profile,
  counts,
  organization,
  integrationActions,
}: {
  user: AuthenticatedUser;
  googleSearchConsole?: GoogleSearchConsoleStatus;
  bingWebmaster?: BingWebmasterStatus;
  advertiserWebsites?: AdvertiserWebsite[];
  publisherOrdersReport?: PublisherOrdersReport;
  profile?: PublisherProfileValues;
  /** Optional: lets the setup steps show real progress. */
  publisherSetup?: PublisherSetup;
  /** Optional: numbers for the sidebar badges ("My websites", "Orders"). */
  counts?: PublisherCounts;
  /** Optional: company name shown under the user's name in the sidebar. */
  organization?: string;
  /** Optional: connect links and sync actions for Google and Bing. */
  integrationActions?: IntegrationActions;
  /** No longer used: the sidebar has its own user row with sign out. */
  accountMenu?: React.ReactNode;
}) {
  const isPublisher = user.role === "PUBLISHER";
  const isAdvertiser = user.role === "ADVERTISER";
  const roleName = isAdvertiser ? "Advertiser" : "Publisher";
  const firstName = user.fullName.split(" ")[0];

  const [navOpen, setNavOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeNav();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [navOpen, closeNav]);

  const home = isPublisher ? "/publisher/dashboard" : "/advertiser/dashboard";
  const nav: NavItem[] = isPublisher
    ? [
        { href: home, label: "Overview", icon: BarChart3 },
        { href: "/publisher/websites", label: "My websites", icon: Globe2, badge: counts?.websites ? { value: counts.websites, tone: "plain" } : undefined },
        { href: "/publisher/orders", label: "Orders", icon: ClipboardList, badge: counts?.ordersAwaitingReview ? { value: counts.ordersAwaitingReview, tone: "pill" } : undefined },
        { href: "/publisher/wallet", label: "Wallet", icon: Wallet },
        { href: "/publisher/onboarding", label: "Profile", icon: UserRound },
      ]
    : [
        { href: home, label: "Overview", icon: BarChart3 },
        { href: "/advertiser/marketplace", label: "Marketplace", icon: Search },
        { href: "/advertiser/orders", label: "Orders", icon: ClipboardList },
      ];

  // const primary = isPublisher
  //   ? { href: "/publisher/websites", label: "Add website", icon: PlusCircle, arrow: false, }
  //   : { href: "/advertiser/marketplace", label: "Browse marketplace", icon: Search, arrow: true };

  // const subtitle = isPublisher
  //   ? "Track your sponsored content earnings and keep your search data verified."
  //   : "Find the right publishers and keep every order in one place.";

  return (
    <div className="h-screen w-full overflow-hidden bg-[#f3f7f4] text-[#12211c] antialiased lg:flex">
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .ll-fade { animation: ll-fade .18s ease-out both; }
          .ll-slide { animation: ll-slide .24s cubic-bezier(.22,1,.36,1) both; }
          .ll-slide-left { animation: ll-slide-left .22s cubic-bezier(.22,1,.36,1) both; }
          .ll-pop { animation: ll-pop .2s cubic-bezier(.22,1,.36,1) both; }
          .ll-rise { animation: ll-rise .2s ease-out both; }
          @keyframes ll-fade { from { opacity: 0 } to { opacity: 1 } }
          @keyframes ll-slide { from { transform: translateX(24px); opacity: 0 } to { transform: none; opacity: 1 } }
          @keyframes ll-slide-left { from { transform: translateX(-24px); opacity: 0 } to { transform: none; opacity: 1 } }
          @keyframes ll-pop { from { transform: scale(.97); opacity: 0 } to { transform: none; opacity: 1 } }
          @keyframes ll-rise { from { transform: translateY(8px); opacity: 0 } to { transform: none; opacity: 1 } }
        }
      `}</style>

      {/* Desktop sidebar */}
      {false && (
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-[#e0e7e3] bg-white lg:block">
          <SidebarContent nav={nav} roleName={roleName} user={user} organization={organization} />
        </aside>
      )}

      {/* Mobile top bar (advertisers only; publishers use the shared app shell) */}
      {false && (
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-[#e0e7e3] bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
            className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] text-[#203d33] ${focusRing}`}
          >
            <Menu size={20} />
          </button>
          <Link href="/" aria-label="LinkLedger home" className={`flex items-center gap-2 ${focusRing}`}>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0e7a5a] font-bold text-white">L</span>
            <span className="text-base font-extrabold tracking-[-0.5px]">LinkLedger</span>
          </Link>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0e7a5a] text-xs font-bold text-white" aria-hidden="true">
          {getInitials(user.fullName)}
        </span>
      </header>
      )}

      {/* Mobile sidebar drawer */}
      {false && navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={closeNav} className="ll-fade absolute inset-0 bg-[#08241c]/40 backdrop-blur-[2px]" />
          <aside className="ll-slide-left absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-white shadow-2xl">
            <button
              type="button"
              onClick={closeNav}
              aria-label="Close menu"
              className={`absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-lg text-[#52645d] hover:bg-[#f3f8f5] ${focusRing}`}
            >
              <X size={18} />
            </button>
            <SidebarContent nav={nav} roleName={roleName} user={user} organization={organization} onNavigate={closeNav} />
          </aside>
        </div>
      )}

      <main className="h-full min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full px-4 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-[30px] font-bold leading-tight tracking-[-1px] sm:text-[40px]">Welcome back, {firstName}</h1>
              {/* <p className="mt-1.5 max-w-[560px] text-sm leading-6 text-[#52645d] sm:text-[15px]">{subtitle}</p> */}
            </div>
            {/* {(isPublisher || isAdvertiser) && (
              <PrimaryLink href={primary.href} icon={primary.icon} arrow={primary.arrow} className="w-full sm:w-auto">
                {primary.label}
              </PrimaryLink>
            )} */}
          </div>

          {isAdvertiser && <AdvertiserWorkspace websites={advertiserWebsites ?? []} />}
          {isPublisher && (
            <PublisherWorkspace
              googleSearchConsole={googleSearchConsole}
              bingWebmaster={bingWebmaster}
              publisherOrdersReport={publisherOrdersReport}
              publisherSetup={publisherSetup}
              profile={profile}
              counts={counts}
              integrationActions={integrationActions}
            />
          )}

          {isPublisher && !publisherSetup?.profileComplete && (
            <section id="profile" className="mt-6 rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-7">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-[#12211c]">Your publisher profile</h2>
                <p className="mt-1 text-sm text-[#718078]">Advertisers see this next to every website you list.</p>
              </div>
              <PublisherProfileForm profile={profile ?? null} />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}