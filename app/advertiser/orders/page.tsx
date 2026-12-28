import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  Download,
  ShoppingCart,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type OrdersSearchParams = { status?: string | string[] };
type OrdersFilter = "all" | "needs-you" | "in-progress" | "in-dispute" | "completed";

const needsActionStatuses = new Set(["CONTENT_SUBMITTED", "PUBLISHED"]);
const inProgressStatuses = new Set(["CONFIRMED", "IN_PROGRESS", "REVISION_REQUESTED", "APPROVED"]);
const terminalStatuses = new Set(["COMPLETED", "CANCELLED"]);

export default function AdvertiserOrdersPage({
  searchParams,
}: {
  searchParams: Promise<OrdersSearchParams>;
}) {
  return (
    <Suspense fallback={<div className="min-h-full w-full bg-[#f3f6f4]" aria-busy="true" />}>
      <AdvertiserOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

function dueDate(createdAt: Date, deliveryDays: number) {
  const date = new Date(createdAt);
  date.setDate(date.getDate() + deliveryDays);
  return date;
}

function isOverdue(order: { createdAt: Date; agreedDeliveryTimeDays: number; status: string }) {
  if (terminalStatuses.has(order.status)) return false;
  const due = dueDate(order.createdAt, order.agreedDeliveryTimeDays);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

function matchesFilter(
  order: { status: string; createdAt: Date; agreedDeliveryTimeDays: number },
  filter: OrdersFilter,
) {
  if (filter === "needs-you") return needsActionStatuses.has(order.status);
  if (filter === "in-progress") return inProgressStatuses.has(order.status);
  if (filter === "in-dispute") return order.status === "CANCELLATION_REQUESTED";
  if (filter === "completed") return terminalStatuses.has(order.status);
  return true;
}

async function AdvertiserOrdersContent({
  searchParams,
}: {
  searchParams: Promise<OrdersSearchParams>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const orders = await prisma.order.findMany({
    where: { advertiserId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteNameSnapshot: true,
      websiteUrlSnapshot: true,
      serviceNameSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      agreedDeliveryTimeDays: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
    },
  });

  const params = await searchParams;
  const validFilters: OrdersFilter[] = ["all", "needs-you", "in-progress", "in-dispute", "completed"];
  const requestedFilter = Array.isArray(params.status) ? params.status[0] : params.status;
  const activeFilter: OrdersFilter = validFilters.includes(requestedFilter as OrdersFilter)
    ? requestedFilter as OrdersFilter
    : "all";
  const tabs: { id: OrdersFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "needs-you", label: "Needs you" },
    { id: "in-progress", label: "In progress" },
    { id: "in-dispute", label: "In dispute" },
    { id: "completed", label: "Completed" },
  ];
  const visibleOrders = orders.filter((order) => matchesFilter(order, activeFilter));
  const money = (amount: number, currency: string) => new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(amount);
  const tabCount = (filter: OrdersFilter) => orders.filter((order) => matchesFilter(order, filter)).length;

  return (
    <section className="min-h-full bg-[#f3f6f4] px-4 py-5 text-[#12211c] antialiased sm:px-6 lg:px-8 lg:py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[25px] font-bold leading-tight text-[#12211c]">Orders</h1>
        <div className="flex items-center gap-2">
          <a
            href="/api/advertiser/orders/export"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-3.5 text-[12px] font-semibold text-[#263d35] transition-colors hover:bg-[#f7faf8] sm:px-4"
          >
            <Download size={15} />
            Download CSV
          </a>
          <Link
            href="/advertiser/cart"
            aria-label="Open cart"
            title="Open cart"
            className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] transition-colors hover:bg-[#f7faf8]"
          >
            <ShoppingCart size={17} />
          </Link>
        </div>
      </header>

      <nav aria-label="Filter orders" className="mb-5 flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const selected = activeFilter === tab.id;
          const href = tab.id === "all" ? "/advertiser/orders" : `/advertiser/orders?status=${tab.id}`;
          return (
            <Link
              key={tab.id}
              href={href}
              aria-current={selected ? "page" : undefined}
              className={`inline-flex min-h-[41px] items-center gap-1.5 rounded-xl border px-3.5 text-[12px] font-semibold transition-colors ${
                selected
                  ? "border-[#0b3027] bg-[#0b3027] !text-white"
                  : "border-[#d8e2dc] bg-white text-[#263d35] hover:bg-[#f7faf8]"
              }`}
            >
              {tab.label} <span className={selected ? "!text-white/75" : "text-[#75837c]"}>{tabCount(tab.id)}</span>
            </Link>
          );
        })}
      </nav>

      {visibleOrders.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-[#dfe7e2] bg-white">
          <table className="w-full min-w-[790px] border-collapse text-left">
            <thead className="bg-[#f3f7f4] text-[11px] font-semibold text-[#60716a]">
              <tr>
                <th scope="col" className="h-10 px-4">Order</th>
                <th scope="col" className="px-4">Website</th>
                <th scope="col" className="px-4">Due</th>
                <th scope="col" className="px-4">Status</th>
                <th scope="col" className="px-4 text-right">Paid</th>
                <th scope="col" className="w-[112px] px-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((order) => {
                const overdue = isOverdue(order);
                const needsAction = needsActionStatuses.has(order.status);
                const statusLabel = order.status === "CANCELLATION_REQUESTED"
                  ? "In dispute"
                  : order.status === "CONTENT_SUBMITTED"
                    ? "Review draft"
                    : overdue
                      ? "Overdue"
                      : order.status === "COMPLETED"
                        ? "Completed"
                        : order.status === "CANCELLED"
                          ? "Cancelled"
                          : order.status === "REVISION_REQUESTED"
                            ? "Revision requested"
                            : "In progress";
                const statusClass = order.status === "COMPLETED"
                  ? "bg-[#e3f3e9] text-[#14704d]"
                  : order.status === "CANCELLED" || order.status === "CANCELLATION_REQUESTED" || overdue
                    ? "bg-[#fde9e6] text-[#b63d32]"
                    : order.status === "CONTENT_SUBMITTED"
                      ? "bg-[#fff2d9] text-[#9b6500]"
                      : "bg-[#e7efff] text-[#315fb1]";
                const actionLabel = needsAction ? "Review" : overdue ? "Get help" : "Open";
                const due = dueDate(order.createdAt, order.agreedDeliveryTimeDays);

                return (
                  <tr key={order.id} className="border-t border-[#edf1ee] text-[12px] text-[#24352e] hover:bg-[#fcfdfc]">
                    <td className="px-4 py-3.5">
                      <p className="max-w-[360px] truncate font-semibold text-[#1b2b25]">{order.serviceNameSnapshot}</p>
                      <p className="mt-1 text-[11px] text-[#75837c]">LL-{order.id.slice(-4).toUpperCase()}</p>
                    </td>
                    <td className="max-w-[210px] truncate px-4 py-3.5">{order.websiteNameSnapshot}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {due.toLocaleDateString("en", { day: "numeric", month: "long" })}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium tabular-nums">
                      {money(Number(order.agreedPrice), order.agreedCurrency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/advertiser/orders/${order.id}`}
                        className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border px-3.5 text-[12px] font-semibold transition-colors ${
                          needsAction
                            ? "border-[#0d805d] bg-[#0d805d] !text-white hover:bg-[#096a4d]"
                            : "border-[#d8e2dc] bg-white text-[#263d35] hover:bg-[#f5f8f6]"
                        }`}
                      >
                        {actionLabel}
                        {needsAction && <ArrowRight size={13} />}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-[#dfe7e2] bg-white px-5 py-16 text-center">
          <h2 className="text-[16px] font-semibold text-[#203d33]">
            {orders.length === 0 ? "No orders yet" : "No orders in this group"}
          </h2>
          <p className="mt-2 text-[12px] text-[#718078]">
            {orders.length === 0
              ? "Orders from your marketplace purchases will appear here."
              : "Choose another filter to see your orders."}
          </p>
        </div>
      )}
    </section>
  );
}