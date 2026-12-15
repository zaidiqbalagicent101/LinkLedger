import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  FileText,
  Inbox,
} from "lucide-react";

import type { OrderStatus, PublisherServiceType } from "@/generated/prisma/enums";
import { formatServiceType } from "@/components/publisher/service-options";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatDate(date: Date) {
  return date.toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(amount: number | string | { toString(): string }, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency || "USD",
  }).format(Number(amount));
}

type PublisherOrdersSearchParams = {
  from?: string;
  to?: string;
  status?: string;
  serviceType?: string;
};

function parseDate(value?: string, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return undefined;
  }

  if (endOfDay) date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "pending") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#f0dfb9] bg-[#fff8e9] px-2.5 py-1 text-[11px] font-semibold text-[#936313]">
        Pending
      </span>
    );
  }
  if (s === "confirmed") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#cfe0f5] bg-[#eef5ff] px-2.5 py-1 text-[11px] font-semibold text-[#2f5f9e]">
        Confirmed
      </span>
    );
  }
  if (s === "completed") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#cce9dc] bg-[#eaf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#0a6149]">
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#e5eae8] bg-[#f6f8f7] px-2.5 py-1 text-[11px] font-semibold text-[#5f6f69]">
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function PublisherOrdersPage({
  searchParams,
}: {
  searchParams: Promise<PublisherOrdersSearchParams>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f3f6f4]" aria-busy="true" />}>
      <PublisherOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherOrdersContent({
  searchParams,
}: {
  searchParams: Promise<PublisherOrdersSearchParams>;
}) {
  await connection();

  const user = await requirePublisherProfile();
  const params = await searchParams;

  const fromDate = parseDate(params.from);
  const toDateExclusive = parseDate(params.to, true);
  const statusFilter = params.status?.trim() ?? "";
  const serviceTypeFilter = params.serviceType?.trim() ?? "";

  const ownershipWhere = {
    website: {
      publisherProfile: {
        userId: user.id,
      },
    },
  };

  const [availableStatuses, availableServiceTypes, allOrdersForStats] = await Promise.all([
    prisma.order.findMany({
      where: ownershipWhere,
      distinct: ["status"],
      select: { status: true },
    }),
    prisma.order.findMany({
      where: ownershipWhere,
      distinct: ["serviceTypeSnapshot"],
      select: { serviceTypeSnapshot: true },
    }),
    // Unfiltered for top-level stats
    prisma.order.findMany({
      where: ownershipWhere,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        createdAt: true,
        agreedPrice: true,
        agreedCurrency: true,
        websiteNameSnapshot: true,
      },
    }),
  ]);

  const validStatuses = availableStatuses.map((item) => item.status);
  const validServiceTypes = availableServiceTypes.map((item) => item.serviceTypeSnapshot);

  const filters: {
    createdAt?: { gte?: Date; lt?: Date };
    status?: OrderStatus;
    serviceTypeSnapshot?: PublisherServiceType;
  } = {};

  if (fromDate || toDateExclusive) {
    filters.createdAt = {};
    if (fromDate) filters.createdAt.gte = fromDate;
    if (toDateExclusive) filters.createdAt.lt = toDateExclusive;
  }

  if (statusFilter && validStatuses.includes(statusFilter as OrderStatus)) {
    filters.status = statusFilter as OrderStatus;
  }

  if (
    serviceTypeFilter &&
    validServiceTypes.includes(serviceTypeFilter as PublisherServiceType)
  ) {
    filters.serviceTypeSnapshot = serviceTypeFilter as PublisherServiceType;
  }

  const hasActiveFilters = Boolean(
    fromDate || toDateExclusive || filters.status || filters.serviceTypeSnapshot,
  );

  const orders = await prisma.order.findMany({
    where: {
      ...ownershipWhere,
      ...filters,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteNameSnapshot: true,
      serviceNameSnapshot: true,
      serviceTypeSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      topic: true,
      anchorText: true,
      status: true,
      createdAt: true,
      advertiser: {
        select: {
          fullName: true,
          email: true,
        },
      },
    },
  });

  // Stats from unfiltered set
  const totalOrders = allOrdersForStats.length;
  const awaitingAction = allOrdersForStats.filter(
    (o) => o.status.toLowerCase() === "pending",
  ).length;
  const latestOrder = allOrdersForStats[0];

  // Status counts for the pill filters (based on current filtered result or all)
  const statusCounts = {
    all: orders.length,
    pending: orders.filter((o) => o.status.toLowerCase() === "pending").length,
    confirmed: orders.filter((o) => o.status.toLowerCase() === "confirmed").length,
    completed: orders.filter((o) => o.status.toLowerCase() === "completed").length,
  };

  const currentStatus = statusFilter.toLowerCase() || "all";

  return (
    <main className="h-full w-full overflow-y-auto bg-[#f3f6f4] text-[#12211c]">
        <div className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {/* Page header */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-[26px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                  Incoming orders
                </h1>
                <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#6b7c75]">
                  Review purchases placed for your websites, including orders with pending payment.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#dcebe2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0a6149]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0e7a5a]" />
                </span>
                All orders synced
              </div>
            </div>

            {/* Stats row */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#6b7c75]">Orders received</span>
                  <FileText size={18} className="text-[#0e7a5a]" />
                </div>
                <div className="mt-3 text-[28px] font-bold tracking-tight tabular-nums">
                  {totalOrders}
                </div>
                <div className="mt-1 text-[12px] text-[#6b7c75]">
                  {orders.length} shown from current filters
                </div>
              </div>

              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#6b7c75]">Awaiting action</span>
                  <Clock3 size={18} className="text-[#0e7a5a]" />
                </div>
                <div className="mt-3 text-[28px] font-bold tracking-tight tabular-nums">
                  {awaitingAction}
                </div>
                <div className="mt-1 text-[12px] text-[#6b7c75]">
                  Pending review or fulfillment
                </div>
              </div>

              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#6b7c75]">Latest order</span>
                  <CalendarDays size={18} className="text-[#0e7a5a]" />
                </div>
                <div className="mt-3 text-[22px] font-bold tracking-tight">
                  {latestOrder ? formatDate(latestOrder.createdAt) : "—"}
                </div>
                <div className="mt-1 truncate text-[12px] text-[#6b7c75]">
                  {latestOrder
                    ? `${latestOrder.websiteNameSnapshot} · ${formatPrice(latestOrder.agreedPrice, latestOrder.agreedCurrency)}`
                    : "No orders yet"}
                </div>
              </div>
            </div>

            {/* Filters row */}
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Status pills */}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/publisher/orders"
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold transition ${
                    currentStatus === "all"
                      ? "bg-[#0e7a5a] !text-white"
                      : "border border-[#e0e7e3] bg-white text-[#5f6f69] hover:bg-[#f3f8f5]"
                  }`}
                >
                  All ({statusCounts.all})
                </Link>
                <Link
                  href="/publisher/orders?status=PENDING"
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold transition ${
                    currentStatus === "pending"
                      ? "bg-[#0e7a5a] text-white"
                      : "border border-[#e0e7e3] bg-white text-[#5f6f69] hover:bg-[#f3f8f5]"
                  }`}
                >
                  Pending ({statusCounts.pending})
                </Link>
                <Link
                  href="/publisher/orders?status=CONFIRMED"
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold transition ${
                    currentStatus === "confirmed"
                      ? "bg-[#0e7a5a] text-white"
                      : "border border-[#e0e7e3] bg-white text-[#5f6f69] hover:bg-[#f3f8f5]"
                  }`}
                >
                  Confirmed ({statusCounts.confirmed})
                </Link>
                <Link
                  href="/publisher/orders?status=COMPLETED"
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold transition ${
                    currentStatus === "completed"
                      ? "bg-[#0e7a5a] text-white"
                      : "border border-[#e0e7e3] bg-white text-[#5f6f69] hover:bg-[#f3f8f5]"
                  }`}
                >
                  Completed ({statusCounts.completed})
                </Link>
              </div>

              {/* Service + date filters (simple) */}
              <form method="GET" action="/publisher/orders" className="flex flex-wrap items-center gap-2">
                {statusFilter && (
                  <input type="hidden" name="status" value={statusFilter} />
                )}
                <select
                  name="serviceType"
                  defaultValue={serviceTypeFilter}
                  className="h-8 rounded-full border border-[#e0e7e3] bg-white px-3 text-[12px] font-medium text-[#5f6f69] outline-none focus:border-[#0e7a5a]"
                >
                  <option value="">All services</option>
                  {validServiceTypes.map((st) => (
                    <option key={st} value={st}>
                      {formatServiceType(st)}
                    </option>
                  ))}
                </select>
                <select
                  name="from"
                  defaultValue={params.from ?? ""}
                  className="h-8 rounded-full border border-[#e0e7e3] bg-white px-3 text-[12px] font-medium text-[#5f6f69] outline-none focus:border-[#0e7a5a]"
                >
                  <option value="">All time</option>
                  <option value={new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)}>
                    Last 30 days
                  </option>
                  <option value={new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)}>
                    Last 7 days
                  </option>
                </select>
                <button
                  type="submit"
                  className="h-8 rounded-full bg-[#0e7a5a] px-3.5 text-[12px] font-semibold text-white hover:bg-[#0a6149]"
                >
                  Apply
                </button>
                {hasActiveFilters && (
                  <Link
                    href="/publisher/orders"
                    className="text-[12px] font-semibold text-[#0e7a5a] hover:text-[#0a6149]"
                  >
                    Clear
                  </Link>
                )}
              </form>
            </div>

            {/* Orders list */}
            {orders.length === 0 ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#c5d9ce] bg-white/60 px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf6f0] text-[#0e7a5a]">
                  <Inbox size={28} />
                </div>
                <h3 className="mt-5 text-[18px] font-bold">
                  {hasActiveFilters ? "No matching orders" : "No incoming orders"}
                </h3>
                <p className="mt-2 max-w-sm text-[13px] text-[#6b7c75]">
                  {hasActiveFilters
                    ? "Try changing the status or date range."
                    : "Purchases for your websites will appear here once advertisers place orders."}
                </p>
                {hasActiveFilters && (
                  <Link
                    href="/publisher/orders"
                    className="mt-5 inline-flex h-9 items-center rounded-xl border border-[#cfe2d8] px-4 text-[13px] font-semibold text-[#0e7a5a] hover:bg-[#f3f8f5]"
                  >
                    Clear filters
                  </Link>
                )}
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.04)] md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-[#edf0ee] bg-[#f8faf9] text-[11px] font-semibold uppercase tracking-wide text-[#6b7c75]">
                          <th className="px-5 py-3.5">Website & service</th>
                          <th className="px-4 py-3.5">Advertiser</th>
                          <th className="px-4 py-3.5">Topic & anchor</th>
                          <th className="px-4 py-3.5">Price</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Received</th>
                          <th className="px-5 py-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-t border-[#edf0ee] transition-colors hover:bg-[#fafcfb]"
                          >
                            <td className="px-5 py-4 align-middle">
                              <div className="text-[14px] font-semibold text-[#12211c]">
                                {order.websiteNameSnapshot}
                              </div>
                              <div className="mt-0.5 text-[12px] text-[#6b7c75]">
                                {order.serviceNameSnapshot}
                              </div>
                              <div className="mt-1.5 inline-block rounded-md bg-[#eaf6f0] px-2 py-0.5 text-[11px] font-medium text-[#0a6149]">
                                {formatServiceType(order.serviceTypeSnapshot)}
                              </div>
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <div className="text-[13px] font-semibold text-[#12211c]">
                                {order.advertiser.fullName}
                              </div>
                              <div className="mt-0.5 break-all text-[12px] text-[#6b7c75]">
                                {order.advertiser.email}
                              </div>
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <div className="max-w-[220px]">
                                <div className="text-[13px] font-medium text-[#12211c]">
                                  {order.topic?.trim() || "—"}
                                </div>
                                <div className="mt-0.5 text-[12px] text-[#6b7c75]">
                                  {order.anchorText?.trim()
                                    ? `Anchor: ${order.anchorText}`
                                    : "No anchor"}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <span className="text-[14px] font-semibold tabular-nums text-[#12211c]">
                                {formatPrice(order.agreedPrice, order.agreedCurrency)}
                              </span>
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <StatusBadge status={order.status} />
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <span className="whitespace-nowrap text-[12px] text-[#6b7c75]">
                                {formatDate(order.createdAt)}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right align-middle">
                              <Link
                                href={`/publisher/orders/${order.id}`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0e7a5a] px-3.5 text-[12px] font-semibold !text-white transition hover:bg-[#0a6149]"
                              >
                                Details
                                <ArrowRight size={13} />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile cards */}
                <div className="space-y-3 md:hidden">
                  {orders.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-[#e0e7e3] bg-white p-4 shadow-[0_1px_3px_rgba(18,33,28,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[14px] font-bold text-[#12211c]">
                            {order.websiteNameSnapshot}
                          </div>
                          <div className="mt-0.5 text-[12px] text-[#6b7c75]">
                            {order.serviceNameSnapshot} · {order.advertiser.fullName}
                          </div>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>

                      <div className="mt-3 rounded-xl bg-[#f6f9f7] px-3 py-2.5">
                        <div className="text-[13px] font-medium text-[#12211c]">
                          {order.topic?.trim() || "No topic"}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#6b7c75]">
                          {order.anchorText?.trim()
                            ? `Anchor: ${order.anchorText}`
                            : "No anchor"}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div>
                          <div className="text-[15px] font-bold tabular-nums">
                            {formatPrice(order.agreedPrice, order.agreedCurrency)}
                          </div>
                          <div className="text-[11px] text-[#6b7c75]">
                            {formatDate(order.createdAt)}
                          </div>
                        </div>
                        <Link
                          href={`/publisher/orders/${order.id}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0e7a5a] px-3.5 text-[12px] font-semibold text-white"
                        >
                          Details
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            <p className="mt-8 text-center text-[11px] text-[#8a9791]">
              © 2026 LinkLedger
            </p>
          </div>
    </main>
  );
}