import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bell, Inbox } from "lucide-react";
import type { OrderStatus } from "@/generated/prisma/enums";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ORDER_VIEWS = ["needs-you", "in-progress", "completed", "cancelled"] as const;
type OrderView = (typeof ORDER_VIEWS)[number];

const VIEW_STATUSES: Record<OrderView, OrderStatus[]> = {
  "needs-you": ["CONFIRMED",  "REVISION_REQUESTED", "APPROVED"],
  "in-progress": ["CONTENT_SUBMITTED", "IN_PROGRESS","PUBLISHED", "CANCELLATION_REQUESTED"],
  completed: ["COMPLETED"],
  cancelled: ["CANCELLED"],
};

const VIEW_LABELS: Record<OrderView, string> = {
  "needs-you": "Needs you",
  "in-progress": "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatCurrency(amount: number | string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount));
}

function formatDueDate(order: {
  paymentCapturedAt: Date | null;
  createdAt: Date;
  agreedDeliveryTimeDays: number;
}) {
  const dueDate = new Date(order.paymentCapturedAt ?? order.createdAt);
  dueDate.setUTCDate(dueDate.getUTCDate() + order.agreedDeliveryTimeDays);
  return dueDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

function statusLabel(status: OrderStatus) {
  const labels: Record<OrderStatus, string> = {
    CONFIRMED: "To start",
    IN_PROGRESS: "In progress",
    CONTENT_SUBMITTED: "Draft sent",
    REVISION_REQUESTED: "Changes requested",
    APPROVED: "Ready to publish",
    PUBLISHED: "Live, waiting for confirmation",
    COMPLETED: "Completed",
    CANCELLATION_REQUESTED: "Cancellation requested",
    CANCELLED: "Cancelled",
  };
  return labels[status];
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = status === "CONFIRMED" || status === "IN_PROGRESS"
    ? "bg-[#e6efff] text-[#24599c]"
    : status === "CONTENT_SUBMITTED" || status === "PUBLISHED" || status === "APPROVED"
      ? "bg-[#f0e8ff] text-[#6537b8]"
      : status === "COMPLETED"
        ? "bg-[#e5f3eb] text-[#16734e]"
        : status === "REVISION_REQUESTED" || status === "CANCELLATION_REQUESTED"
          ? "bg-[#fff1d5] text-[#98620d]"
          : "bg-[#edf0ee] text-[#52616a]";

  return <span className={`inline-flex max-w-full rounded-full px-2.5 py-1.5 text-[11px] font-semibold leading-4 ${tone}`}>{statusLabel(status)}</span>;
}

function OrderLoading() {
  return (
    <main className="min-h-full animate-pulse bg-[#f2f7f4] px-5 py-6" aria-busy="true">
      <div className="h-8 w-32 rounded-lg bg-[#e5ebe8]" />
      <div className="mt-7 h-11 w-[500px] max-w-full rounded-xl bg-[#e5ebe8]" />
      <div className="mt-6 h-80 rounded-2xl bg-white" />
    </main>
  );
}

export default function PublisherOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<OrderLoading />}>
      <PublisherOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherOrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  await connection();
  const [publisher, params] = await Promise.all([requirePublisherProfile(), searchParams]);
  const requestedView = Array.isArray(params.view) ? params.view[0] : params.view;
  const activeView: OrderView = ORDER_VIEWS.includes(requestedView as OrderView)
    ? requestedView as OrderView
    : "needs-you";
  
  const allOrders = await prisma.order.findMany({
    where: {
      paymentStatus: "PAID",
      website: { publisherProfile: { userId: publisher.id } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      topic: true,
      websiteNameSnapshot: true,
      serviceNameSnapshot: true,
      serviceTypeSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      agreedDeliveryTimeDays: true,
      status: true,
      createdAt: true,
      paymentCapturedAt: true,
      walletTransactions: {
        where: { type: { in: ["ORDER_EARNING", "REFUND_DEDUCTION"] } },
        select: { type: true, status: true, amount: true, currency: true },
      },
      advertiser: { select: { fullName: true } },
    },
  });

  const counts: Record<OrderView, number> = {
    "needs-you": allOrders.filter((order) => VIEW_STATUSES["needs-you"].includes(order.status)).length,
    "in-progress": allOrders.filter((order) => VIEW_STATUSES["in-progress"].includes(order.status)).length,
    completed: allOrders.filter((order) => order.status === "COMPLETED").length,
    cancelled: allOrders.filter((order) => order.status === "CANCELLED").length,
  };
  const visibleOrders = allOrders.filter((order) => VIEW_STATUSES[activeView].includes(order.status));

  return (
    <main className="min-h-full w-full bg-[#f2f7f4] px-4 py-5 text-[#12211c] antialiased sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-bold tracking-[-0.7px]">Orders</h1>
        <Link
          href="/publisher/requests"
          aria-label="Requests and notifications"
          title="Requests and notifications"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#d0ddd5] bg-white text-[#19382d] transition-colors hover:bg-[#f8fbf9]"
        >
          <Bell size={18} />
        </Link>
      </header>

      <nav aria-label="Order status" className="mt-7 flex flex-wrap gap-2">
        {ORDER_VIEWS.map((view) => (
          <Link
            key={view}
            href={view === "needs-you" ? "/publisher/orders" : `/publisher/orders?view=${view}`}
            aria-current={activeView === view ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-4 text-[13px] font-semibold transition-colors ${activeView === view ? "border-[#0b3025] bg-[#0b3025] !text-white" : "border-[#d0ddd5] bg-white text-[#21372e] hover:bg-[#f8fbf9]"}`}
          >
            {VIEW_LABELS[view]} <span className="tabular-nums">{counts[view]}</span>
          </Link>
        ))}
      </nav>

      {visibleOrders.length ? (
        <section aria-label={`${VIEW_LABELS[activeView]} orders`} className="mt-6 overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
              <thead className="bg-[#f2f7f4] text-[12px] font-semibold text-[#52645c]">
                <tr>
                  <th className="w-[27%] px-3 py-3.5">Order</th>
                  <th className="w-[19%] px-3 py-3.5">Advertiser</th>
                  <th className="w-[12%] px-3 py-3.5">Due</th>
                  <th className="w-[20%] px-3 py-3.5">Status</th>
                  <th className="w-[12%] px-3 py-3.5 text-right">You earn</th>
                  <th className="w-[10%] px-3 py-3.5 text-right"><span className="sr-only">Open order</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eeea]">
                {visibleOrders.map((order) => {
                  const earningRows = order.walletTransactions.filter((transaction) => transaction.type === "ORDER_EARNING");
                  const refundTotal = order.walletTransactions
                    .filter((transaction) => transaction.type === "REFUND_DEDUCTION" && transaction.status === "COMPLETED")
                    .reduce((total, transaction) => total + Number(transaction.amount), 0);
                  const ledgerEarning = earningRows.reduce((total, transaction) => total + Number(transaction.amount), 0);
                  const earningTotal = earningRows.length
                    ? Math.max(0, ledgerEarning - refundTotal)
                    : Number(order.agreedPrice);
                  const earningCurrency = earningRows[0]?.currency ?? order.agreedCurrency;
                  const publisherCanAct = VIEW_STATUSES["needs-you"].includes(order.status);
                  const title = order.topic?.trim() || order.websiteNameSnapshot;

                  return (
                    <tr key={order.id} className="text-[13px] transition-colors hover:bg-[#fbfcfb]">
                      <td className="max-w-0 px-3 py-4">
                        <span className="block truncate font-bold text-[#12211c]">{title}</span>
                        <span className="mt-1 block truncate text-[12px] text-[#718078]">{shortOrderId(order.id)}, {order.serviceNameSnapshot || order.websiteNameSnapshot}</span>
                      </td>
                      <td className="truncate px-3 py-4 font-medium text-[#20372d]">{order.advertiser.fullName}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#20372d]">{formatDueDate(order)}</td>
                      <td className="px-3 py-4"><StatusBadge status={order.status} /></td>
                      <td className="whitespace-nowrap px-3 py-4 text-right font-medium tabular-nums text-[#12211c]">{formatCurrency(Math.max(0, earningTotal), earningCurrency)}</td>
                      <td className="px-3 py-4 text-right">
                        <Link
                          href={`/publisher/orders/${order.id}`}
                          className={`inline-flex min-h-10 items-center justify-center rounded-xl border px-4 text-[12px] font-semibold transition-colors ${publisherCanAct ? "border-[#0d8062] bg-[#0d8062] !text-white hover:bg-[#096a50]" : "border-[#d0ddd5] bg-white text-[#20372d] hover:bg-[#f6faf7]"}`}
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-2xl border border-dashed border-[#cbdcd1] bg-white px-6 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]"><Inbox size={22} /></div>
          <h2 className="mt-4 text-[16px] font-semibold text-[#20372d]">No orders {activeView === "needs-you" ? "need your attention" : `in ${VIEW_LABELS[activeView].toLowerCase()}`}</h2>
          <p className="mt-1.5 text-[13px] text-[#718078]">Orders in this stage will appear here.</p>
        </section>
      )}

      <footer className="mt-10 border-t border-[#e0e7e3] pt-5 text-center text-[11px] text-[#8a9791]">© 2026 LinkLedger</footer>
    </main>
  );
}
