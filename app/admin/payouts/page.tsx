import Link from "next/link";
import { connection } from "next/server";
import { AdminPayoutReviewForm } from "@/components/admin/AdminPayoutReviewForm";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const tabConfig = {
  PENDING: { label: "To approve", statuses: ["PENDING"] },
  PROCESSING: { label: "On their way", statuses: ["PROCESSING", "ON_HOLD"] },
  COMPLETED: { label: "Paid", statuses: ["COMPLETED"] },
  FAILED: { label: "Failed", statuses: ["FAILED", "REJECTED"] },
} as const;

type TabKey = keyof typeof tabConfig;

function formatAmount(amount: { toString(): string }, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount.toString()));
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default async function AdminPayoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  await requireRole("ADMIN");
  const { tab } = await searchParams;
  const activeTab: TabKey = tab && tab.toUpperCase() in tabConfig ? (tab.toUpperCase() as TabKey) : "PENDING";

  const [requests, pendingCount, processingCount, completedCount, failedCount] = await Promise.all([
    prisma.payoutRequest.findMany({
      where: { status: { in: [...tabConfig[activeTab].statuses] } },
      orderBy: activeTab === "PENDING" ? [{ requestedAt: "asc" }, { id: "asc" }] : [{ requestedAt: "desc" }, { id: "desc" }],
      take: 100,
      select: {
        id: true,
        amount: true,
        currency: true,
        status: true,
        requestedAt: true,
        processedAt: true,
        failureReason: true,
        stripeTransferId: true,
        stripePayoutId: true,
        publisherId: true,
        publisher: {
          select: {
            id: true,
            fullName: true,
            email: true,
            createdAt: true,
            stripeAccount: { select: { stripeAccountId: true, payoutsEnabled: true } },
            publisherWallets: {
              select: { availableBalance: true, pendingBalance: true, totalEarned: true, totalWithdrawn: true, currency: true },
            },
          },
        },
      },
    }),
    prisma.payoutRequest.count({ where: { status: "PENDING" } }),
    prisma.payoutRequest.count({ where: { status: { in: ["PROCESSING", "ON_HOLD"] } } }),
    prisma.payoutRequest.count({ where: { status: "COMPLETED" } }),
    prisma.payoutRequest.count({ where: { status: { in: ["FAILED", "REJECTED"] } } }),
  ]);

  const counts: Record<TabKey, number> = {
    PENDING: pendingCount,
    PROCESSING: processingCount,
    COMPLETED: completedCount,
    FAILED: failedCount,
  };

  const refundedCounts = requests.length
    ? await prisma.walletTransaction.groupBy({
        by: ["publisherId"],
        where: { publisherId: { in: [...new Set(requests.map((request) => request.publisherId))] }, type: "REFUND_DEDUCTION" },
        _count: { id: true },
      })
    : [];
  const refundedByPublisher = new Map(refundedCounts.map((row) => [row.publisherId, row._count.id]));

  const featuredRequest = requests[0];

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <h1 className="text-[32px] font-bold tracking-[-0.8px] text-[#12211c]">Payout requests</h1>

      <nav aria-label="Payout status" className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(tabConfig) as TabKey[]).map((key) => (
          <Link
            key={key}
            href={`/admin/payouts?tab=${key.toLowerCase()}`}
            aria-current={activeTab === key ? "page" : undefined}
            className={`inline-flex min-h-[46px] items-center rounded-xl border px-5 text-[13px] font-semibold transition-colors ${
              activeTab === key
                ? "border-[#102c23] bg-[#102c23] !text-white"
                : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"
            }`}
          >
            {tabConfig[key].label} {counts[key]}
          </Link>
        ))}
      </nav>

      {requests.length ? (
        <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            {requests.map((request, index) => {
              const wallet = request.publisher.publisherWallets.find((item) => item.currency === request.currency)
                ?? request.publisher.publisherWallets[0];
              const expanded = activeTab === "PENDING" && index === 0;

              if (expanded) {
                const accountSuffix = request.publisher.stripeAccount?.stripeAccountId.slice(-4) ?? "—";
                return (
                  <article key={request.id} className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e7f3ec] text-[12px] font-bold text-[#0d7255]">
                          {initials(request.publisher.fullName) || "P"}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-[16px] font-bold text-[#12211c]">{request.publisher.fullName}</h2>
                          <p className="mt-1 text-[12px] text-[#718078]">
                            {request.id.slice(-6).toUpperCase()}, requested on {request.requestedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                          </p>
                        </div>
                      </div>
                      <div className="text-[31px] font-bold tracking-[-1px] text-[#12211c]">
                        {formatAmount(request.amount, request.currency)}
                      </div>
                    </div>

                    <div className="mt-5 overflow-hidden rounded-xl border border-[#dfe5e1]">
                      <div className="grid grid-cols-[1fr_1fr] bg-[#f2f7f4] px-5 py-3 text-[12px] font-bold text-[#718078]">
                        <span>Check</span>
                        <span>Result</span>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                        <span className="font-medium text-[#34443d]">Wallet covers the amount</span>
                        <span>
                          <span className="rounded-md bg-[#e1f2e9] px-2.5 py-1.5 text-[12px] font-bold text-[#16734e]">
                            Yes, {formatAmount(wallet?.availableBalance ?? 0, request.currency)} available
                          </span>
                        </span>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                        <span className="font-medium text-[#34443d]">Stripe account can receive payouts</span>
                        <span>
                          <span className="rounded-md bg-[#e1f2e9] px-2.5 py-1.5 text-[12px] font-bold text-[#16734e]">
                            {request.publisher.stripeAccount?.payoutsEnabled ? "Ready" : "Not ready"}
                          </span>
                        </span>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                        <span className="font-medium text-[#34443d]">Open disputes</span>
                        <span>
                          <span className="rounded-md bg-[#e1f2e9] px-2.5 py-1.5 text-[12px] font-bold text-[#16734e]">
                            None
                          </span>
                        </span>
                      </div>
                      <div className="grid grid-cols-[1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                        <span className="font-medium text-[#34443d]">Same bank account as last time</span>
                        <span>
                          <span className="rounded-md bg-[#e1f2e9] px-2.5 py-1.5 text-[12px] font-bold text-[#16734e]">
                            {accountSuffix === "—" ? "No account" : `Yes, ending ${accountSuffix}`}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <AdminPayoutReviewForm payoutRequestId={request.id} />
                    </div>
                  </article>
                );
              }

              const isFailed = request.status === "FAILED" || request.status === "REJECTED";
              const isPaid = request.status === "COMPLETED";
              const disputeCount = refundedByPublisher.get(request.publisherId) ?? 0;
              return (
                <article key={request.id} className="flex min-h-[86px] items-center justify-between gap-4 rounded-2xl border border-[#dfe7e2] bg-white px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e7f3ec] text-[12px] font-bold text-[#0d7255]">
                      {initials(request.publisher.fullName) || "P"}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-bold text-[#12211c]">{request.publisher.fullName}</h2>
                      <p className="mt-1 text-[12px] text-[#718078]">
                        {request.id.slice(-6).toUpperCase()}, requested on {request.requestedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                        {isPaid ? ` · Paid ${request.processedAt?.toLocaleDateString("en-GB") ?? ""}` : ""}
                        {isFailed ? ` · ${request.status === "REJECTED" ? "Rejected" : "Failed"}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[20px] font-bold tracking-[-0.5px] text-[#12211c]">{formatAmount(request.amount, request.currency)}</span>
                    {activeTab === "PROCESSING" && disputeCount > 0 && (
                      <span className="rounded-full bg-[#fff0d7] px-3 py-1.5 text-[11px] font-semibold text-[#98620d]">{disputeCount} open dispute{disputeCount === 1 ? "" : "s"}</span>
                    )}
                    {activeTab === "PROCESSING" && (
                      <button type="button" className="min-h-10 rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d]">Review</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {featuredRequest && (
            <aside className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
              <h2 className="text-[15px] font-bold text-[#12211c]">{featuredRequest.publisher.fullName}</h2>
              <dl className="mt-5 space-y-4 text-[13px]">
                {(() => {
                  const wallet = featuredRequest.publisher.publisherWallets.find((item) => item.currency === featuredRequest.currency)
                    ?? featuredRequest.publisher.publisherWallets[0];
                  return (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#718078]">Earned in total</dt>
                        <dd className="font-bold tabular-nums">{formatAmount(wallet?.totalEarned ?? 0, featuredRequest.currency)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#718078]">Withdrawn before</dt>
                        <dd className="font-bold tabular-nums">{formatAmount(wallet?.totalWithdrawn ?? 0, featuredRequest.currency)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#718078]">Refunded orders</dt>
                        <dd className="font-bold tabular-nums">{refundedByPublisher.get(featuredRequest.publisherId) ?? 0}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[#718078]">Publisher since</dt>
                        <dd className="font-bold">{featuredRequest.publisher.createdAt.getFullYear()}</dd>
                      </div>
                    </>
                  );
                })()}
              </dl>
              <Link href={`/admin/users/${featuredRequest.publisher.id}`} className="mt-5 inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d] hover:bg-[#f8faf8]">
                View user
              </Link>
            </aside>
          )}
        </div>
      ) : (
        <section className="mt-6 rounded-2xl border border-dashed border-[#cbdcd1] bg-white px-6 py-14 text-center">
          <h2 className="text-[16px] font-semibold text-[#20372d]">No payout requests in this tab</h2>
          <p className="mt-1.5 text-[13px] text-[#718078]">New requests will appear here.</p>
        </section>
      )}
    </section>
  );
}