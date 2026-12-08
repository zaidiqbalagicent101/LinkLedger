import Link from "next/link";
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
  ExternalLink,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { logoutAction } from "@/lib/auth-actions";
import type { AuthenticatedUser } from "@/lib/auth";
import { AdvertiserAccountMenu } from "@/components/advertiser/AdvertiserAccountMenu";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { GoogleSearchConsoleCard } from "@/components/publisher/GoogleSearchConsoleCard";
import { BingWebmasterCard } from "@/components/publisher/BingWebmasterCard";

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
}: {
  user: AuthenticatedUser;
  googleSearchConsole?: GoogleSearchConsoleStatus;
  bingWebmaster?: BingWebmasterStatus;
  advertiserWebsites?: AdvertiserWebsite[];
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
              <div className="grid gap-5 xl:grid-cols-2">
                {advertiserWebsites.map((website) => {
                  const metric = website.searchConsoleMetric;
                  const bingMetric = website.bingWebmasterMetric;

                  return (
                    <article
                      key={website.id}
                      className="group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#e0e7e3] bg-white shadow-[0_10px_30px_-24px_rgba(18,33,28,0.4)] transition-all hover:-translate-y-1 hover:border-[#bfd9cc] hover:shadow-[0_24px_50px_-28px_rgba(14,122,90,0.4)]"
                    >
                      <div className="h-1.5 w-full bg-gradient-to-r from-[#0e7a5a] via-[#4fc79a] to-[#8de0b9]" />

                      <div className="flex flex-1 flex-col p-5 sm:p-6">
                        {/* Website identity */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a]">
                              {getInitials(website.websiteName)}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-[16px] font-bold tracking-[-0.3px] text-[#203d33]">
                                {website.websiteName}
                              </h3>

                              <a
                                href={website.websiteUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-0.5 inline-flex max-w-full items-center gap-1 text-[12px] text-[#82918b] transition-colors hover:text-[#0e7a5a]"
                              >
                                <span className="truncate">
                                  {website.websiteUrl}
                                </span>
                                <ExternalLink size={11} className="shrink-0" />
                              </a>
                            </div>
                          </div>

                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#cce9dc] bg-[#eaf6f0] px-2.5 py-1.5 text-[10px] font-bold text-[#0a6149]">
                            <CheckCircle2 size={12} />
                            Approved
                          </span>
                        </div>

                        {/* Niche and description */}
                        <div className="mt-4">
                          <span className="inline-flex rounded-full bg-[#f3f6f4] px-2.5 py-1 text-[11px] font-semibold text-[#5f6f69]">
                            {website.websiteNiche}
                          </span>

                          <p className="mt-3 text-[13px] leading-6 text-[#718078]">
                            {website.websiteDescription}
                          </p>
                        </div>

                        {/* Website metrics */}
                        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {[
                            {
                              label: "Monthly traffic",
                              value: formatNumber(website.monthlyTraffic),
                              hint: "Publisher-claimed",
                            },
                            {
                              label: "Domain Rating",
                              value: website.domainRating ?? "N/A",
                              hint: "Publisher-claimed",
                            },
                            {
                              label: "Domain Authority",
                              value: website.domainAuthority ?? "N/A",
                              hint: "Publisher-claimed",
                            },
                            {
                              label: "Language",
                              value: website.websiteLanguage,
                            },
                            {
                              label: "Target audience",
                              value: website.targetAudienceCountry,
                            },
                            {
                              label: "Active services",
                              value: String(website.services.length),
                            },
                          ].map((item) => (
                            <div
                              key={item.label}
                              className="min-w-0 rounded-xl bg-[#f6f9f7] p-3"
                            >
                              <p className="text-[10px] font-semibold text-[#82918b]">
                                {item.label}
                              </p>
                              <p className="mt-1 truncate text-[15px] font-bold text-[#203d33]">
                                {item.value}
                              </p>
                              {item.hint && (
                                <p className="mt-0.5 text-[10px] text-[#9aa59f]">
                                  {item.hint}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Search Console */}
                        <div className="mt-5 flex-1 rounded-2xl border border-[#e0e7e3] bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]">
                                <Clock3 size={16} />
                              </span>

                              <h4 className="text-[12px] font-bold text-[#203d33]">
                                Google Search Console
                              </h4>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${
                                metric
                                  ? "text-[#0e7a5a]"
                                  : "text-[#82918b]"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  metric ? "bg-[#0e7a5a]" : "bg-[#b6c0bb]"
                                }`}
                              />
                              {metric ? "Connected data" : "Not connected"}
                            </span>
                          </div>

                          {metric ? (
                            <>
                              <p className="mt-3 text-[10px] text-[#82918b]">
                                Last 28 complete days · Synced{" "}
                                {metric.lastSyncedAt.toLocaleDateString()}
                              </p>

                              <div className="mt-4 grid grid-cols-2 gap-3">
                                {[
                                  {
                                    label: "Clicks",
                                    value: formatNumber(metric.clicks),
                                  },
                                  {
                                    label: "Impressions",
                                    value: formatNumber(metric.impressions),
                                  },
                                  {
                                    label: "Click-through rate",
                                    value: new Intl.NumberFormat(undefined, {
                                      style: "percent",
                                      maximumFractionDigits: 1,
                                    }).format(metric.clickThroughRate),
                                  },
                                  {
                                    label: "Average position",
                                    value: metric.averagePosition.toFixed(1),
                                  },
                                ].map((item) => (
                                  <div
                                    key={item.label}
                                    className="border-t border-[#edf0ee] pt-3"
                                  >
                                    <p className="text-[10px] font-medium text-[#82918b]">
                                      {item.label}
                                    </p>
                                    <p className="mt-1 text-[20px] font-bold tracking-tight text-[#203d33] tabular-nums">
                                      {item.value}
                                    </p>
                                  </div>
                                ))}
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#edf0ee] pt-3 sm:grid-cols-3">
                                {[
                                  ["Daily trend", metric.dailyTrend.length],
                                  ["Search queries", metric.topQueries.length],
                                  ["Top pages", metric.topPages.length],
                                  ["Countries", metric.countries.length],
                                  ["Devices", metric.devices.length],
                                  ["Search appearances", metric.searchAppearances.length],
                                ].map(([label, count]) => (
                                  <div key={String(label)} className="rounded-lg bg-[#f8faf9] px-2.5 py-2">
                                    <p className="text-[8px] font-semibold text-[#82918b]">{String(label)}</p>
                                    <p className={`mt-1 text-[11px] font-bold ${Number(count) > 0 ? "text-[#0e7a5a]" : "text-[#9a6a32]"}`}>
                                      {Number(count) > 0 ? `${count} available` : "No data returned"}
                                    </p>
                                  </div>
                                ))}
                              </div>

                              {metric.clicks === 0 && metric.impressions === 0 ? (
                                <div className="mt-5 border-t border-[#edf0ee] pt-4">
                                  <p className="text-[11px] font-bold text-[#203d33]">No search traffic in this period</p>
                                  <p className="mt-1.5 text-[10px] leading-5 text-[#82918b]">
                                    Google returned no clicks or impressions. Confirm that this property is verified, indexed, and has received Google Search traffic in the last 28 complete days.
                                  </p>
                                </div>
                              ) : metric.dailyTrend.length > 0 && (
                                <div className="mt-5 border-t border-[#edf0ee] pt-4">
                                  <div className="flex items-center justify-between">
                                    <p className="text-[11px] font-bold text-[#203d33]">Daily performance</p>
                                    <p className="text-[10px] text-[#82918b]">Last 28 days</p>
                                  </div>
                                  <svg
                                    viewBox="0 0 240 72"
                                    role="img"
                                    aria-label="Daily clicks and impressions trend"
                                    className="mt-3 h-20 w-full overflow-visible"
                                  >
                                    <polyline
                                      fill="none"
                                      stroke="#a8d9c3"
                                      strokeWidth="2"
                                      points={getSparklinePoints(metric.dailyTrend.map((point) => point.impressions))}
                                    />
                                    <polyline
                                      fill="none"
                                      stroke="#0e7a5a"
                                      strokeWidth="2.5"
                                      points={getSparklinePoints(metric.dailyTrend.map((point) => point.clicks))}
                                    />
                                  </svg>
                                  <div className="mt-1 flex gap-4 text-[10px] text-[#82918b]">
                                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0e7a5a]" />Clicks</span>
                                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#a8d9c3]" />Impressions</span>
                                  </div>
                                </div>
                              )}

                              {metric.topQueries.length > 0 && (
                                <div className="mt-5 border-t border-[#edf0ee] pt-4">
                                  <p className="text-[11px] font-bold text-[#203d33]">Top search queries</p>
                                  <div className="mt-2 space-y-2">
                                    {metric.topQueries.slice(0, 8).map((row) => (
                                      <div key={row.name} className="rounded-lg bg-[#f8faf9] px-3 py-2">
                                        <div className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-semibold text-[#52645d]" title={row.name}>{row.name}</span><span className="font-bold tabular-nums text-[#203d33]">{formatNumber(row.clicks)} clicks</span></div>
                                        <div className="mt-1.5 grid grid-cols-3 gap-2 text-[9px] text-[#82918b]"><span>{formatNumber(row.impressions)} impr.</span><span>{new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(row.clickThroughRate)} CTR</span><span>Pos {row.position.toFixed(1)}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {metric.topPages.length > 0 && (
                                <div className="mt-5 border-t border-[#edf0ee] pt-4">
                                  <p className="text-[11px] font-bold text-[#203d33]">Top pages</p>
                                  <div className="mt-2 space-y-2">
                                    {metric.topPages.slice(0, 8).map((row) => (
                                      <div key={row.name} className="rounded-lg bg-[#f8faf9] px-3 py-2">
                                        <div className="flex items-center justify-between gap-3 text-[10px]"><a href={row.name} target="_blank" rel="noreferrer" className="truncate font-semibold text-[#52645d] hover:text-[#0e7a5a]" title={row.name}>{row.name}</a><span className="shrink-0 font-bold text-[#203d33]">{formatNumber(row.clicks)}</span></div>
                                        <div className="mt-1.5 grid grid-cols-3 gap-2 text-[9px] text-[#82918b]"><span>{formatNumber(row.impressions)} impr.</span><span>{new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(row.clickThroughRate)} CTR</span><span>Pos {row.position.toFixed(1)}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {(metric.countries.length > 0 || metric.devices.length > 0) && (
                                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#edf0ee] pt-4">
                                  {metric.countries.length > 0 && (
                                    <div>
                                      <p className="text-[11px] font-bold text-[#203d33]">Countries</p>
                                      <div className="mt-2 space-y-1.5">
                                        {metric.countries.slice(0, 5).map((row) => (
                                          <div key={row.name} className="flex items-center justify-between gap-2 text-[10px]">
                                            <span className="uppercase text-[#52645d]">{row.name}</span>
                                            <span className="font-bold text-[#203d33]">{formatNumber(row.clicks)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {metric.devices.length > 0 && (
                                    <div>
                                      <p className="text-[11px] font-bold text-[#203d33]">Devices</p>
                                      <div className="mt-2 space-y-1.5">
                                        {metric.devices.slice(0, 5).map((row) => (
                                          <div key={row.name} className="flex items-center justify-between gap-2 text-[10px]">
                                            <span className="capitalize text-[#52645d]">{row.name}</span>
                                            <span className="font-bold text-[#203d33]">{formatNumber(row.clicks)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {metric.searchAppearances.length > 0 && (
                                <div className="mt-5 border-t border-[#edf0ee] pt-4">
                                  <p className="text-[11px] font-bold text-[#203d33]">Search appearances</p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {metric.searchAppearances.slice(0, 8).map((row) => (
                                      <span key={row.name} className="rounded-full bg-[#f3f6f4] px-2.5 py-1 text-[10px] font-semibold text-[#52645d]">
                                        {row.name} · {formatNumber(row.clicks)}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="mt-3 text-[12px] leading-6 text-[#82918b]">
                              This publisher has not shared Search Console
                              metrics for this website.
                            </p>
                          )}
                        </div>

                        {/* Microsoft Bing Webmaster */}
                        <div className="mt-4 rounded-2xl border border-[#e0e7e3] bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eef1fb] text-[#4f63a5]">B</span>
                              <h4 className="text-[12px] font-bold text-[#203d33]">Microsoft Bing Webmaster</h4>
                            </div>
                            <span className={`text-[10px] font-bold ${bingMetric ? "text-[#4f63a5]" : "text-[#82918b]"}`}>
                              {bingMetric ? "Connected data" : "Not connected"}
                            </span>
                          </div>
                          {bingMetric ? (
                            <>
                              <p className="mt-3 text-[10px] text-[#82918b]">Synced {bingMetric.lastSyncedAt.toLocaleDateString()}</p>
                              <div className="mt-4 grid grid-cols-2 gap-3">
                                {[
                                  ["Clicks", formatNumber(bingMetric.clicks)],
                                  ["Impressions", formatNumber(bingMetric.impressions)],
                                  ["Click-through rate", new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(bingMetric.clickThroughRate)],
                                  ["Average position", bingMetric.averagePosition.toFixed(1)],
                                ].map(([label, value]) => (
                                  <div key={label} className="border-t border-[#edf0ee] pt-3">
                                    <p className="text-[10px] font-medium text-[#82918b]">{label}</p>
                                    <p className="mt-1 text-[18px] font-bold tracking-tight text-[#203d33] tabular-nums">{value}</p>
                                  </div>
                                ))}
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#edf0ee] pt-3 sm:grid-cols-3">
                                {[
                                  ["Daily trend", bingMetric.dailyTrend.length],
                                  ["Top queries", bingMetric.topQueries.length],
                                  ["Top pages", bingMetric.topPages.length],
                                  ["Crawl stats", bingMetric.crawlStats.length],
                                  ["Crawl issues", bingMetric.crawlIssues.length],
                                  ["Inbound links", bingMetric.inboundLinks.length],
                                ].map(([label, count]) => (
                                  <div key={String(label)} className="rounded-lg bg-[#f8f9fd] px-2.5 py-2">
                                    <p className="text-[8px] font-semibold text-[#82918b]">{String(label)}</p>
                                    <p className={`mt-1 text-[11px] font-bold ${Number(count) > 0 ? "text-[#4f63a5]" : "text-[#9a6a32]"}`}>
                                      {Number(count) > 0 ? `${count} available` : "No data returned"}
                                    </p>
                                  </div>
                                ))}
                              </div>

                              {bingMetric.topQueries.length > 0 && (
                                <div className="mt-4 border-t border-[#edf0ee] pt-3">
                                  <p className="text-[10px] font-bold text-[#203d33]">Top Bing queries</p>
                                  <div className="mt-2 space-y-1.5">
                                    {bingMetric.topQueries.slice(0, 8).map((row) => (
                                      <div key={row.name} className="rounded-md bg-[#f8f9fd] px-2.5 py-2">
                                        <div className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-semibold text-[#52645d]">{row.name}</span><span className="font-bold text-[#203d33]">{formatNumber(row.clicks)} clicks</span></div>
                                        <div className="mt-1 grid grid-cols-3 gap-1 text-[8px] text-[#82918b]"><span>{formatNumber(row.impressions)} impr.</span><span>{new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(row.clickThroughRate)} CTR</span><span>Pos {row.position.toFixed(1)}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {bingMetric.topPages.length > 0 && (
                                <div className="mt-4 border-t border-[#edf0ee] pt-3">
                                  <p className="text-[10px] font-bold text-[#203d33]">Top Bing pages</p>
                                  <div className="mt-2 space-y-1.5">
                                    {bingMetric.topPages.slice(0, 8).map((row) => (
                                      <div key={row.name} className="rounded-md bg-[#f8f9fd] px-2.5 py-2">
                                        <div className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-semibold text-[#52645d]">{row.name}</span><span className="shrink-0 font-bold text-[#203d33]">{formatNumber(row.clicks)}</span></div>
                                        <div className="mt-1.5 grid grid-cols-3 gap-1 text-[8px] text-[#82918b]"><span>{formatNumber(row.impressions)} impr.</span><span>{new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(row.clickThroughRate)} CTR</span><span>Pos {row.position.toFixed(1)}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {(bingMetric.crawlStats.length > 0 || bingMetric.crawlIssues.length > 0 || bingMetric.inboundLinks.length > 0) && (
                                <div className="mt-4 border-t border-[#edf0ee] pt-3">
                                  <p className="text-[10px] font-bold text-[#203d33]">Crawl & link health</p>
                                  {bingMetric.crawlStats.length > 0 && <div className="mt-2"><p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#82918b]">Crawl stats</p>{bingMetric.crawlStats.slice(0, 3).map((row, index) => <div key={index} className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#52645d]">{reportRecordEntries(row).map(([key, value]) => <span key={key}><b>{key}:</b> {value}</span>)}</div>)}</div>}
                                  {bingMetric.crawlIssues.length > 0 && <div className="mt-2"><p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#82918b]">Crawl issues</p>{bingMetric.crawlIssues.slice(0, 5).map((row, index) => <div key={index} className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#52645d]">{reportRecordEntries(row).map(([key, value]) => <span key={key}><b>{key}:</b> {value}</span>)}</div>)}</div>}
                                  {bingMetric.inboundLinks.length > 0 && <div className="mt-2"><p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#82918b]">Inbound links</p>{bingMetric.inboundLinks.slice(0, 5).map((row, index) => <div key={index} className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#52645d]">{reportRecordEntries(row).map(([key, value]) => <span key={key}><b>{key}:</b> {value}</span>)}</div>)}</div>}
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="mt-3 text-[12px] leading-6 text-[#82918b]">
                              This publisher has not shared Bing Webmaster metrics for this website.
                            </p>
                          )}
                        </div>

                        {/* Card footer */}
                        <div className="mt-5 flex items-center justify-between border-t border-[#edf0ee] pt-4">
                          <span className="text-[11px] text-[#9aa59f]">
                            Publisher listing
                          </span>

                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0e7a5a]">
                            <ShieldCheck size={13} />
                            Verified listing status
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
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
