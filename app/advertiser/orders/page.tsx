import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  CalendarDays,
  ShoppingBag,
  Package,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/advertiser/OrderStatusBadge";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserOrdersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#f3f6f4]" aria-busy="true" />}>
      <AdvertiserOrdersContent />
    </Suspense>
  );
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
}

async function AdvertiserOrdersContent() {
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
      createdAt: true,
      status: true,
      paymentStatus: true,
    },
  });

  const orderCount = orders.length;
  const latestOrder = orders[0];
  const totalSpent = orders.reduce((total, order) => total + Number(order.agreedPrice), 0);
  const activeCount = orders.filter((order) => order.status !== "COMPLETED" && order.status !== "CANCELLED").length;
  const completedCount = orders.filter((order) => order.status === "COMPLETED").length;
  const formatCurrency = (amount: number, currency: string) => new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  const formatCurrencyFull = (amount: number, currency: string) => new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(amount);

  return (
    <main className="h-full w-full overflow-y-auto bg-[#f3f6f4] px-4 py-6 text-[#12211c] antialiased sm:px-6 lg:px-8 lg:py-8 xl:px-10">
{/* Header row */}
<div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
  <div>
    <h1 className="text-[26px] font-bold tracking-[-0.8px] text-[#12211c] sm:text-[28px]">
      My orders
    </h1>
    <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#718078]">
      Track your publishing purchases, payment progress, and delivery
      status in one place.
    </p>
  </div>

  <Link
    href="/advertiser/marketplace"
    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[13px] font-bold text-white shadow-[0_6px_16px_-8px_rgba(14,122,90,0.55)] transition-all hover:bg-[#0a6149]"
  >
    <ShoppingBag size={16} />
    Browse marketplace
  </Link>
</div>

{/* Stats cards */}
<div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
  {/* Total orders */}
  <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-[13px] font-medium text-[#5f6f69]">
        Total orders
      </span>
      <Package size={18} className="text-[#0e7a5a]" />
    </div>
    <p className="text-[28px] font-bold tracking-tight tabular-nums text-[#12211c]">
      {orderCount}
    </p>
    <p className="mt-1 text-[12px] text-[#82918b]">
      {activeCount} active · {completedCount} completed
    </p>
  </div>

  {/* Total order value */}
  <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-[13px] font-medium text-[#5f6f69]">
        Total order value
      </span>
      <span className="text-[#0e7a5a]">$</span>
    </div>
    <p className="text-[28px] font-bold tracking-tight tabular-nums text-[#12211c]">
      {formatCurrency(
        totalSpent,
        latestOrder?.agreedCurrency || "USD",
      )}
    </p>
    <p className="mt-1 text-[12px] text-[#82918b]">
      Combined purchase total
    </p>
  </div>

  {/* Latest order */}
  <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-[13px] font-medium text-[#5f6f69]">
        Latest order
      </span>
      <CalendarDays size={18} className="text-[#0e7a5a]" />
    </div>
    <p className="text-[28px] font-bold tracking-tight text-[#12211c]">
      {latestOrder ? formatDate(latestOrder.createdAt) : "—"}
    </p>
    <p className="mt-1 truncate text-[12px] text-[#82918b]">
      {latestOrder
        ? `${latestOrder.websiteNameSnapshot} · ${formatCurrencyFull(
            Number(latestOrder.agreedPrice),
            latestOrder.agreedCurrency,
          )}`
        : "No orders yet"}
    </p>
  </div>
</div>

{/* Order history */}
<section>
  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h2 className="text-[16px] font-bold text-[#12211c]">
        Order history
      </h2>
      <p className="mt-0.5 text-[12px] text-[#82918b]">
        Select any order to review content briefs, deliverables, and
        payment receipts.
      </p>
    </div>

    {/* Filter pills */}
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#0e7a5a] px-3.5 py-1.5 text-[12px] font-semibold text-white"
      >
        All
        <span className="opacity-80">({orderCount})</span>
      </button>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe2] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#5f6f69] transition-colors hover:bg-[#f0f7f3]"
      >
        Active
        <span className="opacity-70">({activeCount})</span>
      </button>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe2] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#5f6f69] transition-colors hover:bg-[#f0f7f3]"
      >
        Completed
        <span className="opacity-70">({completedCount})</span>
      </button>
    </div>
  </div>

  {orderCount > 0 ? (
    <div className="space-y-3">
      {orders.map((order) => {
        const initial =
          order.websiteNameSnapshot.trim().charAt(0).toUpperCase() ||
          "L";

        return (
          <article
            key={order.id}
            className="group flex flex-col gap-4 rounded-2xl border border-[#e0e7e3] bg-white p-4 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.06)] transition-all hover:border-[#c5d9ce] hover:shadow-[0_8px_24px_-12px_rgba(14,122,90,0.18)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5"
          >
            {/* Left: avatar + details */}
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a]">
                {initial}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-bold tracking-[-0.2px] text-[#203d33]">
                    {order.serviceNameSnapshot}
                  </h3>
                  <OrderStatusBadge status={order.status} />
                  <OrderStatusBadge
                    status={order.paymentStatus}
                    kind="payment"
                  />
                </div>

                <p className="mt-1 truncate text-[12px] font-medium text-[#5f6f69]">
                  {order.websiteNameSnapshot}
                  {order.websiteUrlSnapshot && (
                    <span className="text-[#82918b]">
                      {" "}
                      · {order.websiteUrlSnapshot.replace(/^https?:\/\//, "")}
                    </span>
                  )}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#82918b]">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} />
                    {formatDate(order.createdAt)}
                  </span>
                  <span className="font-mono">
                    {order.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: price + action */}
            <div className="flex items-center justify-between gap-4 border-t border-[#edf0ee] pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-[11px] font-medium text-[#82918b]">
                  Order value
                </p>
                <p className="text-[18px] font-bold tabular-nums tracking-tight text-[#203d33]">
                  {formatCurrencyFull(
                    Number(order.agreedPrice),
                    order.agreedCurrency,
                  )}
                </p>
              </div>

              <Link
                href={`/advertiser/orders/${order.id}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0e7a5a] px-3.5 text-[12px] font-bold text-white transition-all hover:bg-[#0a6149]"
              >
                View details
                <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  ) : (
    /* Empty state */
    <div className="rounded-2xl border border-dashed border-[#c5d9ce] bg-white px-6 py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0f7f3] text-[#0e7a5a]">
        <Package size={28} strokeWidth={1.5} />
      </div>
      <h3 className="mt-5 text-[18px] font-bold text-[#12211c]">
        No orders yet
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-[#718078]">
        Your service purchases will appear here. Explore the
        marketplace to find publishers and place your first order.
      </p>
      <Link
        href="/advertiser/marketplace"
        className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[13px] font-bold !text-white transition-all hover:bg-[#0a6149]"
      >
        <ShoppingBag size={16} />
        Browse marketplace  
      </Link>
    </div>
  )}
</section>

{/* Footer note */}
<p className="mt-10 text-center text-[11px] text-[#a0aaa5]">
  © {new Date().getFullYear()} LinkLedger
</p>
    </main>
  );
}