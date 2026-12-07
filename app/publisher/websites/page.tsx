import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Plus,
  Globe2,
  LayoutGrid,
  List,
  Clock3,
  CheckCircle2,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Pencil,
  Layers3,
  CircleDot,
  Eye,
  Settings2,
  ChevronDown,
} from "lucide-react";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";

const SEGMENT_COLORS = [
  "#8de0b9",
  "#4fc79a",
  "#2ea37c",
  "#e8c97a",
  "#7fb3d5",
  "#b9a6e8",
  "#f0a5a5",
  "#9fd8d0",
];

export default async function PublisherWebsitesPage() {
  const user = await requirePublisherProfile();

  const websites = await prisma.publisherWebsite.findMany({
    where: {
      publisherProfile: { userId: user.id },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      websiteNiche: true,
      monthlyTraffic: true,
      approvalStatus: true,
      createdAt: true,
      services: {
        orderBy: { serviceName: "asc" },
        select: { id: true, serviceName: true },
      },
    },
  });

  const totalWebsites = websites.length;
  const approvedWebsites = websites.filter(
    (website) => website.approvalStatus.toLowerCase() === "approved",
  ).length;
  const pendingWebsites = websites.filter(
    (website) => website.approvalStatus.toLowerCase() === "pending",
  ).length;
  const otherWebsites = totalWebsites - approvedWebsites - pendingWebsites;
  const totalServices = websites.reduce(
    (total, website) => total + website.services.length,
    0,
  );
  const totalTraffic = websites.reduce(
    (total, website) => total + website.monthlyTraffic,
    0,
  );
  const maxTraffic = websites.reduce(
    (max, website) => Math.max(max, website.monthlyTraffic),
    0,
  );

  const topSites = [...websites]
    .sort((a, b) => b.monthlyTraffic - a.monthlyTraffic)
    .slice(0, 5);

  const nicheCounts = Array.from(
    websites
      .reduce((map, website) => {
        const key = website.websiteNiche || "Uncategorized";
        map.set(key, (map.get(key) ?? 0) + 1);
        return map;
      }, new Map<string, number>())
      .entries(),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const percent = (value: number, total: number) =>
    total > 0 ? (value / total) * 100 : 0;

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("en-US", {
      notation: value >= 1000000 ? "compact" : "standard",
      maximumFractionDigits: 1,
    }).format(value);

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return {
          className: "border-[#cce9dc] bg-[#eaf6f0] text-[#0a6149]",
          icon: <CheckCircle2 size={13} />,
          label: "Approved",
        };
      case "pending":
        return {
          className: "border-[#f0dfb9] bg-[#fff8e9] text-[#936313]",
          icon: <Clock3 size={13} />,
          label: "Under review",
        };
      case "rejected":
        return {
          className: "border-[#f0d2d2] bg-[#fff0f0] text-[#a33d3d]",
          icon: <CircleDot size={13} />,
          label: "Rejected",
        };
      default:
        return {
          className: "border-[#e5eae8] bg-[#f6f8f7] text-[#5f6f69]",
          icon: <Clock3 size={13} />,
          label: status.replaceAll("_", " "),
        };
    }
  };

  const heroStats = [
    {
      label: "Websites",
      value: String(totalWebsites),
      hint: "In your portfolio",
      icon: <Globe2 size={18} />,
    },
    {
      label: "Approved",
      value: String(approvedWebsites),
      hint: "Live for advertisers",
      icon: <CheckCircle2 size={18} />,
    },
    {
      label: "Under review",
      value: String(pendingWebsites),
      hint: "Waiting on our team",
      icon: <Clock3 size={18} />,
    },
    {
      label: "Services",
      value: String(totalServices),
      hint: "Across all websites",
      icon: <Layers3 size={18} />,
    },
    {
      label: "Monthly traffic",
      value: formatNumber(totalTraffic),
      hint: "Self-reported visits",
      icon: <BarChart3 size={18} />,
    },
  ];

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white/80 backdrop-blur-xl">
        <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 2xl:px-16">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#14966f] to-[#0a6149] text-lg font-bold text-white shadow-[0_6px_16px_-4px_rgba(14,122,90,0.5)] transition-transform group-hover:scale-105">
              L
            </span>
            <span className="text-[19px] font-extrabold tracking-[-0.7px] text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/publisher/websites/add"
              className="hidden min-h-[40px] items-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[12px] font-bold !text-white shadow-[0_6px_16px_-8px_rgba(14,122,90,0.7)] transition-all hover:bg-[#0a6149] md:inline-flex"
            >
              <Plus size={15} />
              Add website
            </Link>
            <div className="hidden items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0e7a5a]" />
              </span>
              <span className="text-[11px] font-bold tracking-[0.04em] text-[#28634d]">
                Publisher workspace
              </span>
            </div>
            <PublisherAccountMenu />
          </div>
        </div>
      </header>

      {/* Full-bleed hero */}
      <section className="relative isolate w-full overflow-hidden bg-[#08241c] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.07)_1px,transparent_0)] bg-[length:24px_24px]" />
        <div className="pointer-events-none absolute -right-24 -top-44 -z-10 h-[480px] w-[480px] rounded-full bg-[#1aa57a]/25 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-52 left-[20%] -z-10 h-[360px] w-[560px] rounded-full bg-[#0e7a5a]/30 blur-[110px]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#8de0b9]/40 to-transparent" />

        <div className="w-full px-5 pb-9 pt-10 sm:px-8 lg:px-12 lg:pb-11 lg:pt-14 2xl:px-16">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-[760px]">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 backdrop-blur">
                <Sparkles size={13} className="text-[#8de0b9]" />
                <span className="text-[12px] font-semibold text-[#d6eee2]">
                  Your publisher dashboard
                </span>
              </div>

              <h1 className="text-[38px] font-bold leading-[1.06] tracking-[-1.8px] sm:text-[50px] lg:text-[60px] 2xl:text-[68px]">
                Your websites,
                <br />
                <span className="bg-gradient-to-r from-[#8de0b9] via-[#b5f0d3] to-[#e8f8a8] bg-clip-text text-transparent">
                  working as a business.
                </span>
              </h1>

              <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-[#bcd5c9] sm:text-[16px]">
                Keep every publication organized, follow its approval, and
                manage the services advertisers can buy from you.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/publisher/websites/add"
                className="group inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[14px] font-bold !text-black shadow-xl shadow-black/20 transition-all hover:-translate-y-0.5 hover:bg-[#eaf6f0]"
              >
                <Plus size={18} />
                Add a website
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
              <span className="inline-flex items-center gap-2 px-1 text-[12px] font-medium text-[#bcd5c9]">
                <ShieldCheck size={16} className="text-[#8de0b9]" />
                Reviewed before going live
              </span>
            </div>
          </div>

          {/* Stat strip */}
          <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3 xl:grid-cols-5">
            {heroStats.map((stat, index) => (
              <div
                key={stat.label}
                className={`bg-[#0b2f25]/90 p-5 backdrop-blur-sm lg:p-6 ${
                  index === heroStats.length - 1
                    ? "col-span-2 sm:col-span-1"
                    : ""
                }`}
              >
                <div className="mb-5 flex items-center justify-between text-[#8de0b9]">
                  <span className="text-[12px] font-semibold text-[#c0d7cc]">
                    {stat.label}
                  </span>
                  {stat.icon}
                </div>
                <p className="text-[34px] font-bold leading-none tracking-tight tabular-nums lg:text-[40px]">
                  {stat.value}
                </p>
                <p className="mt-2 text-[12px] text-[#9cbdae]">{stat.hint}</p>
              </div>
            ))}
          </div>

          {/* Traffic share bar */}
          {totalTraffic > 0 && (
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[12px] font-semibold text-[#c0d7cc]">
                  Where your traffic comes from
                </p>
                <p className="text-[11px] text-[#8fb2a2]">
                  Share of combined monthly traffic
                </p>
              </div>
              <div className="flex h-3 w-full gap-[3px] overflow-hidden rounded-full">
                {websites
                  .filter((website) => website.monthlyTraffic > 0)
                  .map((website, index) => (
                    <div
                      key={website.id}
                      title={`${website.websiteName}: ${website.monthlyTraffic.toLocaleString()}`}
                      className="h-full min-w-[6px] rounded-full"
                      style={{
                        flexGrow: website.monthlyTraffic,
                        flexBasis: 0,
                        backgroundColor:
                          SEGMENT_COLORS[index % SEGMENT_COLORS.length],
                      }}
                    />
                  ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
                {websites
                  .filter((website) => website.monthlyTraffic > 0)
                  .slice(0, 8)
                  .map((website, index) => (
                    <span
                      key={website.id}
                      className="inline-flex items-center gap-1.5 text-[11px] text-[#bcd5c9]"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            SEGMENT_COLORS[index % SEGMENT_COLORS.length],
                        }}
                      />
                      <span className="max-w-[140px] truncate">
                        {website.websiteName}
                      </span>
                      <span className="tabular-nums text-[#8fb2a2]">
                        {percent(website.monthlyTraffic, totalTraffic).toFixed(
                          0,
                        )}
                        %
                      </span>
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Body: sidebar + main */}
      <div className="w-full px-5 pb-14 pt-8 sm:px-8 lg:px-12 lg:pt-10 2xl:px-16">
        {websites.length ? (
          <div className="grid w-full gap-6 xl:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[350px_minmax(0,1fr)]">
            {/* Sidebar */}
            <aside className="order-2 grid content-start gap-5 xl:order-1 xl:sticky xl:top-[92px] xl:self-start">
              {/* Review status */}
              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#203d33]">
                    Review status
                  </h3>
                  <span className="text-[11px] font-medium text-[#82918b]">
                    {totalWebsites} total
                  </span>
                </div>

                <div className="mt-4 flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full bg-[#eef2f0]">
                  {approvedWebsites > 0 && (
                    <div
                      className="h-full rounded-full bg-[#0e7a5a]"
                      style={{
                        width: `${percent(approvedWebsites, totalWebsites)}%`,
                      }}
                    />
                  )}
                  {pendingWebsites > 0 && (
                    <div
                      className="h-full rounded-full bg-[#e0a63a]"
                      style={{
                        width: `${percent(pendingWebsites, totalWebsites)}%`,
                      }}
                    />
                  )}
                  {otherWebsites > 0 && (
                    <div
                      className="h-full rounded-full bg-[#c9d3ce]"
                      style={{
                        width: `${percent(otherWebsites, totalWebsites)}%`,
                      }}
                    />
                  )}
                </div>

                <ul className="mt-4 grid gap-2.5 text-[12px]">
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#5f6f69]">
                      <span className="h-2 w-2 rounded-full bg-[#0e7a5a]" />
                      Approved
                    </span>
                    <span className="font-bold tabular-nums text-[#203d33]">
                      {approvedWebsites}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#5f6f69]">
                      <span className="h-2 w-2 rounded-full bg-[#e0a63a]" />
                      Under review
                    </span>
                    <span className="font-bold tabular-nums text-[#203d33]">
                      {pendingWebsites}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#5f6f69]">
                      <span className="h-2 w-2 rounded-full bg-[#c9d3ce]" />
                      Other
                    </span>
                    <span className="font-bold tabular-nums text-[#203d33]">
                      {otherWebsites}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Top websites */}
              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)]">
                <h3 className="text-[14px] font-bold text-[#203d33]">
                  Top websites by traffic
                </h3>
                <ol className="mt-4 grid gap-4">
                  {topSites.map((website) => (
                    <li key={website.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <Link
                          href={`/publisher/websites/${website.id}`}
                          className="truncate text-[12px] font-semibold text-[#40584e] hover:text-[#0e7a5a]"
                        >
                          {website.websiteName}
                        </Link>
                        <span className="shrink-0 text-[11px] font-bold tabular-nums text-[#203d33]">
                          {formatNumber(website.monthlyTraffic)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f0]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0e7a5a] to-[#4fc79a]"
                          style={{
                            width: `${Math.max(
                              percent(website.monthlyTraffic, maxTraffic),
                              3,
                            )}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Niches */}
              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)]">
                <h3 className="text-[14px] font-bold text-[#203d33]">
                  Your niches
                </h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {nicheCounts.map(([niche, count]) => (
                    <span
                      key={niche}
                      className="inline-flex items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] py-1 pl-3 pr-1.5 text-[11px] font-semibold text-[#28634d]"
                    >
                      <span className="max-w-[130px] truncate">{niche}</span>
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[10px] font-bold tabular-nums">
                        {count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <p className="flex items-start gap-2 px-1 text-[11px] leading-5 text-[#82918b]">
                <LayoutGrid size={14} className="mt-0.5 shrink-0" />
                Traffic and domain metrics are self-reported and not
                independently verified.
              </p>
            </aside>

            {/* Main */}
            <section className="order-1 min-w-0 xl:order-2">
              <div className="flex flex-wrap items-end gap-x-4 gap-y-4">
                {/* CSS-only view switch: inputs must precede their siblings */}
                <input
                  type="radio"
                  name="websites-view"
                  id="view-grid"
                  defaultChecked
                  className="peer/grid sr-only"
                />
                <input
                  type="radio"
                  name="websites-view"
                  id="view-table"
                  className="peer/table sr-only"
                />

                <div className="mr-auto">
                  <h2 className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[32px]">
                    My websites
                  </h2>
                  <p className="mt-1 text-[13px] leading-6 text-[#718078]">
                    {totalWebsites} website{totalWebsites === 1 ? "" : "s"} ·
                    manage publications, services and approval status.
                  </p>
                </div>

                <label
                  htmlFor="view-grid"
                  className="hidden min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#dcebe2] bg-white px-3.5 text-[12px] font-bold text-[#5f6f69] transition-colors hover:bg-[#f3f8f5] peer-checked/grid:border-[#0e7a5a] peer-checked/grid:bg-[#0e7a5a] peer-checked/grid:text-white peer-focus-visible/grid:ring-2 peer-focus-visible/grid:ring-[#0e7a5a]/40 md:inline-flex"
                >
                  <LayoutGrid size={15} />
                  Cards
                </label>
                <label
                  htmlFor="view-table"
                  className="hidden min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#dcebe2] bg-white px-3.5 text-[12px] font-bold text-[#5f6f69] transition-colors hover:bg-[#f3f8f5] peer-checked/table:border-[#0e7a5a] peer-checked/table:bg-[#0e7a5a] peer-checked/table:text-white peer-focus-visible/table:ring-2 peer-focus-visible/table:ring-[#0e7a5a]/40 md:inline-flex"
                >
                  <List size={15} />
                  Table
                </label>

                {/* Card grid (default; always used on mobile) */}
                <div className="mt-2 grid w-full grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3 peer-checked/table:md:hidden">
                  {websites.map((website, index) => {
                    const status = getStatusStyle(website.approvalStatus);
                    const accent =
                      SEGMENT_COLORS[index % SEGMENT_COLORS.length];

                    return (
                      <article
                        key={website.id}
                        className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#e0e7e3] bg-white shadow-[0_10px_30px_-24px_rgba(18,33,28,0.4)] transition-all hover:-translate-y-1 hover:border-[#bfd9cc] hover:shadow-[0_24px_50px_-28px_rgba(14,122,90,0.5)]"
                      >
                        <div
                          className="h-1.5 w-full"
                          style={{ backgroundColor: accent }}
                        />

                        <div className="flex flex-1 flex-col p-5 sm:p-6">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3.5">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a]">
                                {getInitials(website.websiteName)}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/publisher/websites/${website.id}`}
                                  className="block truncate text-[16px] font-bold tracking-[-0.3px] text-[#203d33] transition-colors hover:text-[#0e7a5a]"
                                >
                                  {website.websiteName}
                                </Link>
                                <a
                                  href={website.websiteUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-0.5 inline-flex max-w-full items-center gap-1 text-[12px] text-[#82918b] transition-colors hover:text-[#0e7a5a]"
                                >
                                  <span className="truncate">
                                    {website.websiteUrl}
                                  </span>
                                  <ExternalLink
                                    size={11}
                                    className="shrink-0"
                                  />
                                </a>
                              </div>
                            </div>

                            <Link
                              href={`/publisher/websites/${website.id}/edit`}
                              title="Edit website"
                              aria-label={`Edit ${website.websiteName}`}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e0e7e3] text-[#718078] transition-all hover:border-[#b8d5c8] hover:bg-[#eaf6f0] hover:text-[#0e7a5a]"
                            >
                              <Pencil size={14} />
                            </Link>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-bold ${status.className}`}
                            >
                              {status.icon}
                              {status.label}
                            </span>
                            <span className="rounded-full bg-[#f3f6f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#5f6f69]">
                              {website.websiteNiche}
                            </span>
                          </div>

                          {/* Traffic */}
                          <div className="mt-5 rounded-2xl bg-[#f6f9f7] p-4">
                            <div className="flex items-end justify-between gap-3">
                              <div>
                                <p className="text-[11px] font-semibold text-[#82918b]">
                                  Monthly traffic
                                </p>
                                <p className="mt-1 text-[24px] font-bold leading-none tracking-tight text-[#203d33] tabular-nums">
                                  {website.monthlyTraffic.toLocaleString()}
                                </p>
                              </div>
                              <span className="text-[11px] font-semibold tabular-nums text-[#28634d]">
                                {percent(
                                  website.monthlyTraffic,
                                  totalTraffic,
                                ).toFixed(0)}
                                % of total
                              </span>
                            </div>
                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e3ebe7]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(
                                    percent(website.monthlyTraffic, maxTraffic),
                                    3,
                                  )}%`,
                                  backgroundColor: accent,
                                }}
                              />
                            </div>
                          </div>

                          {/* Services */}
                          <div className="mt-5 flex-1">
                            <div className="mb-2 flex items-center justify-between">
                              <p className="text-[12px] font-bold text-[#203d33]">
                                Services
                                <span className="ml-1.5 font-semibold text-[#82918b]">
                                  {website.services.length}
                                </span>
                              </p>
                              <Link
                                href={`/publisher/websites/${website.id}/services`}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0e7a5a] hover:text-[#0a6149]"
                              >
                                Manage
                                <ArrowUpRight size={12} />
                              </Link>
                            </div>

                            {website.services.length ? (
                              <div className="flex flex-wrap gap-1.5">
                                {website.services.slice(0, 4).map((service) => (
                                  <Link
                                    key={service.id}
                                    href={`/publisher/websites/${website.id}/services/${service.id}`}
                                    className="max-w-[170px] truncate rounded-lg border border-[#dcebe2] bg-[#f3f8f5] px-2.5 py-1.5 text-[11px] font-semibold text-[#28634d] transition-colors hover:bg-[#eaf6f0]"
                                  >
                                    {service.serviceName}
                                  </Link>
                                ))}
                                {website.services.length > 4 && (
                                  <Link
                                    href={`/publisher/websites/${website.id}/services`}
                                    className="rounded-lg bg-[#f3f6f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#5f6f69] hover:text-[#0e7a5a]"
                                  >
                                    +{website.services.length - 4} more
                                  </Link>
                                )}
                              </div>
                            ) : (
                              <Link
                                href={`/publisher/websites/${website.id}/services/add`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#bfd9cc] px-3 py-2 text-[11px] font-bold text-[#0e7a5a] transition-colors hover:bg-[#eaf6f0]"
                              >
                                <Plus size={13} />
                                Add your first service
                              </Link>
                            )}
                          </div>

                          {/* Footer */}
                          <div className="mt-5 flex items-center justify-between border-t border-[#edf0ee] pt-4">
                            <span className="text-[11px] text-[#9aa59f]">
                              Added {website.createdAt.toLocaleDateString()}
                            </span>
                            <Link
                              href={`/publisher/websites/${website.id}`}
                              className="group/view inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0e7a5a] hover:text-[#0a6149]"
                            >
                              <Eye size={14} />
                              View website
                              <ArrowRight
                                size={13}
                                className="transition-transform group-hover/view:translate-x-0.5"
                              />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {/* Add card */}
                  <Link
                    href="/publisher/websites/add"
                    className="group flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-[#c5d9ce] bg-white/50 p-6 text-center transition-all hover:border-[#0e7a5a] hover:bg-white"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf6f0] text-[#0e7a5a] transition-transform group-hover:scale-110">
                      <Plus size={22} />
                    </span>
                    <span className="text-[14px] font-bold text-[#203d33]">
                      Add another website
                    </span>
                    <span className="max-w-[220px] text-[12px] leading-5 text-[#718078]">
                      List a new publication and offer your services to
                      advertisers.
                    </span>
                  </Link>
                </div>

                {/* Table view (desktop only) */}
                <div className="mt-2 hidden w-full overflow-hidden rounded-3xl border border-[#e0e7e3] bg-white shadow-[0_12px_35px_-28px_rgba(18,33,28,0.35)] peer-checked/table:md:block">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-[960px] border-collapse text-left">
                      <thead>
                        <tr className="bg-[#f6f9f7]">
                          {[
                            "Website",
                            "Niche",
                            "Monthly traffic",
                            "Services",
                            "Status",
                            "Added",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-4 py-4 text-[11px] font-bold text-[#82918b] first:px-6"
                            >
                              {heading}
                            </th>
                          ))}
                          <th className="px-4 py-4 text-right text-[11px] font-bold text-[#82918b]">
                            Actions
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {websites.map((website) => {
                          const status = getStatusStyle(website.approvalStatus);

                          return (
                            <tr
                              key={website.id}
                              className="group border-t border-[#edf0ee] transition-colors hover:bg-[#fbfdfc]"
                            >
                              <td className="px-6 py-4">
                                <div className="flex min-w-[240px] items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[12px] font-extrabold text-[#0e7a5a]">
                                    {getInitials(website.websiteName)}
                                  </div>
                                  <div className="min-w-0">
                                    <Link
                                      className="block truncate text-[13px] font-bold text-[#203d33] transition-colors hover:text-[#0e7a5a]"
                                      href={`/publisher/websites/${website.id}`}
                                    >
                                      {website.websiteName}
                                    </Link>
                                    <a
                                      className="mt-1 inline-flex max-w-[230px] items-center gap-1 truncate text-[11px] text-[#82918b] transition-colors hover:text-[#0e7a5a]"
                                      href={website.websiteUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <span className="truncate">
                                        {website.websiteUrl}
                                      </span>
                                      <ExternalLink
                                        size={11}
                                        className="shrink-0"
                                      />
                                    </a>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-4">
                                <span className="inline-flex max-w-[160px] items-center rounded-lg bg-[#f3f6f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#5f6f69]">
                                  {website.websiteNiche}
                                </span>
                              </td>

                              <td className="px-4 py-4">
                                <div className="min-w-[130px]">
                                  <span className="text-[13px] font-bold tabular-nums text-[#203d33]">
                                    {website.monthlyTraffic.toLocaleString()}
                                  </span>
                                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#e9efec]">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-[#0e7a5a] to-[#4fc79a]"
                                      style={{
                                        width: `${Math.max(
                                          percent(
                                            website.monthlyTraffic,
                                            maxTraffic,
                                          ),
                                          3,
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-4">
                                {website.services.length ? (
                                  <details className="group/services relative">
                                    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-[#dcebe2] bg-[#f3f8f5] px-2.5 py-1.5 text-[11px] font-bold text-[#28634d] transition-colors hover:bg-[#eaf6f0] [&::-webkit-details-marker]:hidden">
                                      {website.services.length} service
                                      {website.services.length === 1 ? "" : "s"}
                                      <ChevronDown
                                        size={13}
                                        className="transition-transform group-open/services:rotate-180"
                                      />
                                    </summary>
                                    <div className="absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-[#e0e7e3] bg-white p-3 shadow-[0_18px_40px_-16px_rgba(18,33,28,0.35)]">
                                      <p className="mb-2 px-1 text-[11px] font-bold text-[#82918b]">
                                        Listed services
                                      </p>
                                      <ul className="grid gap-1">
                                        {website.services.map((service) => (
                                          <li key={service.id}>
                                            <Link
                                              href={`/publisher/websites/${website.id}/services/${service.id}`}
                                              className="block rounded-lg px-2 py-1.5 text-[12px] font-medium text-[#40584e] transition-colors hover:bg-[#f3f8f5] hover:text-[#0e7a5a]"
                                            >
                                              {service.serviceName}
                                            </Link>
                                          </li>
                                        ))}
                                      </ul>
                                      <Link
                                        className="mt-2 flex items-center justify-between border-t border-[#edf0ee] px-1 pt-2 text-[11px] font-bold text-[#0e7a5a] hover:text-[#0a6149]"
                                        href={`/publisher/websites/${website.id}/services`}
                                      >
                                        Manage services
                                        <ArrowUpRight size={13} />
                                      </Link>
                                    </div>
                                  </details>
                                ) : (
                                  <Link
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0e7a5a] hover:text-[#0a6149]"
                                    href={`/publisher/websites/${website.id}/services/add`}
                                  >
                                    <Plus size={13} />
                                    Add service
                                  </Link>
                                )}
                              </td>

                              <td className="px-4 py-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-bold ${status.className}`}
                                >
                                  {status.icon}
                                  {status.label}
                                </span>
                              </td>

                              <td className="whitespace-nowrap px-4 py-4 text-[12px] font-medium text-[#82918b]">
                                {website.createdAt.toLocaleDateString()}
                              </td>

                              <td className="px-4 py-4">
                                <div className="flex items-center justify-end gap-2">
                                  <Link
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e0e7e3] bg-white text-[#718078] transition-all hover:border-[#b8d5c8] hover:bg-[#eaf6f0] hover:text-[#0e7a5a]"
                                    href={`/publisher/websites/${website.id}/services`}
                                    title="Manage services"
                                    aria-label={`Manage services for ${website.websiteName}`}
                                  >
                                    <Settings2 size={14} />
                                  </Link>
                                  <Link
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e0e7e3] bg-white text-[#718078] transition-all hover:border-[#b8d5c8] hover:bg-[#eaf6f0] hover:text-[#0e7a5a]"
                                    href={`/publisher/websites/${website.id}/edit`}
                                    title="Edit website"
                                    aria-label={`Edit ${website.websiteName}`}
                                  >
                                    <Pencil size={14} />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* Empty state */
          <div className="relative isolate w-full overflow-hidden rounded-[32px] border border-dashed border-[#c5d9ce] bg-white px-6 py-16 text-center sm:px-10 sm:py-24">
            <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full bg-[#eaf6f0] blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-12 -z-10 h-64 w-64 rounded-full bg-[#f0f7f3] blur-3xl" />

            <div className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-[26px] border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a] shadow-[0_14px_34px_-20px_rgba(14,122,90,0.5)]">
              <Globe2 size={36} strokeWidth={1.5} />
            </div>

            <div className="mx-auto mt-7 max-w-[480px]">
              <h3 className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[34px]">
                Your first website starts here.
              </h3>
              <p className="mt-3 text-[14px] leading-7 text-[#718078]">
                Add your publication to LinkLedger and start showing your
                publishing opportunities to advertisers.
              </p>

              <Link
                href="/publisher/websites/add"
                className="group mt-8 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#0e7a5a] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_-10px_rgba(14,122,90,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#0a6149]"
              >
                <Plus size={18} />
                Add your first website
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>

            <div className="mx-auto mt-12 grid max-w-[640px] grid-cols-1 gap-4 border-t border-[#edf0ee] pt-8 text-left sm:grid-cols-3">
              {[
                { icon: Globe2, text: "1. List your website" },
                { icon: Layers3, text: "2. Add publishing services" },
                { icon: ShieldCheck, text: "3. Submit for review" },
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-2.5 sm:flex-col sm:text-center"
                >
                  <Icon size={19} className="shrink-0 text-[#0e7a5a]" />
                  <span className="text-[12px] font-medium text-[#718078]">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-5 text-[#82918b]">
            Traffic and domain metrics are self-reported and not independently
            verified.
          </p>
          <p className="text-[11px] font-medium text-[#a0aaa5]">
            LinkLedger publisher workspace
          </p>
        </div>
      </div>
    </main>
  );
}