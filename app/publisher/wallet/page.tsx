import Link from "next/link";
import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import { ArrowLeft, ArrowRight, Wallet } from "lucide-react";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { StripeConnectPanel } from "@/components/publisher/StripeConnectPanel";
import { PublisherWithdrawalForm } from "@/components/publisher/PublisherWithdrawalForm";
import { PublisherPayoutRetryForm } from "@/components/publisher/PublisherPayoutRetryForm";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrencyMinorUnitExponent } from "@/lib/money";
import {
  getMinimumWithdrawalAmount,
  getStripeConnectPlatformCountry,
  publisherCountryCode,
  syncStripeConnectedAccount,
} from "@/lib/stripe-connect";

const PAGE_SIZE = 10;

function formatCurrency(amount: { toString(): string }, currency: string) {
  const value = Number(amount.toString());
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(value);
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function transactionLabel(type: string) {
  const labels: Record<string, string> = {
    ORDER_EARNING: "Order earning",
    PAYOUT_REQUEST: "Payout request",
    PAYOUT_COMPLETED: "Payout completed",
    PAYOUT_FAILED: "Payout failed",
    REFUND_DEDUCTION: "Refund deduction",
    ADMIN_ADJUSTMENT: "Admin adjustment",
  };
  return labels[type] ?? type.replaceAll("_", " ").toLowerCase();
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    COMPLETED: "bg-[#e8f4ec] text-[#2e7151]",
    PENDING: "bg-[#fff4df] text-[#89651d]",
    PROCESSING: "bg-[#eaf0f6] text-[#446783]",
    FAILED: "bg-[#fae9e5] text-[#a34a3d]",
    ON_HOLD: "bg-[#f1edf7] text-[#64547e]",
    REJECTED: "bg-[#fae9e5] text-[#a34a3d]",
  };
  return styles[status] ?? "bg-[#edf0ee] text-[#65726d]";
}

function payoutStatusLabel(payoutRequest: {
  status: string;
  stripeTransferId: string | null;
  stripePayoutId: string | null;
  failureReason: string | null;
}) {
  if (payoutRequest.status === "PENDING") return "Awaiting admin approval";
  if (payoutRequest.status === "PROCESSING") {
    if (payoutRequest.stripePayoutId) return "Bank payout processing";
    if (payoutRequest.stripeTransferId) return "Funds transferred; bank payout pending";
    return "Approved; Stripe transfer processing";
  }
  if (payoutRequest.status === "COMPLETED") return "Paid to bank";
  if (payoutRequest.status === "REJECTED") return "Rejected by admin";
  if (payoutRequest.status === "FAILED") {
    const reason = payoutRequest.failureReason?.toLowerCase() ?? "";
    if (reason.includes("revers")) return "Stripe transfer reversed";
    if (reason.includes("cancel")) return "Bank payout canceled";
    return "Payout failed";
  }
  return payoutRequest.status.replaceAll("_", " ").toLowerCase();
}

function WalletLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f6f8f7]" aria-busy="true">
      <div className="h-[72px] border-b border-[#e5eae8] bg-white" />
    <div className="mx-6 mt-10 h-48 bg-white sm:mx-8 lg:mx-12 xl:mx-16" />
    <div className="mx-6 mt-6 h-80 bg-white sm:mx-8 lg:mx-12 xl:mx-16" />
    </main>
  );
}

export default function PublisherWalletPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; connect?: string }>;
}) {
  return (
    <Suspense fallback={<WalletLoading />}>
      <PublisherWalletContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherWalletContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; connect?: string }>;
}) {
  const [publisher, params] = await Promise.all([
    requirePublisherProfile(),
    searchParams,
  ]);
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [publisherProfile, initialStripeAccount] = await Promise.all([
    prisma.publisherProfile.findUnique({
      where: { userId: publisher.id },
      select: { country: true },
    }),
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

  const [wallets, transactionCount] = await Promise.all([
    prisma.publisherWallet.findMany({
      where: { publisherId: publisher.id },
      orderBy: { currency: "asc" },
      select: {
        id: true,
        currency: true,
        availableBalance: true,
        pendingBalance: true,
        onHoldBalance: true,
        totalEarned: true,
        totalWithdrawn: true,
      },
    }),
    prisma.walletTransaction.count({ where: { publisherId: publisher.id } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(transactionCount / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const transactions = await prisma.walletTransaction.findMany({
    where: { publisherId: publisher.id },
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
      payoutRequest: {
        select: {
          id: true,
          status: true,
          stripeTransferId: true,
          stripePayoutId: true,
          failureReason: true,
          requestedAt: true,
          processedAt: true,
        },
      },
    },
  });

  const eligibleForPayout = Boolean(
    stripeAccount?.onboardingCompleted &&
      stripeAccount.detailsSubmitted &&
      stripeAccount.payoutsEnabled &&
      stripeAccount.stripeTransfersEnabled &&
      stripeAccount.manualPayoutsEnabled,
  );

  return (
    <main className="min-h-screen bg-[#f6f8f7] text-[#12211c] antialiased">
      <header className="sticky top-0 z-30 border-b border-[#e5eae8] bg-white/90 backdrop-blur-md">
        <div className="flex h-[72px] items-center justify-between px-6 sm:px-10 lg:px-14">
          <Link href="/" aria-label="LinkLedger home" className="inline-flex items-center gap-2.5 text-[19px] font-bold text-[#18372e]">
            <span className="grid size-8 place-items-center rounded-[4px] bg-[#0e7a5a] text-[17px] text-white">L</span>
            LinkLedger
          </Link>
          <PublisherAccountMenu />
        </div>
      </header>

      <div className="w-full max-w-none px-5 pb-12 pt-8 sm:px-8 lg:px-12 xl:px-16 sm:pt-10">
        <Link
          href="/publisher/dashboard"
          className="mb-5 inline-flex items-center gap-2 text-[12px] font-medium text-[#748179] transition-colors hover:text-[#0e7a5a]"
        >
          <ArrowLeft size={14} />
          Publisher dashboard
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dfe7e2] pb-6">
          <div> 
            <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-bold uppercase text-[#39705e]">
              <Wallet size={14} />
              Publisher finances
            </div>
            <h1 className="text-[32px] font-semibold leading-tight text-[#18372e] sm:text-[38px]">
              Wallet
            </h1>
            <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-[#748179]">
              Track order earnings as they move from pending to available after advertiser approval.
            </p>
          </div>
        </div>

        <section className="mt-6">
          <StripeConnectPanel
            account={stripeAccount}
            currencies={wallets.map((wallet) => wallet.currency)}
            configurationReady={connectConfigurationReady}
            configurationMessage={connectConfigurationMessage}
          />
        </section>

        <section className="mt-7" aria-labelledby="wallet-balances-title">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="wallet-balances-title" className="text-[15px] font-semibold text-[#29463a]">
              Balances by currency
            </h2>
          </div>

          {wallets.length ? (
            <div className="space-y-4">
              {wallets.map((wallet) => (
                <div key={wallet.id} className="overflow-hidden rounded-[4px] border border-[#dfe5e1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#e7ece9] px-4 py-3 sm:px-5">
                    <span className="text-[11px] font-bold text-[#3d6652]">{wallet.currency}</span>
                    <span className="text-[10px] text-[#87928b]">Wallet balance</span>
                  </div>
                  <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                      ["Available balance", wallet.availableBalance],
                      ["Total earnings", wallet.totalEarned],
                      ["Pending balance", wallet.pendingBalance],
                      ["On-hold balance", wallet.onHoldBalance],
                      ["Total withdrawn", wallet.totalWithdrawn],
                    ].map(([label, amount], index) => (
                      <div
                        key={label as string}
                        className={`min-w-0 px-4 py-4 sm:px-5 ${index > 0 ? "border-l border-[#edf1ee]" : ""} ${index >= 2 ? "border-t border-[#edf1ee] lg:border-t-0" : ""}`}
                      >
                        <dt className="text-[10px] font-medium text-[#78857e]">{label as string}</dt>
                        <dd className={`mt-2 break-words text-[16px] font-semibold tabular-nums ${index === 0 ? "text-[#176b50]" : "text-[#243c32]"}`}>
                          {formatCurrency(amount as { toString(): string }, wallet.currency)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {eligibleForPayout && stripeAccount?.defaultCurrency === wallet.currency && minimumWithdrawalAmount && (
                    <div className="px-4 pb-4 sm:px-5">
                      <PublisherWithdrawalForm
                        walletId={wallet.id}
                        currency={wallet.currency}
                        availableBalance={wallet.availableBalance.toFixed(getCurrencyMinorUnitExponent(wallet.currency))}
                        minimumAmount={minimumWithdrawalAmount}
                        amountStep={minimumWithdrawalStep}
                        idempotencyKey={randomUUID()}
                      />
                    </div>
                  )}
                  {eligibleForPayout && stripeAccount?.defaultCurrency === wallet.currency && !minimumWithdrawalAmount && (
                    <p className="border-t border-[#e7ece9] px-4 py-3 text-[10px] text-[#89651d] sm:px-5">
                      Withdrawal is unavailable until PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT is configured.
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-[#cbd7cf] bg-white/70 px-5 py-8 text-center">
              <p className="text-[13px] font-semibold text-[#30483d]">No wallet balance yet</p>
              <p className="mx-auto mt-1 max-w-[440px] text-[11px] leading-5 text-[#849088]">
                Wallet balances appear when an order payment is captured. Earnings become available after the advertiser approves the completed order.
              </p>
            </div>
          )}
        </section>

        <section className="mt-9" aria-labelledby="wallet-transactions-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="wallet-transactions-title" className="text-[15px] font-semibold text-[#29463a]">
                Transaction history
              </h2>
              <p className="mt-1 text-[11px] text-[#87928b]">
                {transactionCount.toLocaleString("en-US")} {transactionCount === 1 ? "transaction" : "transactions"}
              </p>
            </div>
          </div>

          {transactions.length ? (
            <div className="overflow-x-auto rounded-[4px] border border-[#dfe5e1] bg-white">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e3eae5] bg-[#f7f9f7] text-[9px] font-bold uppercase text-[#78857e]">
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Related order / payout</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const isDeduction = transaction.type === "REFUND_DEDUCTION" || transaction.type === "PAYOUT_REQUEST" || transaction.type === "PAYOUT_COMPLETED";
                    const amountPrefix = transaction.type === "PAYOUT_FAILED" ? "" : isDeduction ? "−" : "+";
                    const rowStatus = transaction.payoutRequest?.status ?? transaction.status;
                    const displayStatus = transaction.payoutRequest
                      ? payoutStatusLabel(transaction.payoutRequest)
                      : transaction.status.replaceAll("_", " ").toLowerCase();
                    const amountColor = transaction.type === "PAYOUT_FAILED"
                      ? "text-[#89651d]"
                      : isDeduction
                        ? "text-[#a34a3d]"
                        : "text-[#244b3b]";

                    return (
                      <tr key={transaction.id} className="border-b border-[#eef2ef] last:border-0">
                        <td className="px-4 py-3 text-[10px] font-semibold tabular-nums text-[#4c6257]" title={transaction.id}>
                          TX-{transaction.id.slice(-8).toUpperCase()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[11px] text-[#65736c]">
                          {formatDate(transaction.payoutRequest?.requestedAt ?? transaction.createdAt)}
                          {transaction.payoutRequest?.status === "COMPLETED" && transaction.payoutRequest.processedAt && (
                            <span className="mt-1 block text-[9px] text-[#2e7151]">Paid {formatDate(transaction.payoutRequest.processedAt)}</span>
                          )}
                        </td>
                        <td className="max-w-[250px] px-4 py-3 text-[11px] text-[#53645b]">
                          {transaction.description}
                          {transaction.payoutRequest?.failureReason && (
                            <span className="mt-1 block text-[9px] leading-4 text-[#89651d]" title={transaction.payoutRequest.failureReason}>
                              {transaction.payoutRequest.failureReason.slice(0, 120)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[10px] font-medium text-[#65736c]">{transactionLabel(transaction.type)}</td>
                        <td className={`whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold tabular-nums ${amountColor}`}>
                          {amountPrefix}{formatCurrency(transaction.amount, transaction.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex whitespace-nowrap px-2 py-1 text-[9px] font-bold ${statusStyle(rowStatus)}`}>
                            {displayStatus}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[10px]">
                          {transaction.orderId ? (
                            <Link href={`/publisher/orders/${transaction.orderId}`} className="inline-flex items-center gap-1 font-semibold text-[#286d5d] hover:text-[#0e7a5a]">
                              {transaction.orderId.slice(-8).toUpperCase()}
                              <ArrowRight size={11} />
                            </Link>
                          ) : transaction.payoutRequest ? (
                            <div className="flex flex-col items-start text-[10px] text-[#52645b]" title={transaction.payoutRequest.failureReason ?? undefined}>
                              {transaction.payoutRequest.stripeTransferId && (
                                <span>Transfer {transaction.payoutRequest.stripeTransferId.slice(-8).toUpperCase()}</span>
                              )}
                              {transaction.payoutRequest.stripePayoutId && (
                                <span>Bank payout {transaction.payoutRequest.stripePayoutId.slice(-8).toUpperCase()}</span>
                              )}
                              {!transaction.payoutRequest.stripeTransferId && !transaction.payoutRequest.stripePayoutId && (
                                <span>Request {transaction.payoutRequest.id.slice(-8).toUpperCase()}</span>
                              )}
                              {(transaction.payoutRequest.status === "FAILED" || (transaction.payoutRequest.status === "PROCESSING" && !transaction.payoutRequest.stripePayoutId)) && transaction.payoutRequest.stripeTransferId && (
                                <PublisherPayoutRetryForm payoutRequestId={transaction.payoutRequest.id} />
                              )}
                            </div>
                          ) : (
                            <span className="text-[#a0aaa4]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="border border-dashed border-[#cbd7cf] bg-white/70 px-5 py-8 text-center">
              <p className="text-[13px] font-semibold text-[#30483d]">No transactions yet</p>
              <p className="mt-1 text-[11px] text-[#849088]">Order earnings and adjustments will appear here.</p>
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Wallet transaction pages" className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[10px] text-[#849088]">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link href={`/publisher/wallet?page=${page - 1}`} className="border border-[#d8e2dc] bg-white px-3 py-2 text-[10px] font-semibold text-[#466253] hover:border-[#9bb9a7]">
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link href={`/publisher/wallet?page=${page + 1}`} className="inline-flex items-center gap-1 border border-[#d8e2dc] bg-white px-3 py-2 text-[10px] font-semibold text-[#466253] hover:border-[#9bb9a7]">
                    Next <ArrowRight size={12} />
                  </Link>
                )}
              </div>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}