import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminDashboardTimeBounds, getAgeInDays } from "@/lib/admin-dashboard-policy";

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function AdminDashboardPage() {
  await connection();
  const { monthStart, paymentAttentionCutoff } = getAdminDashboardTimeBounds();
  const [
    pendingWebsiteCount,
    oldestPendingWebsite,
    pendingPayoutGroups,
    activePublisherCount,
    publishersJoinedThisMonth,
    activeAdvertiserCount,
    advertisersJoinedThisMonth,
    approvedWebsiteCount,
    activeServiceCount,
    monthlyPaidGroups,
    paymentCandidates,
  ] = await Promise.all([
    prisma.publisherWebsite.count({ where: { approvalStatus: "PENDING" } }),
    prisma.publisherWebsite.findFirst({
      where: { approvalStatus: "PENDING" },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
    prisma.payoutRequest.groupBy({
      by: ["currency"],
      where: { status: "PENDING" },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.user.count({ where: { role: "PUBLISHER", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "PUBLISHER", createdAt: { gte: monthStart } } }),
    prisma.user.count({ where: { role: "ADVERTISER", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "ADVERTISER", createdAt: { gte: monthStart } } }),
    prisma.publisherWebsite.count({ where: { approvalStatus: "APPROVED" } }),
    prisma.publisherService.count({
      where: { isActive: true, archivedAt: null, website: { approvalStatus: "APPROVED" } },
    }),
    prisma.order.groupBy({
      by: ["paymentCurrency"],
      where: {
        paymentStatus: "PAID",
        paymentCapturedAt: { gte: monthStart },
        paymentCurrency: { not: null },
      },
      _count: { _all: true },
      _sum: { paymentAmount: true },
    }),
    prisma.order.findMany({
      where: {
        OR: [
          { paymentStatus: "PENDING", createdAt: { lte: paymentAttentionCutoff } },
          { paymentStatus: "FAILED", paymentAttempts: { some: { status: "FAILED" } } },
        ],
      },
      orderBy: { updatedAt: "asc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        paymentStatus: true,
        paymentAmount: true,
        paymentCurrency: true,
        paymentFailureCode: true,
        serviceNameSnapshot: true,
        websiteNameSnapshot: true,
        paymentAttempts: {
          orderBy: { createdAt: "desc" },
          select: { provider: true, amount: true, currency: true, status: true },
        },
      },
    }),
  ]);

  const paymentAttention = paymentCandidates.flatMap((order) => {
    const failedAttempts = order.paymentAttempts.filter((attempt) => attempt.status === "FAILED").length;
    if (order.paymentStatus === "FAILED" && failedAttempts < 2) return [];
    if (order.paymentStatus !== "PENDING" && order.paymentStatus !== "FAILED") return [];

    const latestAttempt = order.paymentAttempts[0];
    const amountMinor = order.paymentAmount ?? latestAttempt?.amount ?? null;
    return [{
      ...order,
      provider: latestAttempt?.provider ?? "RAZORPAY",
      amount: amountMinor === null ? null : amountMinor / 100,
      currency: order.paymentCurrency ?? latestAttempt?.currency ?? "USD",
      issue: order.paymentStatus === "PENDING" ? "Pending for 40+ minutes" : "Failed twice",
      issueStyle: order.paymentStatus === "PENDING"
        ? "bg-[#fff2d8] text-[#98620d]"
        : "bg-[#fde9e7] text-[#b42318]",
    }];
  });

  const pendingPayoutCount = pendingPayoutGroups.reduce((total, group) => total + group._count._all, 0);
  const payoutSummary = pendingPayoutGroups.length === 0
    ? "No payouts awaiting review"
    : pendingPayoutGroups.map((group) => `${formatCurrency(Number(group._sum.amount ?? 0), group.currency)} ${group.currency}`).join(" · ");
  const monthlyPaidCount = monthlyPaidGroups.reduce((total, group) => total + group._count._all, 0);
  const monthlyOrderValue = monthlyPaidGroups.length === 1
    ? formatCurrency(Number(monthlyPaidGroups[0]._sum.paymentAmount ?? 0) / 100, monthlyPaidGroups[0].paymentCurrency ?? "USD")
    : monthlyPaidGroups.length > 1
      ? "Multiple currencies"
      : formatCurrency(0, "USD");

  return (
    <section className="w-full px-5 py-5 sm:px-7 lg:px-9">
      <h1 className="mb-5 text-[25px] font-bold tracking-[-0.5px] text-[#12211c]">Work waiting for you</h1>

      <div className="grid gap-3 md:grid-cols-3">
        <ActionCard
          count={pendingWebsiteCount}
          title="Websites to review"
          detail={oldestPendingWebsite ? `Oldest: ${getAgeInDays(oldestPendingWebsite.createdAt)} days` : "No pending websites"}
          href="/admin/websites/pending"
          action="Start reviewing"
          tone="green"
        />
        <ActionCard
          count={pendingPayoutCount}
          title="Payouts to approve"
          detail={payoutSummary}
          href="/admin/payouts"
          action="Review payouts"
          tone="green"
        />
        <ActionCard
          count={0}
          title="Dispute to decide"
          detail="No dispute workflow is configured"
          action="Unavailable"
          tone="muted"
        />
      </div>

      <section className="mt-5 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[790px] border-collapse text-left">
            <thead className="bg-[#f2f7f4] text-[10px] font-semibold text-[#718078]">
              <tr>
                <th className="px-4 py-3">Payments that need attention</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3"><span className="sr-only">Check payment</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1ee]">
              {paymentAttention.map((order) => (
                <tr key={order.id} className="text-[11px]">
                  <td className="px-4 py-3">
                    <span className="block font-bold">LL-{order.id.slice(-6).toUpperCase()}</span>
                    <span className="mt-0.5 block text-[10px] text-[#718078]">{order.serviceNameSnapshot} · {order.websiteNameSnapshot}</span>
                  </td>
                  <td className="px-4 py-3">{order.provider === "STRIPE" ? "Stripe" : "Razorpay"}</td>
                  <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${order.issueStyle}`}>{order.issue}</span>{order.paymentFailureCode && <span className="ml-2 text-[10px] text-[#718078]">{order.paymentFailureCode}</span>}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{order.amount === null ? "—" : formatCurrency(order.amount, order.currency)}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/payments?orderId=${encodeURIComponent(order.id)}`} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#dce5df] px-3 text-[11px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">Check</Link></td>
                </tr>
              ))}
              {paymentAttention.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-[12px] text-[#718078]">No payments need attention.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-5 grid overflow-hidden rounded-xl border border-[#dfe7e2] bg-white sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Order value this month" value={monthlyOrderValue} detail={`${monthlyPaidCount.toLocaleString()} paid orders`} />
        <Metric label="Active publishers" value={activePublisherCount.toLocaleString()} detail={`${publishersJoinedThisMonth} joined this month`} />
        <Metric label="Active advertisers" value={activeAdvertiserCount.toLocaleString()} detail={`${advertisersJoinedThisMonth} joined this month`} />
        <Metric label="Approved websites" value={approvedWebsiteCount.toLocaleString()} detail={`${activeServiceCount.toLocaleString()} active services`} />
      </section>
    </section>
  );
}

function ActionCard({
  count,
  title,
  detail,
  href,
  action,
  tone,
}: {
  count: number;
  title: string;
  detail: string;
  href?: string;
  action: string;
  tone: "green" | "muted";
}) {
  const content = (
    <>
      <strong className="block text-[38px] font-semibold leading-none tabular-nums text-[#12211c]">{count.toLocaleString()}</strong>
      <span className="mt-2 block text-[13px] font-semibold text-[#20372d]">{title}</span>
      <span className="mt-1 block min-h-4 text-[12px] text-[#718078]">{detail}</span>
      <span className={`mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold ${tone === "green" ? "text-[#0e7a5a]" : "text-[#87938c]"}`}>
        {action}{href && <ArrowRight size={14} />}
      </span>
    </>
  );

  return href ? (
    <Link href={href} className="min-h-[168px] rounded-xl border border-[#dfe7e2] bg-white p-5 transition-colors hover:border-[#b8d5c6]">
      {content}
    </Link>
  ) : (
    <div aria-disabled="true" className="min-h-[168px] rounded-xl border border-[#dfe7e2] bg-white p-5">
      {content}
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="border-b border-[#e7ede9] px-5 py-4 sm:border-r xl:border-b-0 last:border-r-0"><p className="text-[11px] font-semibold text-[#718078]">{label}</p><p className="mt-1 text-[25px] font-semibold leading-tight tabular-nums text-[#12211c]">{value}</p><p className="mt-1 text-[11px] text-[#718078]">{detail}</p></div>;
}
