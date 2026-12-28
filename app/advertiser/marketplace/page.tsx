import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";

import { MarketplaceFilterCheckbox } from "@/components/advertiser/MarketplaceFilterCheckbox";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatServiceType } from "@/components/publisher/service-options";

type SearchParams = Record<string, string | string[] | undefined>;

function valueOf(params: SearchParams, key: string): string {
  const value = params[key];
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function valuesOf(params: SearchParams, key: string): string[] {
  const value = params[key];
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

function allowedValues<T extends string>(
  params: SearchParams,
  key: string,
  allowed: readonly T[],
): T[] {
  return valuesOf(params, key).filter((value): value is T =>
    allowed.includes(value as T),
  );
}

function boundedNumber(value: string, integer = false): number | undefined {
  if (!value.trim()) return undefined;

  const number = Number(value);

  return Number.isFinite(number) &&
    number >= 0 &&
    (!integer || Number.isInteger(number))
    ? number
    : undefined;
}

function pageHref(params: SearchParams, page: number): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || value === undefined) continue;

    for (const item of Array.isArray(value) ? value : [value]) {
      query.append(key, item);
    }
  }

  query.set("page", String(page));

  return `/advertiser/marketplace?${query.toString()}`;
}

export default function AdvertiserMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f2f7f4] px-5 py-8">
          <div className="animate-pulse">
            <div className="mb-6 h-12 w-64 rounded-xl bg-[#e2ebe5]" />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[169px_minmax(0,1fr)]">
              <div className="h-[550px] rounded-xl bg-white" />
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-[230px] rounded-2xl bg-white"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      }
    >
      <MarketplaceListings searchParams={searchParams} />
    </Suspense>
  );
}

async function MarketplaceListings({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const user = await requireRole("ADVERTISER");
  const params = await searchParams;

  const search = valueOf(params, "q").trim().slice(0, 100);

  const selectedNiches = valuesOf(params, "niche").map((value) =>
    value.slice(0, 120),
  );

  const serviceTypeOptions = [
    "GUEST_POST",
    "SPONSORED_ARTICLE",
    "LINK_INSERTION",
    "BANNER_ADVERTISEMENT",
  ] as const;

  const selectedServiceTypes = allowedValues(
    params,
    "serviceType",
    serviceTypeOptions,
  );

  const linkTypeOptions = [
    "DOFOLLOW",
    "NOFOLLOW",
    "BOTH",
    "NOT_APPLICABLE",
  ] as const;

  const selectedLinkTypes = allowedValues(
    params,
    "linkType",
    linkTypeOptions,
  );

  const writingOptions = ["yes", "no"] as const;

  const selectedWritingOptions = allowedValues(
    params,
    "contentWriting",
    writingOptions,
  );

  const contentWritingValues = selectedWritingOptions.map(
    (value) => value === "yes",
  );

  const minPrice = boundedNumber(valueOf(params, "minPrice"));
  const maxPrice = boundedNumber(valueOf(params, "maxPrice"));

  const minTraffic = boundedNumber(valueOf(params, "minTraffic"), true);
  const maxTraffic = boundedNumber(valueOf(params, "maxTraffic"), true);

  const sortValue = valueOf(params, "sort");

  const sort = [
    "price-asc",
    "price-desc",
    "traffic-asc",
    "traffic-desc",
  ].includes(sortValue)
    ? sortValue
    : "price-asc";

  const requestedPage =
    boundedNumber(valueOf(params, "page"), true) ?? 1;

  const pageSize = 12;

  const where = {
    isActive: true,
    archivedAt: null,

    ...(selectedServiceTypes.length
      ? { serviceType: { in: selectedServiceTypes } }
      : {}),

    ...(selectedLinkTypes.length
      ? { linkType: { in: selectedLinkTypes } }
      : {}),

    ...(contentWritingValues.length === 0 ||
    contentWritingValues.length === 2
      ? {}
      : { contentWritingIncluded: contentWritingValues[0] }),

    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          price: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),

    website: {
      approvalStatus: "APPROVED" as const,

      ...(selectedNiches.length
        ? { websiteNiche: { in: selectedNiches } }
        : {}),

      ...(minTraffic !== undefined || maxTraffic !== undefined
        ? {
            monthlyTraffic: {
              ...(minTraffic !== undefined ? { gte: minTraffic } : {}),
              ...(maxTraffic !== undefined ? { lte: maxTraffic } : {}),
            },
          }
        : {}),

      ...(search
        ? {
            OR: [
              { websiteName: { contains: search } },
              { websiteUrl: { contains: search } },
            ],
          }
        : {}),
    },
  };

  const orderBy =
    sort === "price-desc"
      ? [
          { price: "desc" as const },
          { createdAt: "desc" as const },
        ]
      : sort === "traffic-asc"
        ? [
            {
              website: {
                monthlyTraffic: "asc" as const,
              },
            },
            { createdAt: "desc" as const },
          ]
        : sort === "traffic-desc"
          ? [
              {
                website: {
                  monthlyTraffic: "desc" as const,
                },
              },
              { createdAt: "desc" as const },
            ]
          : [
              { price: "asc" as const },
              { createdAt: "desc" as const },
            ];

  const [total, niches, cartItems] = await Promise.all([
    prisma.publisherService.count({ where }),

    prisma.publisherWebsite.findMany({
      where: {
        approvalStatus: "APPROVED",
        services: {
          some: {
            isActive: true,
            archivedAt: null,
          },
        },
      },
      distinct: ["websiteNiche"],
      orderBy: { websiteNiche: "asc" },
      select: { websiteNiche: true },
    }),

    prisma.advertiserCartItem.findMany({
      where: { advertiserId: user.id },
      select: { publisherServiceId: true },
    }),
  ]);

  const cartServiceIds = new Set(
    cartItems.map((item) => item.publisherServiceId),
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const services = await prisma.publisherService.findMany({
    where,
    orderBy,
    skip: (page - 1) * pageSize,
    take: pageSize,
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

      website: {
        select: {
          id: true,
          websiteName: true,
          websiteUrl: true,
          websiteLogo: true,
          websiteNiche: true,
          monthlyTraffic: true,
          domainRating: true,
          domainAuthority: true,
          metricsVerified: true,
        },
      },
    },
  });

  const serviceTypes = [
    ["GUEST_POST", "Guest post"],
    ["SPONSORED_ARTICLE", "Sponsored article"],
    ["LINK_INSERTION", "Link insertion"],
    ["BANNER_ADVERTISEMENT", "Banner"],
  ] as const;

  const linkTypes = [
    ["DOFOLLOW", "Dofollow"],
    ["NOFOLLOW", "Nofollow"],
    ["BOTH", "Both"],
    ["NOT_APPLICABLE", "Not applicable"],
  ] as const;

  const hasActiveFilters = Boolean(
    search ||
      selectedNiches.length ||
      selectedServiceTypes.length ||
      selectedLinkTypes.length ||
      selectedWritingOptions.length ||
      minPrice !== undefined ||
      maxPrice !== undefined ||
      minTraffic !== undefined ||
      maxTraffic !== undefined ||
      (sortValue && sortValue !== "price-asc"),
  );

  const inputCls =
    "h-[40px] w-full rounded-[11px] border border-[#d9e1dc] bg-white px-3 text-[13px] font-medium text-[#203d33] outline-none transition placeholder:text-[#98a49e] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

  const labelCls = "text-[13px] font-bold text-[#263b32]";

  const cardColors = [
    {
      background: "bg-[#d6e9df]",
      text: "text-[#285a45]",
    },
    {
      background: "bg-[#f3ddda]",
      text: "text-[#91443e]",
    },
    {
      background: "bg-[#e5ebc9]",
      text: "text-[#59652b]",
    },
    {
      background: "bg-[#dce5f2]",
      text: "text-[#31517e]",
    },
    {
      background: "bg-[#e7dff0]",
      text: "text-[#62467f]",
    },
    {
      background: "bg-[#f5e2d1]",
      text: "text-[#92542e]",
    },
  ];

  return (
    <main className="min-h-screen w-full overflow-y-auto bg-[#f2f7f4] text-[#172d24] antialiased">
      <div className="mx-auto w-full px-4 pb-10 pt-5 sm:px-5">

        {/* Header */}
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-[-0.5px] text-[#172d24]">
              Marketplace
            </h1>

            <p className="mt-1 text-[14px] text-[#718078]">
              {total.toLocaleString()} services on websites our team has approved.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/advertiser/cart"
              aria-label="Shopping cart"
              className="grid size-9 place-items-center rounded-xl border border-[#d9e1dc] bg-white text-[#263b32] transition hover:bg-[#edf5f0]"
            >
              <ShoppingCart size={16} />
            </Link>

            <button
              type="button"
              aria-label="Notifications"
              className="grid size-9 place-items-center rounded-xl border border-[#d9e1dc] bg-white text-[#263b32] transition hover:bg-[#edf5f0]"
            >
              <Bell size={16} />
            </button>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid items-start gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">

          {/* Sidebar filters */}
          <aside className="relative z-10 lg:sticky lg:top-5">
            <form
              method="get"
              className="max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-[#e0e7e2] bg-white"
            >
              <input
                type="hidden"
                name="sort"
                value={sort}
              />

              <div className="border-b border-[#edf1ee] px-4 py-3">
                <h2 className="text-[13px] font-bold text-[#263b32]">
                  Search
                </h2>

                <div className="relative mt-2">
                  <input
                    className={inputCls}
                    name="q"
                    defaultValue={search}
                    placeholder="Website or topic"
                  />
                </div>
              </div>

              <div className="space-y-4 p-4">

                {/* Niche */}
                <fieldset>
                  <legend className={labelCls}>
                    Niche
                  </legend>

                  <div className="mt-2 space-y-2">
                    {niches.map(({ websiteNiche }) => (
                      <MarketplaceFilterCheckbox
                        key={websiteNiche}
                        name="niche"
                        value={websiteNiche}
                        label={websiteNiche}
                        checked={selectedNiches.includes(websiteNiche)}
                      />
                    ))}
                  </div>
                </fieldset>

                {/* Service */}
                <fieldset className="border-t border-[#edf1ee] pt-4">
                  <legend className={labelCls}>
                    Service
                  </legend>

                  <div className="mt-2 space-y-2">
                    {serviceTypes.map(([value, label]) => (
                      <MarketplaceFilterCheckbox
                        key={value}
                        name="serviceType"
                        value={value}
                        label={label}
                        checked={selectedServiceTypes.includes(value)}
                      />
                    ))}
                  </div>
                </fieldset>

                {/* Link type */}
                <fieldset className="border-t border-[#edf1ee] pt-4">
                  <legend className={labelCls}>
                    Link type
                  </legend>

                  <div className="mt-2 space-y-2">
                    {linkTypes.map(([value, label]) => (
                      <MarketplaceFilterCheckbox
                        key={value}
                        name="linkType"
                        value={value}
                        label={label}
                        checked={selectedLinkTypes.includes(value)}
                      />
                    ))}
                  </div>
                </fieldset>

                {/* Price */}
                <fieldset className="border-t border-[#edf1ee] pt-4">
                  <legend className={labelCls}>
                    Price
                  </legend>

                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="min-w-0">
                      <span className="mb-1 block text-[10px] font-semibold text-[#65766e]">
                        From
                      </span>

                      <input
                        className={inputCls}
                        name="minPrice"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Min"
                        defaultValue={valueOf(params, "minPrice")}
                      />
                    </label>

                    <label className="min-w-0">
                      <span className="mb-1 block text-[10px] font-semibold text-[#65766e]">
                        To
                      </span>

                      <input
                        className={inputCls}
                        name="maxPrice"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Max"
                        defaultValue={valueOf(params, "maxPrice")}
                      />
                    </label>
                  </div>
                </fieldset>

                {/* Verified metrics */}
                <div className="border-t border-[#edf1ee] pt-3">
                  <MarketplaceFilterCheckbox
                    name="verified"
                    value="true"
                    label="Verified numbers only"
                    checked={valueOf(params, "verified") === "true"}
                  />
                </div>

                {/* Apply filters */}
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#0e7a5a] px-3 text-[13px] font-bold !text-white transition-colors hover:bg-[#0a6149] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]"
                >
                  Show results
                </button>

                {hasActiveFilters && (
                  <Link
                    href="/advertiser/marketplace"
                    className="flex min-h-8 items-center justify-center gap-1 text-[10px] font-semibold text-[#78877f] hover:text-[#0e7a5a]"
                  >
                    <X size={12} />
                    Clear filters
                  </Link>
                )}
              </div>
            </form>
          </aside>

          {/* Marketplace results */}
          <section
            id="marketplace-results"
            className="min-w-0 scroll-mt-5"
          >

            {/* Results heading and sorting */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-[#65766e]">
                <strong className="font-bold text-[#172d24]">
                  {services.length} matches
                </strong>
                {" "}for your selected filters
              </p>

              <form
                method="get"
                className="flex items-center gap-2"
              >
                {Object.entries(params)
                  .filter(
                    ([key]) => key !== "sort" && key !== "page",
                  )
                  .flatMap(([key, value]) =>
                    (Array.isArray(value)
                      ? value
                      : value
                        ? [value]
                        : []
                    ).map((item, index) => (
                      <input
                        key={`${key}-${index}`}
                        type="hidden"
                        name={key}
                        value={item}
                      />
                    )),
                  )}

                <label
                  htmlFor="marketplace-sort"
                  className="text-[10px] font-semibold text-[#52665b]"
                >
                  Sort by
                </label>

                <div className="relative">
                  <select
                    id="marketplace-sort"
                    name="sort"
                    defaultValue={sort}
                    className="h-10 min-w-[190px] cursor-pointer appearance-none rounded-xl border border-[#d9e1dc] bg-white px-3 pr-9 text-[13px] font-medium text-[#263b32] outline-none focus:border-[#0e7a5a]"
                  >
                    <option value="traffic-desc">
                      Traffic, high to low
                    </option>

                    <option value="traffic-asc">
                      Traffic, low to high
                    </option>

                    <option value="price-asc">
                      Price, low to high
                    </option>

                    <option value="price-desc">
                      Price, high to low
                    </option>
                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#78877f]"
                  />
                </div>
              </form>
            </div>

            {/* Service cards */}
            {services.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                {services.map((service, index) => {
                  const cardColor = cardColors[index % cardColors.length];

                  return (
                    <article
                      key={service.id}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e1e8e3] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#c5d9cc] hover:shadow-[0_10px_24px_-16px_rgba(18,33,28,0.25)]"
                    >

                      {/* Colored website header */}
                      <div
                        className={`relative flex h-[100px] flex-col justify-between p-4 ${cardColor.background}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`truncate text-[12px] font-semibold ${cardColor.text}`}
                          >
                            {service.website.websiteNiche}
                          </span>

                          <span
                            className={`shrink-0 ${cardColor.text}`}
                            aria-label="Website"
                          >
                            <svg
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9l-5.25 2.8 1-5.85L3.5 9.7l5.9-.9L12 3.5z" />
                            </svg>
                          </span>
                        </div>

                        <Link
                          href={`/advertiser/marketplace/${service.website.id}`}
                          className={`truncate text-[20px] font-bold tracking-tight ${cardColor.text} hover:underline`}
                        >
                          {service.website.websiteName}
                        </Link>
                      </div>

                      {/* Card details */}
                      <div className="flex flex-1 flex-col p-3.5">

                        <h3
                          className="truncate text-[14px] font-bold text-[#172d24]"
                          title={service.serviceName}
                        >
                          {service.serviceName}
                        </h3>

                        <p className="mt-1 text-[12px] text-[#718078]">
                          {formatServiceType(service.serviceType)},{" "}
                          {service.deliveryTimeDays} day
                          {service.deliveryTimeDays === 1 ? "" : "s"}
                        </p>

                        {/* Website metrics */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#edf1ee] pb-3 text-[12px] text-[#65766e]">
                          <span className="whitespace-nowrap">
                            <strong className="text-[#263b32]">
                              {service.website.monthlyTraffic.toLocaleString()}
                            </strong>{" "}
                            visits
                          </span>

                          {service.website.domainRating !== null && (
                            <span className="whitespace-nowrap">
                              DR{" "}
                              <strong className="text-[#263b32]">
                                {service.website.domainRating}
                              </strong>
                            </span>
                          )}

                          {service.website.domainAuthority !== null && (
                            <span className="whitespace-nowrap">
                              DA{" "}
                              <strong className="text-[#263b32]">
                                {service.website.domainAuthority}
                              </strong>
                            </span>
                          )}
                        </div>

                        {/* Price and website link */}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <strong className="whitespace-nowrap text-[18px] font-bold tracking-tight text-[#172d24]">
                            {new Intl.NumberFormat("en", {
                              style: "currency",
                              currency: service.currency,
                            }).format(Number(service.price))}
                          </strong>

                          <Link
                            href={`/advertiser/marketplace/${service.website.id}`}
                            aria-label={`View ${service.website.websiteName}`}
                            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#d9e1dc] bg-white px-3.5 text-[12px] font-semibold text-[#263b32] transition hover:border-[#0e7a5a] hover:bg-[#f0f7f2] hover:text-[#0e7a5a]"
                          >
                            View site
                          </Link>
                        </div>

                      </div>
                    </article>
                  );
                })}

              </div>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c5d9cc] bg-white px-6 py-12 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-[#eaf5ed] text-[#0e7a5a]">
                  <Search size={24} />
                </span>

                <h3 className="mt-4 text-[18px] font-bold text-[#203d33]">
                  No matching services found
                </h3>

                <p className="mt-2 max-w-[380px] text-[12px] leading-6 text-[#78877f]">
                  We couldn&apos;t find any services matching your
                  current filters. Try adjusting your selection.
                </p>

                <Link
                  href="/advertiser/marketplace"
                  className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#0e7a5a] px-5 text-[11px] font-bold !text-white transition hover:bg-[#0a6149]"
                >
                  Clear all filters
                </Link>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Marketplace pages"
                className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl border border-[#e3ebe6] bg-white px-5 py-4 sm:flex-row"
              >
                <p className="text-[11px] text-[#82918b]">
                  Showing page{" "}
                  <strong className="text-[#203d33]">
                    {page}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-[#203d33]">
                    {totalPages}
                  </strong>
                </p>

                <div className="flex items-center gap-2">
                  {page > 1 && (
                    <Link
                      className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[#e1e9e3] bg-white px-3 text-[11px] font-semibold text-[#52665b] transition hover:border-[#b8d9cb] hover:bg-[#f1f7f2] hover:text-[#0e7a5a]"
                      href={pageHref(params, page - 1)}
                    >
                      <ArrowLeft size={13} />
                      Previous
                    </Link>
                  )}

                  <span className="grid size-9 place-items-center rounded-xl bg-[#e8f3ed] text-[11px] font-bold text-[#0e7a5a]">
                    {page}
                  </span>

                  {page < totalPages && (
                    <Link
                      className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-[#0e7a5a] px-3 text-[11px] font-semibold !text-white transition hover:bg-[#0a6149]"
                      href={pageHref(params, page + 1)}
                    >
                      Next
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </nav>
            )}

          </section>
        </div>
      </div>
    </main>
  );
}
