import Link from "next/link";
import { Download } from "lucide-react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatAmount(amountMinor: number | null, currency: string | null) {
  if (!amountMinor) return "—";
  const fractionDigits = ["USD", "EUR", "GBP", "CAD", "AUD", "SGD"].includes(currency ?? "") ? 2 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / 10 ** fractionDigits);
}

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

function statusStyle(status: string) {
  if (status === "PAID") return "bg-[#e3f3e8] text-[#16734e]";
  if (status === "FAILED") return "bg-[#fde9e7] text-[#b42318]";
  if (status === "REFUNDED") return "bg-[#e8edf1] text-[#52616a]";
  if (status === "AUTHORIZED") return "bg-[#e8eef7] text-[#3d6388]";
  return "bg-[#fff1d5] text-[#98620d]";
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    q?: string;
    status?: string;
    provider?: string;
    month?: string;
    orderId?: string;
  }>;
}) {
  await connection();
  await requireRole("ADMIN");

  const params = await searchParams;
  const tab = params.tab === "held" ? "held" : "all";
  const statusFilter = params.status && ["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"].includes(params.status.toUpperCase())
    ? params.status.toUpperCase()
    : undefined;
  const providerFilter = params.provider?.toUpperCase();

  const monthStart = params.month && /^\d{4}-\d{2}$/.test(params.month)
    ? new Date(`${params.month}-01T00:00:00.000Z`)
    : null;
  const monthEnd = monthStart
    ? new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1))
    : null;

  const orderIdFilter = params.orderId?.trim();
  const q = params.q?.trim();

  const [orders, monthRows] = await Promise.all([
    prisma.order.findMany({
      where: {
        ...(orderIdFilter ? { id: orderIdFilter } : {}),
        OR: [{ razorpayOrderId: { not: null } }, { paymentAttempts: { some: {} } }],
        ...(tab === "held" ? { paymentStatus: "PAID", paymentRefundedAt: null } : {}),
        ...(statusFilter ? { paymentStatus: statusFilter as "PENDING" | "AUTHORIZED" | "PAID" | "FAILED" | "REFUNDED" } : {}),
        ...(providerFilter === "STRIPE" || providerFilter === "RAZORPAY"
          ? { paymentAttempts: { some: { provider: providerFilter } } }
          : {}),
        ...(monthStart && monthEnd ? { createdAt: { gte: monthStart, lt: monthEnd } } : {}),
        ...(q
          ? {
              OR: [
                { id: { contains: q } },
                { websiteNameSnapshot: { contains: q } },
                { advertiser: { is: { OR: [{ fullName: { contains: q } }, { email: { contains: q } }] } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        websiteNameSnapshot: true,
        paymentStatus: true,
        paymentAmount: true,
        paymentCurrency: true,
        paymentFailureCode: true,
        paymentCapturedAt: true,
        paymentRefundedAt: true,
        razorpayPaymentId: true,
        advertiser: { select: { id: true, fullName: true, email: true } },
        paymentAttempts: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { provider: true, status: true, amount: true, currency: true, stripeCheckoutSessionId: true, stripePaymentIntentId: true },
        },
        walletTransactions: {
          where: { type: { in: ["ORDER_EARNING", "REFUND_DEDUCTION"] } },
          take: 5,
          select: { type: true, status: true },
        },
      },
    }),
    prisma.order.findMany({
      distinct: ["createdAt"],
      where: { OR: [{ razorpayOrderId: { not: null } }, { paymentAttempts: { some: {} } }] },
      orderBy: { createdAt: "desc" },
      take: 366,
      select: { createdAt: true },
    }),
  ]);

  const months = new Map<string, string>();
  for (const row of monthRows) {
    const key = `${row.createdAt.getUTCFullYear()}-${String(row.createdAt.getUTCMonth() + 1).padStart(2, "0")}`;
    if (!months.has(key)) {
      months.set(key, row.createdAt.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }));
    }
  }

  const selectedOrder = orderIdFilter ? orders.find((order) => order.id === orderIdFilter) : null;
  const totalLabel = tab === "held" ? "Held payments" : "All pmayments";

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[32px] font-bold tracking-[-0.8px] text-[#12211c]">Payments</h1>
        <a
          href={`/api/admin/payments/export?${new URLSearchParams({
            ...(tab === "held" ? { tab } : {}),
            ...(params.q ? { q: params.q } : {}),
            ...(params.status ? { status: params.status } : {}),
            ...(params.provider ? { provider: params.provider } : {}),
            ...(params.month ? { month: params.month } : {}),
          }).toString()}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#dce5df] bg-white px-4 text-[13px] font-bold text-[#34443d] hover:bg-[#f8faf8]"
        >
          <Download size={16} />
          Download CSV
        </a>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#dfe7e2] pb-6">
        <Link
          href={`/admin/payments?${new URLSearchParams({ ...(params.q ? { q: params.q } : {}), ...(params.status ? { status: params.status } : {}), ...(params.provider ? { provider: params.provider } : {}), ...(params.month ? { month: params.month } : {}) }).toString()}`}
          className={`inline-flex min-h-11 items-center rounded-lg px-5 text-[13px] font-bold ${tab === "all" ? "bg-[#18805f] !text-white" : "border border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
        >
          All payments
        </Link>
        <Link
          href={`/admin/payments?tab=held&${new URLSearchParams({ ...(params.q ? { q: params.q } : {}), ...(params.status ? { status: params.status } : {}), ...(params.provider ? { provider: params.provider } : {}), ...(params.month ? { month: params.month } : {}) }).toString()}`}
          className={`inline-flex min-h-11 items-center rounded-lg px-5 text-[13px] font-bold ${tab === "held" ? "bg-[#18805f] !text-white" : "border border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
        >
          Held payments
        </Link>
      </div>

      <form action="/admin/payments" method="get" className="mt-6 grid gap-4 rounded-xl border border-[#dfe7e2] bg-white p-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <input type="hidden" name="tab" value={tab} />
        <label className="block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Search</span>
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Order, advertiser or website"
            className="h-11 w-full rounded-lg border border-[#dce5df] bg-white px-3.5 text-[13px] outline-none focus:border-[#18805f]"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Status</span>
          <select name="status" defaultValue={params.status ?? ""} className="h-11 w-full rounded-lg border border-[#dce5df] bg-white px-3.5 text-[13px] outline-none focus:border-[#18805f]">
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="AUTHORIZED">Authorized</option>
            <option value="PAID">Paid</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Provider</span>
          <select name="provider" defaultValue={params.provider ?? ""} className="h-11 w-full rounded-lg border border-[#dce5df] bg-white px-3.5 text-[13px] outline-none focus:border-[#18805f]">
            <option value="">Stripe and Razorpay</option>
            <option value="STRIPE">Stripe</option>
            <option value="RAZORPAY">Razorpay</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Month</span>
          <select name="month" defaultValue={params.month ?? ""} className="h-11 w-full rounded-lg border border-[#dce5df] bg-white px-3.5 text-[13px] outline-none focus:border-[#18805f]">
            <option value="">All months</option>
            {[...months.entries()].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </form>

      {selectedOrder && (
        <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#dfe7e2] bg-[#f8fbf9] px-5 py-4">
          <div>
            <p className="text-[12px] font-bold text-[#34443d]">Payment details · {shortOrderId(selectedOrder.id)}</p>
            <p className="mt-1 text-[12px] text-[#718078]">{selectedOrder.advertiser.fullName} · {selectedOrder.websiteNameSnapshot}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/admin/users/${selectedOrder.advertiser.id}`} className="inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d]">View advertiser</Link>
          </div>
        </section>
      )}

      <section className="mt-5 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed min-w-[820px] border-collapse text-left">
            <thead className="bg-[#f2f7f4] text-[11px] font-bold text-[#718078]">
              <tr>
                <th className="w-[29%] px-4 py-4">Order</th>
                <th className="w-[14%] px-3 py-4">Provider</th>
                <th className="w-[13%] px-3 py-4">Payment</th>
                <th className="w-[17%] px-3 py-4">Money is</th>
                <th className="w-[13%] px-3 py-4 text-right">Amount</th>
                <th className="w-[14%] px-3 py-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1ee]">
              {orders.map((order) => {
                const provider = order.paymentAttempts[0]?.provider ?? (order.razorpayPaymentId ? "RAZORPAY" : "STRIPE");
                const refunded = order.paymentStatus === "REFUNDED";
                const held = order.paymentStatus === "PAID" && !order.paymentRefundedAt;
                const moneyLabel = refunded
                  ? "Released"
                  : order.paymentStatus === "PAID"
                    ? held
                      ? "Held"
                      : "Released"
                    : order.paymentStatus === "FAILED"
                      ? "Not collected"
                      : order.paymentStatus === "PENDING"
                        ? `With ${provider === "STRIPE" ? "Stripe" : "Razorpay"}`
                        : "Authorized";

                return (
                  <tr key={order.id} className="text-[13px] transition-colors hover:bg-[#fbfcfb]">
                    <td className="px-4 py-4">
                      <span className="block font-bold text-[#12211c]">{shortOrderId(order.id)}</span>
                      <span className="mt-1 block truncate text-[12px] text-[#718078]">{order.advertiser.fullName} · {order.websiteNameSnapshot}</span>
                    </td>
                    <td className="px-3 py-4 font-medium text-[#34443d]">{provider === "STRIPE" ? "Stripe" : "Razorpay"}</td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1.5 text-[11px] font-bold ${statusStyle(order.paymentStatus)}`}>
                        {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[#34443d]">
                      {held && <span className="text-[#34443d]">{moneyLabel}</span>}
                      {!held && <span>{moneyLabel}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-right text-[15px] font-bold tabular-nums text-[#12211c]">
                      {formatAmount(order.paymentAmount ?? order.paymentAttempts[0]?.amount ?? null, order.paymentCurrency ?? order.paymentAttempts[0]?.currency ?? "USD")}
                    </td>
                    <td className="px-3 py-4 text-right">
                      <Link
                        href={`/admin/payments/${order.id}`}
                        className="inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d] hover:bg-[#f8faf8]"
                      >
                        {order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED" ? "Check" : "Open"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!orders.length && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-[15px] font-semibold text-[#20372d]">No {totalLabel.toLowerCase()} found</p>
                    <p className="mt-1.5 text-[12px] text-[#718078]">Try changing your search or filters.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
