import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Globe2,
  Languages,
  MapPin,
  ShieldCheck,
  FileText,
  ChartNoAxesCombined,
  Bell,
  ShoppingCart,
} from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { AddToCartButton } from "@/components/advertiser/CartActions";
import { MakeOfferButton } from "@/components/advertiser/MakeOfferButton";
import { WebsiteShortlistButton } from "@/components/advertiser/ShortlistControls";
import { formatServiceLinkType } from "@/components/publisher/service-options";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type WebsitePageProps = {
  params: Promise<{ websiteId: string }>;
  searchParams?: Promise<{ preview?: string }>;
};

const panelClass =
  "rounded-xl border border-[#e2e9e5] bg-white";

export default function MarketplaceWebsitePage({
  params,
  searchParams,
}: WebsitePageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen animate-pulse bg-[#f1f7f3]" />
      }
    >
      <MarketplaceWebsiteDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function MarketplaceWebsiteDetails({
  params,
  searchParams,
}: WebsitePageProps) {
  await connection();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { websiteId } = await params;
  const query = await searchParams;
  const isPreview = query?.preview === "1";

  if (isPreview) {
    if (user.role !== "PUBLISHER") redirect("/advertiser/marketplace");

    const ownedWebsite = await prisma.publisherWebsite.findFirst({
      where: {
        id: websiteId,
        publisherProfile: { userId: user.id },
      },
      select: { id: true },
    });

    if (!ownedWebsite) notFound();
  } else if (user.role !== "ADVERTISER") {
    redirect("/publisher/dashboard");
  }

  const purchasedServiceIds = new Set(
    (
      await prisma.order.findMany({
        where: {
          advertiserId: user.id,
          paymentStatus: "PAID",
          publisherServiceId: { not: null },
        },
        select: { publisherServiceId: true },
      })
    )
      .map((order) => order.publisherServiceId)
      .filter((id): id is string => Boolean(id)),
  );

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: websiteId,
      approvalStatus: "APPROVED",
      services: {
        some: {
          isActive: true,
          archivedAt: null,
        },
      },
    },
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      websiteNiche: true,
      monthlyTraffic: true,
      websiteLanguage: true,
      targetAudienceCountry: true,
      websiteDescription: true,
      websiteLogo: true,
      domainRating: true,
      domainAuthority: true,
      metricsVerified: true,
      shareSearchConsoleDetails: true,
      searchConsoleMetric: {
        select: {
          clicks: true,
          impressions: true,
          clickThroughRate: true,
          averagePosition: true,
          dailyTrend: true,
          topQueries: true,
          topPages: true,
          countries: true,
          devices: true,
          lastSyncedAt: true,
        },
      },
      services: {
        where: {
          isActive: true,
          archivedAt: null,
        },
        orderBy: [
          { serviceType: "asc" },
          { price: "asc" },
        ],
        select: {
          id: true,
          serviceName: true,
          serviceType: true,
          price: true,
          currency: true,
          deliveryTimeDays: true,
          contentWritingIncluded: true,
          linkType: true,
          maximumLinks: true,
          homepageLinkAvailable: true,
          description: true,
          publishingGuidelines: true,
          additionalConditions: true,
        },
      },
    },
  });

  if (!website) notFound();

  const websiteServiceIds = website.services.map((service) => service.id);
  const [cartItems, shortlistItems, shortlistCount] = await Promise.all([
    prisma.advertiserCartItem.findMany({
      where: {
        advertiserId: user.id,
        publisherServiceId: { in: websiteServiceIds },
      },
      select: { publisherServiceId: true },
    }),
    prisma.advertiserShortlistItem.findMany({
      where: {
        advertiserId: user.id,
        publisherServiceId: { in: websiteServiceIds },
      },
      select: { publisherServiceId: true },
    }),
    prisma.advertiserShortlistItem.count({ where: { advertiserId: user.id } }),
  ]);
  const cartServiceIds = new Set(cartItems.map((item) => item.publisherServiceId));
  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);

  const searchConsole = website.shareSearchConsoleDetails
    ? website.searchConsoleMetric
    : null;
  const rawDailyTrend: unknown = searchConsole?.dailyTrend;
  const dailyTrend = Array.isArray(rawDailyTrend)
    ? rawDailyTrend.flatMap((point) => {
        if (!point || typeof point !== "object" || Array.isArray(point)) return [];
        const record = point as Record<string, unknown>;
        const date = typeof record.date === "string" ? record.date : "";
        if (!date) return [];
        return [{
          date,
          clicks: typeof record.clicks === "number" ? record.clicks : 0,
          impressions: typeof record.impressions === "number" ? record.impressions : 0,
        }];
      })
    : [];

  const rawTopQueries: unknown = searchConsole?.topQueries;
  const topQueries = Array.isArray(rawTopQueries)
    ? rawTopQueries.flatMap((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return [];
        const record = row as Record<string, unknown>;
        return [{
          name: typeof record.name === "string" ? record.name : "Unknown query",
          clicks: typeof record.clicks === "number" ? record.clicks : 0,
        }];
      }).slice(0, 5)
    : [];

  const chartWidth = 720;
  const chartHeight = 250;
  const chartPadding = 18;
  const maxClicks = Math.max(...dailyTrend.map((point) => point.clicks), 1);
  const chartPoints = dailyTrend.map((point, index) => {
    const x = dailyTrend.length === 1
      ? chartWidth / 2
      : chartPadding + (index / (dailyTrend.length - 1)) * (chartWidth - chartPadding * 2);
    const y = chartHeight - chartPadding - (point.clicks / maxClicks) * (chartHeight - chartPadding * 2);
    return [x, y] as const;
  });
  const chartPolyline = chartPoints.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  return (
    <main className="min-h-screen bg-[#f1f7f3] text-[#17251f] antialiased">
      <div className="w-full px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        {/* Website heading */}
        <section className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="break-words text-[34px] font-bold tracking-[-0.8px] text-[#17251f] sm:text-[42px]">
              {website.websiteName}
            </h1>

            <p className="mt-2 text-[15px] leading-6 text-[#78857e]">
              {website.websiteDescription ||
                "Publisher website and available sponsored publishing services."}
            </p>

            <a
              href={website.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0e7a5a] hover:underline"
            >
              {website.websiteUrl}
              <ArrowUpRight size={12} />
            </a>
          </div>

          {!isPreview && (
            <div className="flex shrink-0 items-center gap-2">
              <WebsiteShortlistButton
                websiteId={website.id}
                serviceCount={websiteServiceIds.length}
                savedCount={shortlistItems.length}
                shortlistCount={shortlistCount}
              />

              <Link
                href="/advertiser/cart"
                aria-label="Shopping cart"
                className="grid size-11 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:border-[#a9cbbb] hover:text-[#0e7a5a]"
              >
                <ShoppingCart size={14} />
              </Link>

              <Link
                href="/advertiser/notifications"
                aria-label="Notifications"
                className="grid size-11 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:border-[#a9cbbb] hover:text-[#0e7a5a]"
              >
                <Bell size={14} />
              </Link>
            </div>
          )}
        </section>

        {/* Website metrics */}
        <section className={`${panelClass} mb-2 grid grid-cols-1 divide-y divide-[#edf1ee] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
          <div className="py-3 sm:px-2">
            <p className="text-[14px] font-medium text-[#68776f]">
              Monthly visits
            </p>
            <p className="mt-1 text-[34px] font-bold leading-tight tabular-nums sm:text-[38px]">
              {website.monthlyTraffic.toLocaleString()}
            </p>
            <p className="mt-1 text-[12px] text-[#89958e]">
              {website.metricsVerified ? "Verified by Google" : "Publisher reported"}
            </p>
          </div>

          <div className="py-3 sm:px-5">
            <p className="text-[14px] font-medium text-[#68776f]">
              Domain rating
            </p>
            <p className="mt-1 text-[34px] font-bold leading-tight tabular-nums sm:text-[38px]">
              {website.domainRating ?? "—"}
            </p>
            <p className="mt-1 text-[12px] text-[#89958e]">
              Publisher reported
            </p>
          </div>

          <div className="py-3 sm:px-5">
            <p className="text-[14px] font-medium text-[#68776f]">
              Domain authority
            </p>
            <p className="mt-1 text-[34px] font-bold leading-tight tabular-nums sm:text-[38px]">
              {website.domainAuthority ?? "—"}
            </p>
            <p className="mt-1 text-[12px] text-[#89958e]">
              Publisher reported
            </p>
          </div>
        </section>

        {/* Main content and services sidebar */}
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {/* Search clicks chart */}
            <section className={`${panelClass} overflow-hidden`}>
              <div className="flex items-start justify-between px-6 pt-5">
                <div>
                  <h2 className="text-[19px] font-semibold">
                    Search clicks
                  </h2>
                  <p className="mt-1 text-[13px] text-[#87928c]">
                    Last 28 days, from Google Search Console
                  </p>
                </div>

                {website.metricsVerified && (
                  <span className="rounded-full bg-[#eaf5ee] px-3 py-1.5 text-[11px] font-semibold text-[#0e7a5a]">
                    Verified
                  </span>
                )}
              </div>

              <div className="px-6 pb-6 pt-4">
                {dailyTrend.length > 0 ? (
                  <>
                    <div className="mb-5 grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-[#edf1ee] bg-[#fbfcfb] px-4 py-3">
                        <p className="text-[12px] font-medium text-[#74827b]">Clicks</p>
                        <p className="mt-1 text-[24px] font-bold tabular-nums text-[#17251f]">
                          {searchConsole?.clicks.toLocaleString("en-US") ?? "0"}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#edf1ee] bg-[#fbfcfb] px-4 py-3">
                        <p className="text-[12px] font-medium text-[#74827b]">Impressions</p>
                        <p className="mt-1 text-[24px] font-bold tabular-nums text-[#17251f]">
                          {searchConsole?.impressions.toLocaleString("en-US") ?? "0"}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        role="img"
                        aria-label="Google Search Console daily clicks"
                        className="h-[250px] min-w-[620px] w-full"
                      >
                        {[0, 1, 2, 3, 4].map((line) => {
                          const y = chartPadding + (line / 4) * (chartHeight - chartPadding * 2);
                          return (
                            <line
                              key={line}
                              x1={chartPadding}
                              x2={chartWidth - chartPadding}
                              y1={y}
                              y2={y}
                              stroke="#edf1ee"
                              strokeWidth="1"
                            />
                          );
                        })}
                        {chartPoints.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#0e7a5a"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={chartPolyline}
                          />
                        )}
                        {chartPoints.map(([x, y], index) => (
                          <circle
                            key={dailyTrend[index].date}
                            cx={x}
                            cy={y}
                            r="3.5"
                            fill="#ffffff"
                            stroke="#0e7a5a"
                            strokeWidth="2"
                          />
                        ))}
                        {dailyTrend.map((point, index) => {
                          if (index !== 0 && index !== dailyTrend.length - 1 && index % 7 !== 0) return null;
                          const x = chartPoints[index]?.[0] ?? chartPadding;
                          return (
                            <text
                              key={`label-${point.date}`}
                              x={x}
                              y={chartHeight - 2}
                              textAnchor={index === 0 ? "start" : index === dailyTrend.length - 1 ? "end" : "middle"}
                              fontSize="10"
                              fill="#87928c"
                            >
                              {new Date(`${point.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </text>
                          );
                        })}
                      </svg>
                    </div>
                  </>
                ) : (
                  <div className="flex min-h-[320px] flex-col items-center justify-center text-center sm:min-h-[410px]">
                    <div className="grid size-14 place-items-center rounded-2xl bg-[#edf6f0] text-[#0e7a5a]">
                      <ChartNoAxesCombined size={26} />
                    </div>
                    <p className="mt-4 text-[16px] font-semibold text-[#34483e]">
                      Search performance is not available
                    </p>
                    <p className="mt-2 max-w-[420px] text-[14px] leading-6 text-[#87928c]">
                      The publisher must connect Google Search Console and enable chart sharing.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Search and audience panels */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <section className={`${panelClass} p-5`}>
                <h3 className="text-[14px] font-semibold">
                  Top searches
                </h3>
                <div className="mt-3 min-h-[100px]">
                  {topQueries.length > 0 ? (
                    <div className="space-y-2">
                      {topQueries.map((query) => (
                        <div key={query.name} className="flex items-center justify-between gap-3 rounded-lg bg-[#f7faf8] px-3 py-2">
                          <span className="min-w-0 truncate text-[12px] font-medium text-[#52665b]">{query.name}</span>
                          <span className="text-[12px] font-bold tabular-nums text-[#0e7a5a]">{query.clicks.toLocaleString("en-US")}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-[100px] items-center justify-center">
                      <p className="text-center text-[13px] text-[#89958e]">Search query data is not available yet.</p>
                    </div>
                  )}
                </div>
              </section>

              <section className={`${panelClass} p-5`}>
                <h3 className="text-[14px] font-semibold">
                  Audience
                </h3>
                <div className="flex min-h-[100px] items-center justify-center">
                  <p className="text-center text-[13px] text-[#89958e]">
                    Audience breakdown is not available yet.
                  </p>
                </div>
              </section>
            </div>

            {/* Publisher and rules */}
            <section className={`${panelClass} mt-4 p-5`}>
              <h3 className="text-[15px] font-semibold">
                Publisher and rules
              </h3>

              <p className="mt-3 text-[14px] leading-6 text-[#68776f]">
                {website.websiteDescription ||
                  "Publisher information and publishing rules have not been provided."}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#edf1ee] pt-4">
                <span className="inline-flex items-center gap-2 text-[13px] text-[#65736c]">
                  <Globe2 size={15} className="text-[#0e7a5a]" />
                  {website.websiteNiche}
                </span>

                <span className="inline-flex items-center gap-2 text-[13px] text-[#65736c]">
                  <Languages size={15} className="text-[#0e7a5a]" />
                  {website.websiteLanguage}
                </span>

                <span className="inline-flex items-center gap-2 text-[13px] text-[#65736c]">
                  <MapPin size={15} className="text-[#0e7a5a]" />
                  {website.targetAudienceCountry}
                </span>

                <span className="inline-flex items-center gap-2 text-[13px] text-[#65736c]">
                  <ShieldCheck size={15} className="text-[#0e7a5a]" />
                  {website.metricsVerified ? "Verified metrics" : "Publisher reported metrics"}
                </span>
              </div>
            </section>
          </div>

          {/* Services sidebar */}
          <aside className={`${panelClass} p-5 lg:sticky lg:top-4`}>
            <h2 className="text-[17px] font-semibold">
              Services
            </h2>

            <div className="mt-3 divide-y divide-[#edf1ee]">
              {website.services.map((service) => (
                <article
                  key={service.id}
                  className="py-4 first:pt-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-[14px] font-semibold leading-5 text-[#25372e]">
                        {service.serviceName}
                      </p>
                      <p className="mt-1 text-[12px] text-[#849189]">
                        {service.deliveryTimeDays} days,{" "}
                        {formatServiceLinkType(service.linkType).toLowerCase()}
                      </p>
                      {service.contentWritingIncluded && (
                        <p className="text-[12px] text-[#849189]">
                          Writing included
                        </p>
                      )}
                    </div>

                    <strong className="shrink-0 text-[14px] font-bold tabular-nums">
                      {formatPrice(Number(service.price), service.currency)}
                    </strong>
                  </div>

                  {!isPreview && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <AddToCartButton
                        serviceId={service.id}
                        alreadyInCart={cartServiceIds.has(service.id)}
                        alreadyPurchased={purchasedServiceIds.has(service.id)}
                      />
                      <MakeOfferButton
                        websiteId={website.id}
                        serviceId={service.id}
                        alreadyPurchased={purchasedServiceIds.has(service.id)}
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </aside>
        </div>

        {/* Website details */}
        <section className={`${panelClass} mt-5 p-5 sm:p-6`}>
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-[#0e7a5a]" />
            <h2 className="text-[16px] font-semibold">
              Website information
            </h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[12px] text-[#89958e]">Niche</p>
              <p className="mt-1 text-[14px] font-semibold">{website.websiteNiche}</p>
            </div>
            <div>
              <p className="text-[12px] text-[#89958e]">Language</p>
              <p className="mt-1 text-[14px] font-semibold">{website.websiteLanguage}</p>
            </div>
            <div>
              <p className="text-[12px] text-[#89958e]">Target audience</p>
              <p className="mt-1 text-[14px] font-semibold">{website.targetAudienceCountry}</p>
            </div>
            <div>
              <p className="text-[12px] text-[#89958e]">Website URL</p>
              <a
                href={website.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 break-all text-[14px] font-semibold text-[#0e7a5a] hover:underline"
              >
                Visit website <ArrowUpRight size={11} />
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}