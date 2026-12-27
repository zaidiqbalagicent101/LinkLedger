import Link from "next/link";
import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import { ArrowRight } from "lucide-react";
import type { WalletTransactionType } from "@/generated/prisma/enums";
import { PublisherPayoutRetryForm } from "@/components/publisher/PublisherPayoutRetryForm";
import { PublisherWalletHeaderActions } from "@/components/publisher/PublisherWalletHeaderActions";
import { StripeConnectPanel } from "@/components/publisher/StripeConnectPanel";
import { requirePublisherProfile } from "@/lib/auth";
import { getCurrencyMinorUnitExponent } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  getMinimumWithdrawalAmount,
  getStripeConnectPlatformCountry,
  publisherCountryCode,
  syncStripeConnectedAccount,
} from "@/lib/stripe-connect";

const PAGE_SIZE = 10;

function formatCurrency(amount: number | string | { toString(): string }, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount.toString()));
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function transactionLabel(type: string) {
  const labels: Record<string, string> = {
    ORDER_EARNING: "Order earning",
    PAYOUT_REQUEST: "Withdrawal to bank",
    PAYOUT_COMPLETED: "Withdrawal paid",
    PAYOUT_FAILED: "Withdrawal failed",
    REFUND_DEDUCTION: "Refund",
    ADMIN_ADJUSTMENT: "Wallet adjustment",
  };
  return labels[type] ?? type.replaceAll("_", " ").toLowerCase();
}

function StatusBadge({ status, label }: { status: string; label: string }) {
  const normalized = status.toUpperCase();
  const color = normalized === "PENDING" || normalized === "ON_HOLD"
    ? "bg-[#fff1d5] text-[#98620d]"
    : normalized === "COMPLETED" || normalized === "PAID"
      ? "bg-[#e3f3e8] text-[#16734e]"
      : normalized === "PROCESSING"
        ? "bg-[#e8eef7] text-[#3d6388]"
        : normalized === "FAILED" || normalized === "REJECTED"
          ? "bg-[#fde9e7] text-[#b42318]"
          : "bg-[#e8edf1] text-[#52616a]";

  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${color}`}>{label}</span>;
}

function payoutStatusLabel(request: {
  status: string;
  stripeTransferId: string | null;
  stripePayoutId: string | null;
}) {
  if (request.status === "PENDING") return "Pending";
  if (request.status === "PROCESSING") {
    if (request.stripePayoutId) return "Bank payout processing";
    if (request.stripeTransferId) return "Funds transferred";
    return "Processing";
  }
  if (request.status === "COMPLETED") return "Paid";
  if (request.status === "REJECTED") return "Rejected";
  if (request.status === "FAILED") return "Failed";
  return request.status.replaceAll("_", " ");
}

function WalletLoading() {
  return (
    <main className="min-h-screen w-full animate-pulse bg-[#f2f7f4] px-5 py-6" aria-busy="true">
      <div className="mx-auto h-8 w-32 rounded-lg bg-[#e5ebe8]" />
      <div className="mx-auto mt-6 h-40 rounded-[20px] bg-[#0b3025]" />
      <div className="mx-auto mt-6 h-11 w-96 max-w-full rounded-xl bg-[#e5ebe8]" />
      <div className="mx-auto mt-6 h-72 rounded-xl bg-white" />
    </main>
  );
}

export default function PublisherWalletPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; connect?: string; tab?: string }>;
}) {
  return <Suspense fallback={<WalletLoading />}><PublisherWalletContent searchParams={searchParams} /></Suspense>;
}

async function PublisherWalletContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; connect?: string; tab?: string }>;
}) {
  const [publisher, params] = await Promise.all([requirePublisherProfile(), searchParams]);
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const activeTab = ["earnings", "withdrawals", "refunds"].includes(params.tab ?? "") ? params.tab! : "all";
  const transactionTypes: WalletTransactionType[] | undefined = activeTab === "earnings"
    ? ["ORDER_EARNING", "ADMIN_ADJUSTMENT"]
    : activeTab === "withdrawals"
      ? ["PAYOUT_REQUEST", "PAYOUT_COMPLETED", "PAYOUT_FAILED"]
      : activeTab === "refunds"
        ? ["REFUND_DEDUCTION"]
        : undefined;

  const [publisherProfile, initialStripeAccount, wallets] = await Promise.all([
    prisma.publisherProfile.findUnique({ where: { userId: publisher.id }, select: { country: true } }),
    prisma.stripeAccount.findUnique({
      where: { publisherId: publisher.id },
      select: {
        stripeAccountId: true,
        country: true,
        defaultCurrency: true,
        onboardingCompleted: true,
        detailsSubmitted: true,
        chargesEnabled: true,
        payoutsEnabled: true,
        stripeTransfersEnabled: true,
        manualPayoutsEnabled: true,
      },
    }),
    prisma.publisherWallet.findMany({
      where: { publisherId: publisher.id },
      orderBy: { currency: "asc" },
      select: { id: true, currency: true, availableBalance: true, pendingBalance: true, onHoldBalance: true, totalEarned: true, totalWithdrawn: true },
    }),
  ]);

  let stripeAccount = initialStripeAccount;
  if (params.connect === "return" && initialStripeAccount) {
    try {
      stripeAccount = await syncStripeConnectedAccount(publisher.id, initialStripeAccount.stripeAccountId);
    } catch (error) {
      console.error("stripe_connect_return_refresh_failed", {
        publisherId: publisher.id,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  let connectConfigurationReady = false;
  let connectConfigurationMessage = "";
  try {
    const platformCountry = getStripeConnectPlatformCountry();
    if (!publisherProfile || publisherCountryCode(publisherProfile.country) !== platformCountry) {
      connectConfigurationMessage = `Stripe Connect is limited to ${platformCountry} publishers on this platform.`;
    } else {
      connectConfigurationReady = true;
    }
  } catch {
    connectConfigurationMessage = "Set STRIPE_CONNECT_PLATFORM_COUNTRY to an eligible ISO country code to enable Connect.";
  }

  let minimumWithdrawalAmount: string | null = null;
  let minimumWithdrawalStep = "0.01";
  if (stripeAccount?.defaultCurrency) {
    try {
      const exponent = getCurrencyMinorUnitExponent(stripeAccount.defaultCurrency);
      minimumWithdrawalStep = exponent === 0 ? "1" : `0.${"0".repeat(exponent - 1)}1`;
      minimumWithdrawalAmount = getMinimumWithdrawalAmount(stripeAccount.defaultCurrency).toFixed(exponent);
    } catch {
      minimumWithdrawalAmount = null;
    }
  }

  const primaryWallet = wallets[0];
  const transactionWhere = {
    publisherId: publisher.id,
    ...(primaryWallet ? { currency: primaryWallet.currency } : {}),
    ...(transactionTypes ? { type: { in: transactionTypes } } : {}),
  };
  const [transactionCount, processingPayouts] = await Promise.all([
    prisma.walletTransaction.count({ where: transactionWhere }),
    primaryWallet
      ? prisma.payoutRequest.aggregate({
          where: { publisherId: publisher.id, currency: primaryWallet.currency, status: "PROCESSING" },
          _sum: { amount: true },
        })
      : Promise.resolve({ _sum: { amount: null } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(transactionCount / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const transactions = await prisma.walletTransaction.findMany({
    where: transactionWhere,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      type: true,
      status: true,
      amount: true,
      currency: true,
      description: true,
      orderId: true,
      createdAt: true,
      order: { select: { websiteNameSnapshot: true, serviceNameSnapshot: true } },
      payoutRequest: { select: { id: true, status: true, stripeTransferId: true, stripePayoutId: true, requestedAt: true } },
    },
  });

  const eligibleForPayout = Boolean(
    stripeAccount?.onboardingCompleted && stripeAccount.detailsSubmitted && stripeAccount.payoutsEnabled &&
    stripeAccount.stripeTransfersEnabled && stripeAccount.manualPayoutsEnabled,
  );
  const currency = primaryWallet?.currency ?? stripeAccount?.defaultCurrency ?? "USD";
  const onItsWayAmount = processingPayouts._sum.amount;
  const amountDigits = getCurrencyMinorUnitExponent(currency);

  return (
    <main className="min-h-screen w-full bg-[#f2f7f4] text-[#12211c]">
      <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <header className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-[26px] font-bold tracking-[-0.7px] text-[#12211c]">Wallet</h1>
          <PublisherWalletHeaderActions
            canWithdraw={Boolean(eligibleForPayout && primaryWallet && stripeAccount?.defaultCurrency === currency && minimumWithdrawalAmount)}
            walletId={primaryWallet?.id}
            currency={currency}
            availableBalance={primaryWallet?.availableBalance.toFixed(amountDigits)}
            minimumAmount={minimumWithdrawalAmount ?? undefined}
            amountStep={minimumWithdrawalStep}
            idempotencyKey={randomUUID()}
          />
        </header>

        <section className="mb-6 rounded-[20px] bg-[#0b3025] px-5 py-6 text-white sm:px-8 sm:py-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] text-[#b9d9cc]">
                <span>Available to withdraw</span>
                <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-white/80">{currency}</span>
              </div>
              <p className="mt-1 text-[38px] font-bold leading-tight tracking-[-1.4px] tabular-nums sm:text-[48px]">
                {formatCurrency(primaryWallet?.availableBalance ?? 0, currency)}
              </p>
              <p className="mt-1 text-[13px] text-[#c7ddd3]">
                {stripeAccount?.stripeAccountId ? "Transfers to your connected bank account." : "Connect a Stripe account to withdraw your balance."}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-7 gap-y-4 sm:grid-cols-4 lg:min-w-[56%]">
              <div><dt className="text-[12px] text-[#b9d9cc]">Pending</dt><dd className="mt-1 text-[18px] font-bold tabular-nums">{formatCurrency(primaryWallet?.pendingBalance ?? 0, currency)}</dd></div>
              <div><dt className="text-[12px] text-[#b9d9cc]">On its way</dt><dd className="mt-1 text-[18px] font-bold tabular-nums">{formatCurrency(onItsWayAmount ?? 0, currency)}</dd></div>
              <div><dt className="text-[12px] text-[#b9d9cc]">Withdrawn</dt><dd className="mt-1 text-[18px] font-bold tabular-nums">{formatCurrency(primaryWallet?.totalWithdrawn ?? 0, currency)}</dd></div>
              <div><dt className="text-[12px] text-[#b9d9cc]">Earned in total</dt><dd className="mt-1 text-[18px] font-bold tabular-nums">{formatCurrency(primaryWallet?.totalEarned ?? 0, currency)}</dd></div>
            </dl>
          </div>
        </section>

        <p className="mb-6 text-[13px] text-[#52645c]">
          Pending money is held until the advertiser confirms the live link.{" "}
          <Link href="/publisher/wallet?tab=earnings#activity" className="font-bold text-[#0e7a5a] hover:underline">See held earnings</Link>
        </p>

        <details id="stripe-connect" open={!eligibleForPayout} className="mb-6 rounded-xl border border-[#dfe7e2] bg-white">
          <summary className="cursor-pointer px-5 py-4 text-[13px] font-bold text-[#20372d]">Manage Stripe payout account</summary>
          <div className="border-t border-[#edf0ee] p-4 sm:p-5">
            <StripeConnectPanel
              account={stripeAccount}
              currencies={wallets.map((wallet) => wallet.currency)}
              configurationReady={connectConfigurationReady}
              configurationMessage={connectConfigurationMessage}
            />
          </div>
        </details>

        <section aria-label="Wallet activity">
          <nav id="activity" aria-label="Wallet activity type" className="mb-6 flex gap-2 overflow-x-auto pb-1">
            {[
              { id: "all", label: "All activity" },
              { id: "earnings", label: "Earnings" },
              { id: "withdrawals", label: "Withdrawals" },
              { id: "refunds", label: "Refunds" },
            ].map((tab) => (
              <Link
                key={tab.id}
                href={tab.id === "all" ? "/publisher/wallet#activity" : `/publisher/wallet?tab=${tab.id}#activity`}
                aria-current={activeTab === tab.id ? "page" : undefined}
                className={`inline-flex h-11 shrink-0 items-center rounded-xl border px-4 text-[13px] font-bold transition-colors ${activeTab === tab.id ? "border-[#0b3025] bg-[#0b3025] !text-white" : "border-[#d1ddd6] bg-white text-[#20372d] hover:bg-[#f8fbf9]"}`}
              >{tab.label}</Link>
            ))}
          </nav>

          {transactions.length ? (
            <div className="overflow-hidden rounded-xl border border-[#dce5df] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] border-collapse text-left">
                  <thead className="bg-[#f3f8f5] text-[12px] font-semibold text-[#52645c]">
                    <tr>
                      <th className="w-[12%] px-4 py-3.5">Date</th>
                      <th className="w-[40%] px-4 py-3.5">Details</th>
                      <th className="w-[18%] px-4 py-3.5">Status</th>
                      <th className="w-[15%] px-4 py-3.5 text-right">Amount</th>
                      <th className="w-[15%] px-4 py-3.5 text-right" title="Current available balance">Available</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8eeea]">
                    {transactions.map((tx) => {
                      const isDeduction = ["REFUND_DEDUCTION", "PAYOUT_REQUEST", "PAYOUT_COMPLETED"].includes(tx.type);
                      const rowStatus = tx.payoutRequest?.status ?? tx.status;
                      const displayStatus = tx.payoutRequest ? payoutStatusLabel(tx.payoutRequest) : tx.status.replaceAll("_", " ");
                      const detailTitle = tx.order?.websiteNameSnapshot ?? transactionLabel(tx.type);
                      const detailSubtitle = tx.orderId
                        ? `LL-${tx.orderId.slice(-4).toUpperCase()}, ${tx.order?.serviceNameSnapshot ?? transactionLabel(tx.type)}`
                        : tx.payoutRequest
                          ? `Withdrawal · WD-${tx.payoutRequest.id.slice(-4).toUpperCase()}`
                          : tx.description;
                      return (
                        <tr key={tx.id} className="text-[13px] transition-colors hover:bg-[#fafcfb]">
                          <td className="whitespace-nowrap px-4 py-4 text-[#12211c]">{formatDate(tx.payoutRequest?.requestedAt ?? tx.createdAt)}</td>
                          <td className="max-w-[420px] px-4 py-3.5">
                            <span className="block truncate font-semibold text-[#12211c]">{detailTitle}</span>
                            <span className="mt-0.5 block truncate text-[12px] text-[#718078]">{detailSubtitle}</span>
                          </td>
                          <td className="px-4 py-3.5"><StatusBadge status={rowStatus} label={displayStatus} /></td>
                          <td className={`whitespace-nowrap px-4 py-3.5 text-right text-[13px] font-semibold tabular-nums ${isDeduction ? "text-[#12211c]" : "text-[#12211c]"}`}>
                            {isDeduction ? "−" : "+"}{formatCurrency(tx.amount, tx.currency)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right text-[13px] tabular-nums text-[#12211c]">
                            {formatCurrency(primaryWallet?.availableBalance ?? 0, tx.currency)}
                            {tx.payoutRequest && (tx.payoutRequest.status === "FAILED" || (tx.payoutRequest.status === "PROCESSING" && !tx.payoutRequest.stripePayoutId)) && tx.payoutRequest.stripeTransferId && (
                              <div className="mt-1 flex justify-end"><PublisherPayoutRetryForm payoutRequestId={tx.payoutRequest.id} /></div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#c5d9ce] bg-white px-6 py-12 text-center">
              <h2 className="text-[15px] font-semibold text-[#12211c]">{transactionCount ? "No activity in this tab" : "No transactions yet"}</h2>
              <p className="mt-1.5 text-[13px] text-[#718079]">{transactionCount ? "Choose another activity tab to view your wallet history." : "Order earnings and withdrawals will appear here."}</p>
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-5 flex items-center justify-between border-t border-[#e0e7e3] pt-4" aria-label="Transaction pages">
              <span className="text-[12px] text-[#718079]">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                {page > 1 && <Link href={`/publisher/wallet?page=${page - 1}${activeTab !== "all" ? `&tab=${activeTab}` : ""}#activity`} className="inline-flex h-9 items-center rounded-lg border border-[#e0e7e3] bg-white px-3.5 text-[12px] font-semibold text-[#52645c]">Previous</Link>}
                {page < totalPages && <Link href={`/publisher/wallet?page=${page + 1}${activeTab !== "all" ? `&tab=${activeTab}` : ""}#activity`} className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e0e7e3] bg-white px-3.5 text-[12px] font-semibold text-[#52645c]">Next <ArrowRight size={13} /></Link>}
              </div>
            </nav>
          )}
        </section>
        <footer className="mt-10 border-t border-[#e0e7e3] pt-5 text-center text-[11px] text-[#8a9791]">© 2026 LinkLedger</footer>
      </div>
    </main>
  );
}