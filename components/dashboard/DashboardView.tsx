import Link from "next/link";
import { Fragment } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Globe2,
  LogOut,
  Search,
  UserRound,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Clock3,
  Layers3,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { logoutAction } from "@/lib/auth-actions";
import type { AuthenticatedUser } from "@/lib/auth";
import { AdvertiserAccountMenu } from "@/components/advertiser/AdvertiserAccountMenu";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { GoogleSearchConsoleCard } from "@/components/publisher/GoogleSearchConsoleCard";
import { BingWebmasterCard } from "@/components/publisher/BingWebmasterCard";
import { PublisherOrdersChart } from "@/components/dashboard/PublisherOrdersChart";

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

type AdvertiserWebsite = {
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

type GoogleSearchConsoleStatus = {
  connected: boolean;
  lastSyncedAt: string | null;
  status?: string;
};

type BingWebmasterStatus = {
  connected: boolean;
  lastSyncedAt: string | null;
};

type WorkspaceAction = {
  href: string;
  title: string;
  description: string;
  cta: string;
  icon: LucideIcon;
};

type Step = {
  title: string;
  description: string;
  href?: string;
};

const PUBLISHER_ACTIONS: WorkspaceAction[] = [
  {
    href: "/publisher/websites",
    title: "My websites",
    description:
      "Add the sites you publish on, keep their details current, and get them in front of advertisers.",
    cta: "Manage websites",
    icon: Globe2,
  },
  {
    href: "/publisher/onboarding",
    title: "Edit profile",
    description:
      "Keep your publisher profile and business details up to date.",
    cta: "Update profile",
    icon: UserRound,
  },
];

const ADVERTISER_ACTIONS: WorkspaceAction[] = [
  {
    href: "/advertiser/marketplace",
    title: "Browse marketplace",
    description:
      "Discover publishers, filter by what matters to you, and find the right sites for your content.",
    cta: "Browse marketplace",
    icon: Search,
  },
  {
    href: "/advertiser/orders",
    title: "My orders",
    description:
      "Follow every sponsored content order from request to delivery.",
    cta: "View orders",
    icon: ClipboardList,
  },
];

const PUBLISHER_STEPS: Step[] = [
  {
    title: "Add your website",
    description: "List the sites you want advertisers to find.",
    href: "/publisher/websites",
  },
  {
    title: "Complete your profile",
    description: "Business details help advertisers trust your listings.",
    href: "/publisher/onboarding",
  },
  {
    title: "Fulfil orders",
    description:
      "Sponsored content orders will show up in your workspace.",
  },
];

const ADVERTISER_STEPS: Step[] = [
  {
    title: "Discover publishers",
    description: "Filter the marketplace to find sites in your niche.",
    href: "/advertiser/marketplace",
  },
  {
    title: "Compare websites",
    description: "Review each site's details before you decide.",
    href: "/advertiser/marketplace",
  },
  {
    title: "Place and track orders",
    description:
      "Keep every sponsored content order in one place.",
    href: "/advertiser/orders",
  },
];

const MOTIF_PATHS = [
  "M40 250 C120 250 120 150 200 150",
  "M200 150 C280 150 280 70 360 70",
  "M200 150 C280 150 300 240 380 240",
  "M360 70 L440 110",
  "M380 240 L450 190",
];

const MOTIF_NODES = [
  { x: 40, y: 250 },
  { x: 360, y: 70 },
  { x: 380, y: 240 },
  { x: 440, y: 110 },
  { x: 450, y: 190 },
];

function LedgerMotif({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 320"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g
        className="ll-lines"
        stroke="#34d399"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        {MOTIF_PATHS.map((d) => (
          <path key={d} d={d} pathLength={1} />
        ))}
      </g>

      {MOTIF_NODES.map((n, i) => (
        <g
          key={`${n.x}-${n.y}`}
          className="ll-node"
          style={{ animationDelay: `${0.5 + i * 0.18}s` }}
        >
          <rect
            x={n.x - 15}
            y={n.y - 15}
            width="30"
            height="30"
            rx="9"
            fill="#0f3f31"
            stroke="#34d399"
            strokeWidth="1.5"
          />
          <path
            d={`M${n.x - 6} ${n.y - 3} H${n.x + 6} M${n.x - 6} ${n.y + 4} H${n.x + 2}`}
            stroke="#a7f3d0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      ))}

      <g className="ll-node" style={{ animationDelay: "0.3s" }}>
        <rect
          x="176"
          y="126"
          width="48"
          height="48"
          rx="14"
          fill="#0e7a5a"
        />
        <rect
          x="176"
          y="126"
          width="48"
          height="48"
          rx="14"
          stroke="#6ee7b7"
          strokeWidth="1.5"
        />
        <path
          d="M192 158 L208 142 M200 142 H208 V150"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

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
    notation: value >= 1000000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function getSparklinePoints(values: number[], width = 240, height = 72) {
  if (!values.length) return "";
  const max = Math.max(...values, 1);
  const min = 0;
  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / (max - min)) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function reportRecordEntries(row: Record<string, unknown>) {
  return Object.entries(row)
    .filter(([, value]) => value !== null && value !== undefined)
    .slice(0, 5)
    .map(([key, value]) => [key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()), String(value)] as [string, string]);
}

export function DashboardView({
  user,
  googleSearchConsole,
  bingWebmaster,
  advertiserWebsites,
  publisherOrdersReport,
}: {
  user: AuthenticatedUser;
  googleSearchConsole?: GoogleSearchConsoleStatus;
  bingWebmaster?: BingWebmasterStatus;
  advertiserWebsites?: AdvertiserWebsite[];
  publisherOrdersReport?: {
    totalOrders: number;
    monthlyData: {
      month: string;
      orderCount: number;
      earnings: { currency: string; amountMinor: number }[];
    }[];
  };
}) {
  const roleName = user.role === "ADVERTISER" ? "Advertiser" : "Publisher";
  const firstName = user.fullName.split(" ")[0];

  const isPublisher = user.role === "PUBLISHER";
  const isAdvertiser = user.role === "ADVERTISER";

  const actions = isPublisher ? PUBLISHER_ACTIONS : ADVERTISER_ACTIONS;
  const steps = isPublisher ? PUBLISHER_STEPS : ADVERTISER_STEPS;

  const [featured, ...secondary] = actions;
  const FeaturedIcon = featured.icon;

  const heroLine = isPublisher
    ? "List your sites and start receiving sponsored content orders."
    : "Find the right publishers and keep every order in one place.";

  const advertiserTotalTraffic =
    advertiserWebsites?.reduce(
      (total, website) => total + website.monthlyTraffic,
      0,
    ) ?? 0;

  const advertiserTotalServices =
    advertiserWebsites?.reduce(
      (total, website) => total + website.services.length,
      0,
    ) ?? 0;

  const connectedMetrics =
    advertiserWebsites?.filter(
      (website) => website.searchConsoleMetric !== null,
    ).length ?? 0;

  const heroStats = isAdvertiser
    ? [
        {
          label: "Available websites",
          value: String(advertiserWebsites?.length ?? 0),
          hint: "Approved publisher listings",
          icon: <Globe2 size={18} />,
        },
        {
          label: "Connected metrics",
          value: String(connectedMetrics),
          hint: "Search Console data shared",
          icon: <CheckCircle2 size={18} />,
        },
        {
          label: "Total services",
          value: String(advertiserTotalServices),
          hint: "Across available websites",
          icon: <Layers3 size={18} />,
        },
        {
          label: "Monthly traffic",
          value: formatNumber(advertiserTotalTraffic),
          hint: "Self-reported visits",
          icon: <Clock3 size={18} />,
        },
      ]
    : [];

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .ll-lines path {
            stroke-dasharray: 1;
            stroke-dashoffset: 1;
            animation: ll-draw 1.8s cubic-bezier(0.65, 0, 0.35, 1) 0.2s forwards;
          }

          .ll-node {
            opacity: 0;
            transform-box: fill-box;
            transform-origin: center;
            animation: ll-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          }

          @keyframes ll-draw {
            to { stroke-dashoffset: 0; }
          }

          @keyframes ll-pop {
            from { opacity: 0; transform: scale(0.6); }
            to { opacity: 1; transform: scale(1); }
          }
        }
      `}</style>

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
            {isPublisher ? (
              <PublisherAccountMenu />
            ) : isAdvertiser ? (
              <AdvertiserAccountMenu />
            ) : (
              <>
                <span className="hidden text-xs font-medium text-[#5f6f69] sm:block">
                  {user.email}
                </span>
                <form action={logoutAction}>
                  <button
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#e0e7e3] bg-white px-3.5 text-xs font-bold text-[#203d33] transition-all hover:border-[#b8d5c8] hover:bg-[#f3f8f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]"
                    type="submit"
                    title="Sign out"
                  >
                    <LogOut size={16} />
                    <span>Sign out</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate w-full overflow-hidden bg-[#08241c] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.07)_1px,transparent_0)] bg-[length:24px_24px]" />
        <div className="pointer-events-none absolute -right-24 -top-44 -z-10 h-[480px] w-[480px] rounded-full bg-[#1aa57a]/25 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-52 left-[20%] -z-10 h-[360px] w-[560px] rounded-full bg-[#0e7a5a]/30 blur-[110px]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#8de0b9]/40 to-transparent" />

        <div className="relative w-full px-5 pb-9 pt-10 sm:px-8 lg:px-12 lg:pb-11 lg:pt-14 2xl:px-16">
          <LedgerMotif className="pointer-events-none absolute right-8 top-1/2 hidden h-[90%] max-h-[340px] -translate-y-1/2 opacity-60 lg:block 2xl:right-24" />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-[760px]">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 backdrop-blur">
                <Sparkles size={13} className="text-[#8de0b9]" />
                <span className="text-[12px] font-semibold text-[#d6eee2]">
                  {roleName} workspace
                </span>
              </div>

              <h1 className="text-[38px] font-bold leading-[1.06] tracking-[-1.8px] sm:text-[50px] lg:text-[60px] 2xl:text-[68px]">
                Welcome,
                <br />
                <span className="bg-gradient-to-r from-[#8de0b9] via-[#b5f0d3] to-[#e8f8a8] bg-clip-text text-transparent">
                  {firstName}.
                </span>
              </h1>

              <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-[#bcd5c9] sm:text-[16px]">
                {heroLine}
              </p>
            </div>

            <div className="relative flex flex-wrap items-center gap-3">
              <Link
                href={featured.href}
                className="group inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[14px] font-bold !text-black shadow-xl shadow-black/20 transition-all hover:-translate-y-0.5 hover:bg-[#eaf6f0]"
              >
                <FeaturedIcon size={17} />
                {featured.cta}
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <span className="inline-flex items-center gap-2 px-1 text-[12px] font-medium text-[#bcd5c9]">
                <ShieldCheck size={16} className="text-[#8de0b9]" />
                Secure {roleName.toLowerCase()} workspace
              </span>
            </div>
          </div>

          {/* Advertiser overview stats */}
          {isAdvertiser && (
            <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-4">
              {heroStats.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#0b2f25]/90 p-5 backdrop-blur-sm lg:p-6"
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
                  <p className="mt-2 text-[12px] text-[#9cbdae]">
                    {stat.hint}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Dashboard body */}
      <div className="w-full px-5 pb-14 pt-8 sm:px-8 lg:px-12 lg:pt-10 2xl:px-16">
        {/* Workspace actions */}
        {isPublisher && (
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[32px]">
                  Your workspace
                </h2>
                <p className="mt-1 text-[13px] leading-6 text-[#718078]">
                  Manage your LinkLedger account and get started.
                </p>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 text-[11px] font-bold text-[#28634d]">
                <span className="h-2 w-2 rounded-full bg-[#0e7a5a]" />
                {roleName} account
              </span>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {/* Featured action */}
              <Link
                href={featured.href}
                className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-[#0e7a5a] bg-[#0e7a5a] p-6 !text-white shadow-[0_16px_36px_-24px_rgba(14,122,90,0.65)] transition-all hover:-translate-y-1 hover:bg-[#0a6149] hover:shadow-[0_24px_50px_-28px_rgba(14,122,90,0.6)] lg:col-span-2 sm:p-8"
              >
                <FeaturedIcon
                  size={190}
                  strokeWidth={1}
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 -right-8 text-white/10 transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-3"
                />

                <div className="relative flex items-start justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-white/15 text-white">
                    <FeaturedIcon size={22} />
                  </span>

                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white transition-colors group-hover:bg-white group-hover:text-[#0e7a5a]">
                    <ArrowUpRight size={18} />
                  </span>
                </div>

                <div className="relative mt-10">
                  <span className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#b9f0d5]">
                    <Sparkles size={12} />
                    Recommended action
                  </span>

                  <h3 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                    {featured.title}
                  </h3>

                  <p className="mt-2 max-w-sm text-[14px] leading-6 text-emerald-50/80">
                    {featured.description}
                  </p>

                  <span className="mt-5 inline-flex items-center gap-2 text-[13px] font-bold text-white">
                    {featured.cta}
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </span>
                </div>
              </Link>

              {/* Secondary actions */}
              {secondary.map((action) => {
                const Icon = action.icon;

                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex min-h-[260px] flex-col justify-between rounded-3xl border border-[#e0e7e3] bg-white p-6 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)] transition-all hover:-translate-y-1 hover:border-[#bfd9cc] hover:shadow-[0_24px_50px_-28px_rgba(14,122,90,0.5)] sm:p-8"
                  >
                    <div className="flex items-start justify-between">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a] transition-all group-hover:bg-[#0e7a5a] group-hover:text-white">
                        <Icon size={22} />
                      </span>

                      <span className="grid h-9 w-9 place-items-center rounded-full border border-[#e0e7e3] text-[#82918b] transition-all group-hover:border-[#b8d5c8] group-hover:bg-[#eaf6f0] group-hover:text-[#0e7a5a]">
                        <ArrowUpRight size={17} />
                      </span>
                    </div>

                    <div className="mt-10">
                      <h3 className="text-[20px] font-bold tracking-tight text-[#203d33]">
                        {action.title}
                      </h3>

                      <p className="mt-2 text-[13px] leading-6 text-[#718078]">
                        {action.description}
                      </p>

                      <span className="mt-5 inline-flex items-center gap-2 text-[12px] font-bold text-[#0e7a5a]">
                        {action.cta}
                        <ArrowRight
                          size={14}
                          className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {isPublisher && publisherOrdersReport && (
          <div className="mt-8">
            <PublisherOrdersChart {...publisherOrdersReport} />
          </div>
        )}

        {/* Publisher Google Search Console */}
        {isPublisher && googleSearchConsole && (
          <div className="mt-8">
            <GoogleSearchConsoleCard {...googleSearchConsole} />
          </div>
        )}

        {/* Publisher Bing Webmaster */}
        {isPublisher && bingWebmaster && (
          <div className="mt-8">
            <BingWebmasterCard {...bingWebmaster} />
          </div>
        )}

        {/* Advertiser available websites */}
        {isAdvertiser && advertiserWebsites && (
          <section className="mt-12" aria-labelledby="available-websites-heading">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0e7a5a]">
                  <Globe2 size={13} />
                  Publisher network
                </div>

                <h2
                  id="available-websites-heading"
                  className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[32px]"
                >
                  Available websites
                </h2>

                <p className="mt-1 text-[13px] leading-6 text-[#718078]">
                  Approved publisher listings and their latest Search Console performance.
                </p>
              </div>

              <span className="rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 text-[11px] font-bold text-[#28634d]">
                {advertiserWebsites.length}{" "}
                {advertiserWebsites.length === 1 ? "website" : "websites"}
              </span>
            </div>

            {advertiserWebsites.length ? (
              <div className="overflow-hidden rounded-xl border border-[#dfe5e1] bg-white shadow-[0_8px_28px_-24px_rgba(18,33,28,0.35)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7ece9] bg-[#fbfcfb] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-[#5f6f69]">
                    <span className="font-semibold text-[#203d33]">Website performance</span>
                    <span className="text-[#a0aaa5]">·</span>
                    <span>One row per website</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff6e8] px-2 py-1 font-semibold text-[#94621b]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#d99a35]" /> Publisher-submitted · self-claimed
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf6f0] px-2 py-1 font-semibold text-[#0a6149]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0e7a5a]" /> Google Search Console
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1fb] px-2 py-1 font-semibold text-[#4f63a5]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6579bd]" /> Microsoft Bing Webmaster
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-[#82918b]">
                    Scroll horizontally to view all metrics
                  </span>
                </div>

                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[2250px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#f0f4f1] text-[9px] font-extrabold uppercase tracking-[0.06em] text-[#52645d]">
                        <th rowSpan={2} className="sticky left-0 z-30 w-[250px] border-b border-r border-[#dfe7e2] bg-[#f0f4f1] px-4 py-2.5 text-left align-middle">Website</th>
                        <th rowSpan={2} className="w-[105px] border-b border-r border-[#dfe7e2] px-3 py-2.5 text-center align-middle">Listing status</th>
                        <th colSpan={6} className="border-b border-r border-[#eadfc9] bg-[#fff8ed] px-3 py-2.5 text-center text-[#94621b]">Publisher-submitted details · self-claimed</th>
                        <th colSpan={6} className="border-b border-r border-[#e4eae6] px-3 py-2.5 text-center">External SEO metrics</th>
                        <th colSpan={4} className="border-b border-r border-[#cfe6d9] bg-[#f0f8f3] px-3 py-2.5 text-center text-[#0a6149]">Google Search Console</th>
                        <th colSpan={4} className="border-b border-r border-[#dfe3f0] bg-[#f3f5fc] px-3 py-2.5 text-center text-[#4f63a5]">Microsoft Bing Webmaster</th>
                        <th rowSpan={2} className="w-[150px] border-b border-[#dfe7e2] px-3 py-2.5 text-center align-middle">Reports</th>
                      </tr>
                      <tr className="bg-[#f7f9f8] text-[10px] font-bold text-[#52645d]">
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-center">Language</th>
                        <th className="w-[125px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-center">Target country</th>
                        <th className="w-[115px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-right">Monthly traffic</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-right">DR</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-right">DA</th>
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#fffaf2] px-3 py-3 text-center">Active services</th>
                        <th className="w-[125px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">Ahrefs organic traffic</th>
                        <th className="w-[100px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">AI citations</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">DR v4</th>
                        <th className="w-[100px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">Authority score</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">Trust Flow</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] px-3 py-3 text-right">Top 10</th>
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#f7fbf8] px-3 py-3 text-right">Clicks</th>
                        <th className="w-[115px] border-b border-r border-[#e4eae6] bg-[#f7fbf8] px-3 py-3 text-right">Impressions</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] bg-[#f7fbf8] px-3 py-3 text-right">CTR</th>
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#f7fbf8] px-3 py-3 text-right">Avg. position</th>
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#f8f9fd] px-3 py-3 text-right">Clicks</th>
                        <th className="w-[115px] border-b border-r border-[#e4eae6] bg-[#f8f9fd] px-3 py-3 text-right">Impressions</th>
                        <th className="w-[85px] border-b border-r border-[#e4eae6] bg-[#f8f9fd] px-3 py-3 text-right">CTR</th>
                        <th className="w-[105px] border-b border-r border-[#e4eae6] bg-[#f8f9fd] px-3 py-3 text-right">Avg. position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {advertiserWebsites.map((website) => {
                        const metric = website.searchConsoleMetric;
                        const bingMetric = website.bingWebmasterMetric;
                        const percent = (value: number) =>
                          new Intl.NumberFormat(undefined, {
                            style: "percent",
                            maximumFractionDigits: 1,
                          }).format(value);
                        const valueClass = "px-3 py-3 text-right text-[11px] font-semibold tabular-nums text-[#203d33]";

                        return (
                          <Fragment key={website.id}>
                            <tr className="group border-b border-[#edf0ee] text-[11px] transition-colors odd:bg-white even:bg-[#fbfcfb] hover:bg-[#f1f8f4]">
                              <td className="sticky left-0 z-10 border-r border-[#e7ece9] bg-inherit px-4 py-3">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#dcebe2] bg-[#f0f7f3] text-[11px] font-extrabold text-[#0e7a5a]">
                                    {getInitials(website.websiteName)}
                                  </div>
                                  <div className="min-w-0">
                                    <a
                                      href={website.websiteUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block max-w-[175px] truncate text-[12px] font-bold text-[#203d33] hover:text-[#0e7a5a]"
                                      title={website.websiteUrl}
                                    >
                                      {website.websiteName}
                                    </a>
                                    <p className="mt-0.5 max-w-[175px] truncate text-[10px] text-[#82918b]" title={website.websiteDescription}>
                                      {website.websiteNiche || website.websiteDescription || website.websiteUrl}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="border-r border-[#edf0ee] px-3 py-3 text-center">
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#eaf6f0] px-2 py-1 text-[9px] font-bold text-[#0a6149]">
                                  <CheckCircle2 size={11} /> Approved
                                </span>
                              </td>
                              <td className="border-r border-[#edf0ee] bg-[#fffdf8] px-3 py-3 text-center text-[11px] font-medium text-[#52645d]">{website.websiteLanguage || "—"}<span className="mt-1 block text-[8px] font-medium text-[#b18445]">Publisher</span></td>
                              <td className="border-r border-[#edf0ee] bg-[#fffdf8] px-3 py-3 text-center text-[11px] font-medium text-[#52645d]">{website.targetAudienceCountry || "—"}<span className="mt-1 block text-[8px] font-medium text-[#b18445]">Publisher</span></td>
                              <td className={`${valueClass} bg-[#fffdf8]`}>{formatNumber(website.monthlyTraffic)}<span className="mt-1 block text-right text-[8px] font-medium text-[#b18445]">Self-claimed</span></td>
                              <td className={`${valueClass} bg-[#fffdf8]`}>{website.domainRating ?? "—"}<span className="mt-1 block text-right text-[8px] font-medium text-[#b18445]">Self-claimed</span></td>
                              <td className={`${valueClass} bg-[#fffdf8]`}>{website.domainAuthority ?? "—"}<span className="mt-1 block text-right text-[8px] font-medium text-[#b18445]">Self-claimed</span></td>
                              <td className="border-r border-[#edf0ee] bg-[#fffdf8] px-3 py-3 text-center"><span className="inline-flex min-w-7 items-center justify-center rounded-md bg-[#f0f7f3] px-2 py-1 text-[10px] font-bold text-[#0e7a5a]">{website.services.length}</span><span className="mt-1 block text-[8px] font-medium text-[#82918b]">On LinkLedger</span></td>
                              <td className={valueClass}>—</td>
                              <td className={valueClass}>—</td>
                              <td className={valueClass}>—</td>
                              <td className={valueClass}>—</td>
                              <td className={valueClass}>—</td>
                              <td className={valueClass}>—</td>
                              <td className={`${valueClass} bg-[#fbfdfb]`}>{metric ? formatNumber(metric.clicks) : "—"}</td>
                              <td className={`${valueClass} bg-[#fbfdfb]`}>{metric ? formatNumber(metric.impressions) : "—"}</td>
                              <td className={`${valueClass} bg-[#fbfdfb]`}>{metric ? percent(metric.clickThroughRate) : "—"}</td>
                              <td className={`${valueClass} bg-[#fbfdfb]`}>{metric ? metric.averagePosition.toFixed(1) : "—"}</td>
                              <td className={`${valueClass} bg-[#fafbff]`}>{bingMetric ? formatNumber(bingMetric.clicks) : "—"}</td>
                              <td className={`${valueClass} bg-[#fafbff]`}>{bingMetric ? formatNumber(bingMetric.impressions) : "—"}</td>
                              <td className={`${valueClass} bg-[#fafbff]`}>{bingMetric ? percent(bingMetric.clickThroughRate) : "—"}</td>
                              <td className={`${valueClass} bg-[#fafbff]`}>{bingMetric ? bingMetric.averagePosition.toFixed(1) : "—"}</td>
                              <td className="px-3 py-3 text-center">
                                <a
                                  href="/advertiser/marketplace"
                                  className="inline-flex items-center gap-1 rounded-md bg-[#f09a19] px-3 py-2 text-[10px] font-bold text-white transition-colors hover:bg-[#dc8610]"
                                >
                                  See offers <ArrowUpRight size={12} />
                                </a>
                              </td>
                            </tr>

                            <tr className="border-b border-[#e7ece9] bg-[#fcfdfc]">
                              <td colSpan={23} className="px-4 py-2.5">
                                <details className="group/details">
                                  <summary className="flex cursor-pointer list-none items-center gap-2 text-[10px] font-semibold text-[#0e7a5a] marker:hidden">
                                    <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#dcebe2] bg-white transition-transform group-open/details:rotate-90">
                                      <ArrowRight size={11} />
                                    </span>
                                    View Google & Bing detailed reports
                                    <span className="font-normal text-[#9aa59f]">
                                      · Google {metric ? "connected" : "not connected"} · Bing {bingMetric ? "connected" : "not connected"}
                                    </span>
                                  </summary>

                                  <div className="mt-3 grid gap-3 xl:grid-cols-2">
                                    <div className="rounded-lg border border-[#dcebe2] bg-white p-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-[11px] font-bold text-[#203d33]">Google Search Console</h4>
                                        <span className={`text-[9px] font-semibold ${metric ? "text-[#0e7a5a]" : "text-[#82918b]"}`}>
                                          {metric ? `Synced ${metric.lastSyncedAt.toLocaleDateString()}` : "Not connected"}
                                        </span>
                                      </div>
                                      {metric ? (
                                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Daily trend · last 28 days</p>
                                            {metric.dailyTrend.length ? (
                                              <>
                                                <svg viewBox="0 0 240 64" role="img" aria-label="Google clicks and impressions daily trend" className="mt-2 h-16 w-full">
                                                  <polyline fill="none" stroke="#a8d9c3" strokeWidth="2" points={getSparklinePoints(metric.dailyTrend.map((point) => point.impressions), 240, 64)} />
                                                  <polyline fill="none" stroke="#0e7a5a" strokeWidth="2.5" points={getSparklinePoints(metric.dailyTrend.map((point) => point.clicks), 240, 64)} />
                                                </svg>
                                                <p className="mt-1 text-[9px] text-[#82918b]">Clicks and impressions trend</p>
                                              </>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No daily trend data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Top search queries</p>
                                            {metric.topQueries.length ? (
                                              <div className="mt-2 space-y-1.5">
                                                {metric.topQueries.slice(0, 5).map((row) => (
                                                  <div key={row.name} className="flex items-center justify-between gap-3 text-[9px]">
                                                    <span className="truncate text-[#52645d]" title={row.name}>{row.name}</span>
                                                    <span className="shrink-0 font-semibold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span>
                                                  </div>
                                                ))}
                                              </div>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No query data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Top pages</p>
                                            {metric.topPages.length ? (
                                              <div className="mt-2 space-y-1.5">
                                                {metric.topPages.slice(0, 5).map((row) => (
                                                  <a key={row.name} href={row.name} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 text-[9px] hover:text-[#0e7a5a]">
                                                    <span className="truncate text-[#52645d]" title={row.name}>{row.name}</span>
                                                    <span className="shrink-0 font-semibold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span>
                                                  </a>
                                                ))}
                                              </div>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No page data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Countries</p>
                                            {metric.countries.length ? (
                                              <div className="mt-2 space-y-1.5">
                                                {metric.countries.slice(0, 5).map((row) => (
                                                  <div key={row.name} className="flex items-center justify-between gap-3 text-[9px]">
                                                    <span className="uppercase text-[#52645d]">{row.name}</span>
                                                    <span className="font-semibold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span>
                                                  </div>
                                                ))}
                                              </div>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No country data returned.</p>}
                                          </div>
                                        </div>
                                      ) : <p className="mt-2 text-[10px] text-[#82918b]">This publisher has not shared Google Search Console data.</p>}
                                    </div>

                                    <div className="rounded-lg border border-[#dfe3f0] bg-white p-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-[11px] font-bold text-[#203d33]">Microsoft Bing Webmaster</h4>
                                        <span className={`text-[9px] font-semibold ${bingMetric ? "text-[#4f63a5]" : "text-[#82918b]"}`}>
                                          {bingMetric ? `Synced ${bingMetric.lastSyncedAt.toLocaleDateString()}` : "Not connected"}
                                        </span>
                                      </div>
                                      {bingMetric ? (
                                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Daily trend · last 28 days</p>
                                            {bingMetric.dailyTrend.length ? (
                                              <svg viewBox="0 0 240 64" role="img" aria-label="Bing clicks and impressions daily trend" className="mt-2 h-16 w-full">
                                                <polyline fill="none" stroke="#aab6e3" strokeWidth="2" points={getSparklinePoints(bingMetric.dailyTrend.map((point) => point.impressions), 240, 64)} />
                                                <polyline fill="none" stroke="#4f63a5" strokeWidth="2.5" points={getSparklinePoints(bingMetric.dailyTrend.map((point) => point.clicks), 240, 64)} />
                                              </svg>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No daily trend data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Top Bing queries</p>
                                            {bingMetric.topQueries.length ? (
                                              <div className="mt-2 space-y-1.5">
                                                {bingMetric.topQueries.slice(0, 5).map((row) => (
                                                  <div key={row.name} className="flex items-center justify-between gap-3 text-[9px]">
                                                    <span className="truncate text-[#52645d]" title={row.name}>{row.name}</span>
                                                    <span className="shrink-0 font-semibold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span>
                                                  </div>
                                                ))}
                                              </div>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No query data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Top Bing pages</p>
                                            {bingMetric.topPages.length ? (
                                              <div className="mt-2 space-y-1.5">
                                                {bingMetric.topPages.slice(0, 5).map((row) => (
                                                  <div key={row.name} className="flex items-center justify-between gap-3 text-[9px]">
                                                    <span className="truncate text-[#52645d]" title={row.name}>{row.name}</span>
                                                    <span className="shrink-0 font-semibold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span>
                                                  </div>
                                                ))}
                                              </div>
                                            ) : <p className="mt-2 text-[10px] text-[#9aa59f]">No page data returned.</p>}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-bold text-[#52645d]">Crawl & link reports</p>
                                            <div className="mt-2 flex flex-wrap gap-2 text-[9px]">
                                              <span className="rounded bg-[#f5f6fb] px-2 py-1 text-[#4f63a5]">Crawl stats: {bingMetric.crawlStats.length}</span>
                                              <span className="rounded bg-[#f5f6fb] px-2 py-1 text-[#4f63a5]">Crawl issues: {bingMetric.crawlIssues.length}</span>
                                              <span className="rounded bg-[#f5f6fb] px-2 py-1 text-[#4f63a5]">Inbound links: {bingMetric.inboundLinks.length}</span>
                                            </div>
                                            {[
                                              { label: "Crawl stats", rows: bingMetric.crawlStats },
                                              { label: "Crawl issues", rows: bingMetric.crawlIssues },
                                              { label: "Inbound links", rows: bingMetric.inboundLinks },
                                            ].map(({ label, rows }) => (
                                              <div key={label} className="mt-2">
                                                <p className="text-[9px] font-semibold text-[#82918b]">{label}</p>
                                                {rows.slice(0, 2).map((row, index) => (
                                                  <p key={index} className="mt-1 break-words text-[9px] text-[#52645d]">
                                                    {reportRecordEntries(row).map(([key, value]) => `${key}: ${value}`).join(" · ")}
                                                  </p>
                                                ))}
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      ) : <p className="mt-2 text-[10px] text-[#82918b]">This publisher has not shared Bing Webmaster data.</p>}
                                    </div>
                                  </div>
                                </details>
                              </td>
                            </tr>
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e7ece9] bg-[#fbfcfb] px-4 py-2.5 text-[10px] text-[#82918b]">
                  <span>Publisher-submitted fields (language, target audience, monthly traffic, DR and DA) are self-claimed. Google and Bing figures come from their respective connected webmaster integrations.</span>
                  <span>— means data is not available in the current integration.</span>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-[#c5d9ce] bg-white px-6 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]">
                  <Globe2 size={26} />
                </div>

                <h3 className="mt-5 text-[20px] font-bold text-[#203d33]">
                  No websites available yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-[#718078]">
                  No approved websites with active services are available yet.
                  Check back as more publishers join the marketplace.
                </p>

                <Link
                  href="/advertiser/marketplace"
                  className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[12px] font-bold text-white transition-colors hover:bg-[#0a6149]"
                >
                  Browse marketplace
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </section>
        )}

        {/* Getting started */}
        <section className="mt-10 rounded-3xl border border-[#e0e7e3] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.3)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0e7a5a]">
                <Sparkles size={13} />
                Your next steps
              </div>

              <h2 className="text-[24px] font-bold tracking-[-0.7px] text-[#12211c]">
                Getting started
              </h2>

              <p className="mt-1.5 text-[13px] leading-6 text-[#718078]">
                Three steps to get the most out of your{" "}
                {roleName.toLowerCase()} account.
              </p>
            </div>

            <span className="rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 text-[10px] font-bold text-[#28634d]">
              3 STEPS
            </span>
          </div>

          <ol className="mt-8 grid gap-7 sm:grid-cols-3 sm:gap-6">
            {steps.map((step, i) => (
              <li key={step.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a]">
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  {i < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-px flex-1 border-t border-dashed border-[#bfd9cc] sm:block"
                    />
                  )}
                </div>

                <h3 className="mt-4 text-[15px] font-bold text-[#203d33]">
                  {step.href ? (
                    <Link
                      href={step.href}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0e7a5a]"
                    >
                      {step.title}
                      <ArrowUpRight size={14} />
                    </Link>
                  ) : (
                    step.title
                  )}
                </h3>

                <p className="mt-1.5 max-w-[260px] text-[12px] leading-6 text-[#718078]">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#e0e7e3] bg-white">
        <div className="flex w-full flex-col justify-between gap-2 px-5 py-6 text-[11px] text-[#82918b] sm:flex-row sm:px-8 lg:px-12 2xl:px-16">
          <span>Signed in as {user.email}</span>
          <span className="font-medium text-[#a0aaa5]">
            © 2026 LinkLedger · {roleName} workspace
          </span>
        </div>
      </footer>
    </main>
  );
}