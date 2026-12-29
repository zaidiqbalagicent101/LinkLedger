import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bell, Download, ShoppingCart } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getCurrencyMinorUnitExponent } from "@/lib/money";
import { prisma } from "@/lib/prisma";

type BillingSearchParams = { tab?: string | string[] };
type BillingTab = "receipts" | "held";

type PaymentOrder = {
  id: string;
  serviceNameSnapshot: string;
  websiteNameSnapshot: string;
  paymentStatus: "PAID" | "REFUNDED";
  paymentAmount: number | null;
  paymentCurrency: string | null;
  agreedCurrency: string;
  paymentCapturedAt: Date | null;
  paymentRefundedAt: Date | null;
  createdAt: Date;
  status: string;
  agreedDeliveryTimeDays: number;
  paymentAttempts: { provider: "STRIPE" | "RAZORPAY" }[];
};

export default function AdvertiserBillingPage({
  searchParams,
}: {
  searchParams: Promise<BillingSearchParams>;
}) {
  return (
    <Suspense fallback={<BillingLoading />}>
      <AdvertiserBillingContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdvertiserBillingContent({
  searchParams,
}: {
  searchParams: Promise<BillingSearchParams>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const params = await searchParams;
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const activeTab: BillingTab = requestedTab === "held" ? "held" : "receipts";
  const orders = await prisma.order.findMany({
    where: {
      advertiserId: user.id,
      paymentStatus: { in: ["PAID", "REFUNDED"] },
      paymentAmount: { not: null },
    },
    orderBy: [{ paymentCapturedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      serviceNameSnapshot: true,
      websiteNameSnapshot: true,
      paymentStatus: true,
      paymentAmount: true,
      paymentCurrency: true,
      agreedCurrency: true,
      paymentCapturedAt: true,
      paymentRefundedAt: true,
      createdAt: true,
      status: true,
      agreedDeliveryTimeDays: true,
      paymentAttempts: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { provider: true },
      },
    },
  }) as PaymentOrder[];

  const heldOrders = orders.filter((order) =>
    order.paymentStatus === "PAID" &&
    !order.paymentRefundedAt &&
    order.status !== "COMPLETED" &&
    order.status !== "CANCELLED",
  );
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const paidThisMonth = orders.filter((order) => {
    const date = order.paymentCapturedAt ?? order.createdAt;
    return order.paymentStatus === "PAID" && date >= monthStart;
  });
  const refundedThisMonth = orders.filter((order) =>
    order.paymentStatus === "REFUNDED" &&
    order.paymentRefundedAt !== null &&
    order.paymentRefundedAt >= monthStart,
  );
  const paidThisYear = orders.filter((order) => {
    const date = order.paymentCapturedAt ?? order.createdAt;
    return order.paymentStatus === "PAID" && date >= yearStart;
  });

  return (
    <main className="min-h-full bg-[#f3f6f4] px-4 py-5 text-[#12211c] antialiased sm:px-6 lg:px-8">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[25px] font-bold leading-tight">Billing</h1>
          <p className="mt-1 text-[13px] text-[#718078]">Every payment and refund, with a receipt.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a href="/api/advertiser/billing/export" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-3 text-[11px] font-semibold text-[#263d35] hover:bg-[#f7faf8] sm:px-4 sm:text-[12px]">
            <Download size={15} /> <span className="hidden sm:inline">Download all as CSV</span><span className="sm:hidden">CSV</span>
          </a>
          <Link href="/advertiser/cart" aria-label="Shopping cart" title="Shopping cart" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]"><ShoppingCart size={17} /></Link>
          <Link href="/advertiser/notifications" aria-label="Notifications" title="Notifications" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]"><Bell size={17} /></Link>
        </div>
      </header>

      <nav className="mb-5 flex gap-2" aria-label="Billing views">
        <BillingTabLink active={activeTab === "receipts"} href="/advertiser/billing">Receipts</BillingTabLink>
        <BillingTabLink active={activeTab === "held"} href="/advertiser/billing?tab=held">Held payments</BillingTabLink>
      </nav>

      <section className="grid overflow-hidden rounded-xl border border-[#dfe7e2] bg-white sm:grid-cols-3 sm:divide-x sm:divide-[#e1e9e4]" aria-label="Payment summary">
        <SummaryMetric label="Spent this month" value={sumByCurrency(paidThisMonth)} detail={`${paidThisMonth.length} ${paidThisMonth.length === 1 ? "order" : "orders"}`} />
        <SummaryMetric label="Refunded this month" value={sumByCurrency(refundedThisMonth)} detail={refundedThisMonth.length ? `${refundedThisMonth.length} ${refundedThisMonth.length === 1 ? "refund" : "refunds"}` : "No refunds"} />
        <SummaryMetric label="Spent this year" value={sumByCurrency(paidThisYear)} detail={`${paidThisYear.length} ${paidThisYear.length === 1 ? "order" : "orders"}`} />
      </section>

      {activeTab === "receipts" ? (
        orders.length > 0 ? (
          <div className="mt-5 overflow-x-auto rounded-xl border border-[#dfe7e2] bg-white">
            <table className="w-full min-w-[790px] border-collapse text-left text-[12px]">
              <thead className="bg-[#f3f7f4] text-[11px] font-semibold text-[#53665d]">
                <tr>
                  <th scope="col" className="h-10 w-[11%] px-4">Date</th>
                  <th scope="col" className="w-[34%] px-4">For</th>
                  <th scope="col" className="w-[18%] px-4">Method</th>
                  <th scope="col" className="w-[16%] px-4">Status</th>
                  <th scope="col" className="w-[13%] px-4 text-right">Amount</th>
                  <th scope="col" className="w-[120px] px-4"><span className="sr-only">Receipt</span></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => <ReceiptRow key={order.id} order={order} />)}
              </tbody>
            </table>
          </div>
        ) : <BillingEmptyState message="Paid purchases and refunds will appear here." />
      ) : (
        heldOrders.length > 0 ? (
          <div className="mt-5 overflow-x-auto rounded-xl border border-[#dfe7e2] bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-[12px]">
              <thead className="bg-[#f3f7f4] text-[11px] font-semibold text-[#53665d]">
                <tr>
                  <th scope="col" className="h-10 w-[14%] px-4">Order</th>
                  <th scope="col" className="w-[40%] px-4">For</th>
                  <th scope="col" className="w-[18%] px-4">Due live</th>
                  <th scope="col" className="w-[16%] px-4 text-right">Amount</th>
                  <th scope="col" className="w-[120px] px-4"><span className="sr-only">Order</span></th>
                </tr>
              </thead>
              <tbody>
                {heldOrders.map((order) => {
                  const due = new Date(order.createdAt);
                  due.setDate(due.getDate() + order.agreedDeliveryTimeDays);
                  return (
                    <tr key={order.id} className="border-t border-[#edf1ee]">
                      <td className="px-4 py-3.5 text-[#53665d]">LL-{order.id.slice(-4).toUpperCase()}</td>
                      <td className="px-4 py-3.5"><p className="font-semibold text-[#20372d]">{order.serviceNameSnapshot}</p><p className="mt-0.5 text-[11px] text-[#718078]">{order.websiteNameSnapshot}</p></td>
                      <td className="px-4 py-3.5">{due.toLocaleDateString("en", { day: "numeric", month: "long" })}</td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums">{orderAmount(order)}</td>
                      <td className="px-4 py-3.5 text-right"><Link href={`/advertiser/orders/${order.id}`} className="inline-flex min-h-9 items-center rounded-lg border border-[#d8e2dc] px-3 text-[11px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">View order</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <BillingEmptyState message="You have no payments currently held for active orders." />
      )}
    </main>
  );
}

function BillingTabLink({ active, href, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return <Link href={href} aria-current={active ? "page" : undefined} className={`inline-flex h-10 items-center rounded-lg border px-4 text-[12px] font-semibold transition-colors ${active ? "border-[#0e8062] bg-[#0e8062] !text-white" : "border-[#d8e2dc] bg-white text-[#263d35] hover:bg-[#f7faf8]"}`}>{children}</Link>;
}

function SummaryMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="px-4 py-4 sm:px-5"><p className="text-[11px] font-semibold text-[#60716a]">{label}</p><p className="mt-1 text-[24px] font-bold leading-none tracking-tight tabular-nums text-[#172a24]">{value}</p><p className="mt-2 text-[11px] text-[#718078]">{detail}</p></div>;
}

function ReceiptRow({ order }: { order: PaymentOrder }) {
  const date = order.paymentStatus === "REFUNDED"
    ? order.paymentRefundedAt ?? order.paymentCapturedAt ?? order.createdAt
    : order.paymentCapturedAt ?? order.createdAt;
  const provider = order.paymentAttempts[0]?.provider;
  return (
    <tr className="border-t border-[#edf1ee]">
      <td className="whitespace-nowrap px-4 py-3.5">{date.toLocaleDateString("en", { day: "numeric", month: "long" })}</td>
      <td className="px-4 py-3.5"><p className="font-semibold text-[#20372d]">{order.serviceNameSnapshot}</p><p className="mt-0.5 text-[11px] text-[#718078]">LL-{order.id.slice(-4).toUpperCase()}, {order.websiteNameSnapshot}</p></td>
      <td className="px-4 py-3.5">{provider === "STRIPE" ? "Stripe" : provider === "RAZORPAY" ? "Razorpay" : "Payment method not recorded"}</td>
      <td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${order.paymentStatus === "REFUNDED" ? "bg-[#edf0ef] text-[#60716a]" : "bg-[#e3f3e9] text-[#14704d]"}`}>{order.paymentStatus === "REFUNDED" ? "Refunded" : "Paid"}</span></td>
      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums">{orderAmount(order)}</td>
      <td className="px-4 py-3.5 text-right"><a href={`/api/payments/receipt?orderId=${order.id}`} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#d8e2dc] px-3 text-[11px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">Receipt</a></td>
    </tr>
  );
}

function BillingEmptyState({ message }: { message: string }) {
  return <div className="mt-5 flex min-h-48 items-center justify-center rounded-xl border border-[#dfe7e2] bg-white px-5 text-center text-[12px] text-[#718078]">{message}</div>;
}

function orderAmount(order: PaymentOrder) {
  if (order.paymentAmount === null) return "—";
  const currency = order.paymentCurrency ?? order.agreedCurrency;
  const exponent = getCurrencyMinorUnitExponent(currency);
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(order.paymentAmount / 10 ** exponent);
}

function sumByCurrency(orders: PaymentOrder[]) {
  if (!orders.length) return "$0.00";
  const totals = new Map<string, number>();
  for (const order of orders) {
    if (order.paymentAmount === null) continue;
    const currency = order.paymentCurrency ?? order.agreedCurrency;
    const exponent = getCurrencyMinorUnitExponent(currency);
    totals.set(currency, (totals.get(currency) ?? 0) + order.paymentAmount / 10 ** exponent);
  }
  return [...totals.entries()]
    .map(([currency, amount]) => new Intl.NumberFormat("en", { style: "currency", currency }).format(amount))
    .join(" · ") || "$0.00";
}

function BillingLoading() {
  return <main className="min-h-full bg-[#f3f6f4] px-4 py-6" aria-busy="true"><div className="h-8 w-40 animate-pulse rounded-lg bg-[#e1ebe5]" /><div className="mt-5 h-12 animate-pulse rounded-xl bg-white" /><div className="mt-5 h-96 animate-pulse rounded-xl bg-white" /></main>;
}
