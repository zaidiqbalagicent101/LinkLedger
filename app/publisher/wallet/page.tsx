
import Link from "next/link";
import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import { ArrowRight } from "lucide-react";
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

function StatusBadge({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const s = status.toUpperCase();

  if (s === "PENDING" || s === "ON_HOLD") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#f0dfb9] bg-[#fff8e9] px-2 py-1 text-[11px] font-semibold text-[#936313]">
        {label}
      </span>
    );
  }

  if (s === "COMPLETED" || s === "PAID") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#cce9dc] bg-[#eaf6f0] px-2 py-1 text-[11px] font-semibold text-[#0a6149]">
        {label}
      </span>
    );
  }

  if (s === "PROCESSING") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#cfe0f5] bg-[#eef5ff] px-2 py-1 text-[11px] font-semibold text-[#2f5f9e]">
        {label}
      </span>
    );
  }

  if (s === "FAILED" || s === "REJECTED") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#f0d2d2] bg-[#fff0f0] px-2 py-1 text-[11px] font-semibold text-[#a33d3d]">
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#e5eae8] bg-[#f6f8f7] px-2 py-1 text-[11px] font-semibold text-[#5f6f69]">
      {label}
    </span>
  );
}

function payoutStatusLabel(payoutRequest: {
  status: string;
  stripeTransferId: string | null;
  stripePayoutId: string | null;
  failureReason: string | null;
}) {
  if (payoutRequest.status === "PENDING") return "Pending";

  if (payoutRequest.status === "PROCESSING") {
    if (payoutRequest.stripePayoutId) return "Bank payout processing";
    if (payoutRequest.stripeTransferId) return "Funds transferred";
    return "Processing";
  }

  if (payoutRequest.status === "COMPLETED") return "Paid to bank";
  if (payoutRequest.status === "REJECTED") return "Rejected";
  if (payoutRequest.status === "FAILED") return "Payout failed";

  return payoutRequest.status.replaceAll("_", " ");
}

function WalletLoading() {
  return (
    <main
      className="min-h-screen w-full animate-pulse bg-[#f3f6f4]"
      aria-busy="true"
    >
      <div className="h-14 border-b border-[#e0e7e3] bg-white lg:h-16" />

      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="h-8 w-40 rounded-lg bg-[#e5ebe8]" />
        <div className="mt-6 h-44 rounded-xl border border-[#e0e7e3] bg-white" />
        <div className="mt-6 h-72 rounded-xl border border-[#e0e7e3] bg-white" />
      </div>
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

  const requestedPage =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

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
      stripeAccount = await syncStripeConnectedAccount(
        publisher.id,
        initialStripeAccount.stripeAccountId,
      );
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

    if (
      !publisherProfile ||
      publisherCountryCode(publisherProfile.country) !== platformCountry
    ) {
      connectConfigurationMessage = `Stripe Connect is limited to ${platformCountry} publishers on this platform.`;
    } else {
      connectConfigurationReady = true;
    }
  } catch {
    connectConfigurationMessage =
      "Set STRIPE_CONNECT_PLATFORM_COUNTRY to an eligible ISO country code to enable Connect.";
  }

  let minimumWithdrawalAmount: string | null = null;
  let minimumWithdrawalStep = "0.01";

  if (stripeAccount?.defaultCurrency) {
    try {
      const exponent = getCurrencyMinorUnitExponent(
        stripeAccount.defaultCurrency,
      );

      minimumWithdrawalStep =
        exponent === 0 ? "1" : `0.${"0".repeat(exponent - 1)}1`;

      minimumWithdrawalAmount = getMinimumWithdrawalAmount(
        stripeAccount.defaultCurrency,
      ).toFixed(exponent);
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

    prisma.walletTransaction.count({
      where: { publisherId: publisher.id },
    }),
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

  const primaryWallet = wallets[0];

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c]">
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Page heading */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[26px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                Wallet
              </h1>

              <span
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                  eligibleForPayout
                    ? "border-[#cce9dc] bg-[#eaf6f0] text-[#0a6149]"
                    : "border-[#e5eae8] bg-white text-[#6b7c75]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    eligibleForPayout ? "bg-[#0e7a5a]" : "bg-[#9aa7a1]"
                  }`}
                />
                {eligibleForPayout
                  ? "Stripe payouts enabled"
                  : "Stripe setup required"}
              </span>
            </div>

            <p className="mt-1.5 text-[13px] leading-5 text-[#6b7c75]">
              Track your earnings, available balance and payout activity.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-[12px] text-[#82918b]">
              Publisher account
            </span>
            <PublisherAccountMenu />
          </div>
        </div>

        {/* Stripe Connect */}
        <section className="mb-6">
          <StripeConnectPanel
            account={stripeAccount}
            currencies={wallets.map((w) => w.currency)}
            configurationReady={connectConfigurationReady}
            configurationMessage={connectConfigurationMessage}
          />
        </section>

        {/* Wallet balance */}
        {primaryWallet ? (
          <section className="mb-8 overflow-hidden rounded-xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.035)]">
            <div className="flex flex-col gap-3 border-b border-[#edf0ee] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[15px] font-bold text-[#12211c]">
                  Wallet overview
                </h2>

                <span className="rounded-md border border-[#e5eae8] bg-[#f6f8f7] px-2 py-0.5 text-[11px] font-semibold text-[#5f6f69]">
                  {primaryWallet.currency}
                </span>
              </div>

              <Link
                href="/publisher/wallet?connect=manage"
                className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg border border-[#e0e7e3] bg-white px-3 text-[12px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f6faf7] hover:text-[#0e7a5a] sm:self-auto"
              >
                Manage Stripe Connect
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:p-5">
              <div className="rounded-lg border border-[#dcebe2] bg-[#f0f8f3] p-4">
                <p className="text-[12px] font-medium text-[#5f6f69]">
                  Available to withdraw
                </p>

                <p className="mt-2 text-[22px] font-bold tracking-tight text-[#0a6149] tabular-nums">
                  {formatCurrency(
                    primaryWallet.availableBalance,
                    primaryWallet.currency,
                  )}
                </p>

                <p className="mt-1 text-[11px] text-[#71877c]">
                  Ready for payout
                </p>
              </div>

              <div className="rounded-lg border border-[#e5eae8] bg-white p-4">
                <p className="text-[12px] font-medium text-[#6b7c75]">
                  Pending approval
                </p>

                <p className="mt-2 text-[22px] font-bold tracking-tight text-[#12211c] tabular-nums">
                  {formatCurrency(
                    primaryWallet.pendingBalance,
                    primaryWallet.currency,
                  )}
                </p>

                <p className="mt-1 text-[11px] text-[#8a9791]">
                  Awaiting advertiser approval
                </p>
              </div>

              <div className="rounded-lg border border-[#e5eae8] bg-white p-4">
                <p className="text-[12px] font-medium text-[#6b7c75]">
                  Total earned
                </p>

                <p className="mt-2 text-[22px] font-bold tracking-tight text-[#12211c] tabular-nums">
                  {formatCurrency(
                    primaryWallet.totalEarned,
                    primaryWallet.currency,
                  )}
                </p>

                <p className="mt-1 text-[11px] text-[#8a9791]">
                  Lifetime earnings
                </p>
              </div>

              <div className="rounded-lg border border-[#e5eae8] bg-white p-4">
                <p className="text-[12px] font-medium text-[#6b7c75]">
                  Total withdrawn
                </p>

                <p className="mt-2 text-[22px] font-bold tracking-tight text-[#12211c] tabular-nums">
                  {formatCurrency(
                    primaryWallet.totalWithdrawn,
                    primaryWallet.currency,
                  )}
                </p>

                <p className="mt-1 text-[11px] text-[#8a9791]">
                  Lifetime withdrawals
                </p>
              </div>
            </div>

            {/* Withdrawal form */}
            {eligibleForPayout &&
              stripeAccount?.defaultCurrency === primaryWallet.currency &&
              minimumWithdrawalAmount && (
                <div className="border-t border-[#edf0ee] bg-[#fafcfb] px-5 py-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <h3 className="text-[14px] font-bold text-[#12211c]">
                        Withdraw funds
                      </h3>

                      <p className="mt-1 text-[12px] text-[#718079]">
                        Transfer your available balance to your connected bank
                        account.
                      </p>
                    </div>

                    <div className="w-full lg:max-w-[340px]">
                      <label className="mb-1.5 block text-[12px] font-semibold text-[#52645c]">
                        Withdrawal amount ({primaryWallet.currency})
                      </label>

                      <PublisherWithdrawalForm
                        walletId={primaryWallet.id}
                        currency={primaryWallet.currency}
                        availableBalance={primaryWallet.availableBalance.toFixed(
                          getCurrencyMinorUnitExponent(primaryWallet.currency),
                        )}
                        minimumAmount={minimumWithdrawalAmount}
                        amountStep={minimumWithdrawalStep}
                        idempotencyKey={randomUUID()}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] text-[#82918b]">
                    Minimum withdrawal{" "}
                    {formatCurrency(
                      { toString: () => minimumWithdrawalAmount },
                      primaryWallet.currency,
                    )}{" "}
                    · Transfers to connected bank account
                  </p>
                </div>
              )}
          </section>
        ) : (
          <section className="mb-8 rounded-xl border border-dashed border-[#c5d9ce] bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#eef6f1] text-[#0e7a5a]">
              <span className="text-xl font-semibold">$</span>
            </div>

            <h2 className="mt-3 text-[15px] font-bold text-[#12211c]">
              No wallet balance yet
            </h2>

            <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-5 text-[#718079]">
              Wallet balances will appear here when an order payment is
              captured.
            </p>
          </section>
        )}

        {/* Transaction history */}
        <section>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[17px] font-bold text-[#12211c]">
                Transaction history
              </h2>

              <p className="mt-1 text-[12px] text-[#82918b]">
                Your earnings, withdrawals and wallet adjustments.
              </p>
            </div>

            <span className="text-[12px] font-medium text-[#6b7c75]">
              {transactionCount} transaction
              {transactionCount === 1 ? "" : "s"}
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#c5d9ce] bg-white px-6 py-12 text-center">
              <h3 className="text-[14px] font-semibold text-[#12211c]">
                No transactions yet
              </h3>

              <p className="mt-1.5 text-[12px] text-[#718079]">
                Order earnings and adjustments will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-hidden rounded-xl border border-[#e0e7e3] bg-white md:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#e8eeea] bg-[#f7f9f8] text-[11px] font-semibold uppercase tracking-wide text-[#718079]">
                        <th className="px-5 py-3.5">Transaction ID</th>
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-4 py-3.5">Description</th>
                        <th className="px-4 py-3.5">Type</th>
                        <th className="px-4 py-3.5 text-right">Amount</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Reference</th>
                      </tr>
                    </thead>

                    <tbody>
                      {transactions.map((tx) => {
                        const isDeduction =
                          tx.type === "REFUND_DEDUCTION" ||
                          tx.type === "PAYOUT_REQUEST" ||
                          tx.type === "PAYOUT_COMPLETED";

                        const amountPrefix = isDeduction ? "−" : "+";

                        const rowStatus =
                          tx.payoutRequest?.status ?? tx.status;

                        const displayStatus = tx.payoutRequest
                          ? payoutStatusLabel(tx.payoutRequest)
                          : tx.status.replaceAll("_", " ");

                        const amountColor = isDeduction
                          ? "text-[#a33d3d]"
                          : "text-[#0a6149]";

                        return (
                          <tr
                            key={tx.id}
                            className="border-t border-[#edf0ee] transition-colors hover:bg-[#fafcfb]"
                          >
                            <td className="whitespace-nowrap px-5 py-4 text-[12px] font-semibold tabular-nums text-[#52645c]">
                              TX-{tx.id.slice(-8).toUpperCase()}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-[12px] text-[#718079]">
                              {formatDate(
                                tx.payoutRequest?.requestedAt ??
                                  tx.createdAt,
                              )}
                            </td>

                            <td className="max-w-[240px] px-4 py-4 text-[13px] text-[#12211c]">
                              <span className="line-clamp-2">
                                {tx.description}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-[12px] text-[#718079]">
                              {transactionLabel(tx.type)}
                            </td>

                            <td
                              className={`whitespace-nowrap px-4 py-4 text-right text-[13px] font-semibold tabular-nums ${amountColor}`}
                            >
                              {amountPrefix}
                              {formatCurrency(tx.amount, tx.currency)}
                            </td>

                            <td className="px-4 py-4">
                              <StatusBadge
                                status={rowStatus}
                                label={displayStatus}
                              />
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 text-[12px]">
                              {tx.orderId ? (
                                <Link
                                  href={`/publisher/orders/${tx.orderId}`}
                                  className="font-semibold text-[#0e7a5a] transition hover:text-[#0a6149]"
                                >
                                  ORD-{tx.orderId.slice(-4).toUpperCase()}
                                </Link>
                              ) : tx.payoutRequest ? (
                                <div className="flex flex-col items-start gap-1.5">
                                  <span className="text-[#6b7c75]">
                                    PO-
                                    {tx.payoutRequest.id
                                      .slice(-4)
                                      .toUpperCase()}
                                  </span>

                                  {(tx.payoutRequest.status === "FAILED" ||
                                    (tx.payoutRequest.status ===
                                      "PROCESSING" &&
                                      !tx.payoutRequest.stripePayoutId)) &&
                                    tx.payoutRequest.stripeTransferId && (
                                      <PublisherPayoutRetryForm
                                        payoutRequestId={tx.payoutRequest.id}
                                      />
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
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {transactions.map((tx) => {
                  const isDeduction =
                    tx.type === "REFUND_DEDUCTION" ||
                    tx.type === "PAYOUT_REQUEST" ||
                    tx.type === "PAYOUT_COMPLETED";

                  const amountPrefix = isDeduction ? "−" : "+";

                  const rowStatus =
                    tx.payoutRequest?.status ?? tx.status;

                  const displayStatus = tx.payoutRequest
                    ? payoutStatusLabel(tx.payoutRequest)
                    : tx.status.replaceAll("_", " ");

                  const amountColor = isDeduction
                    ? "text-[#a33d3d]"
                    : "text-[#0a6149]";

                  return (
                    <article
                      key={tx.id}
                      className="rounded-xl border border-[#e0e7e3] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#12211c]">
                            {tx.description}
                          </p>

                          <p className="mt-1 text-[12px] text-[#718079]">
                            {formatDate(tx.createdAt)} ·{" "}
                            {transactionLabel(tx.type)}
                          </p>
                        </div>

                        <StatusBadge
                          status={rowStatus}
                          label={displayStatus}
                        />
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#edf0ee] pt-3">
                        <span
                          className={`text-[16px] font-bold tabular-nums ${amountColor}`}
                        >
                          {amountPrefix}
                          {formatCurrency(tx.amount, tx.currency)}
                        </span>

                        {tx.orderId && (
                          <Link
                            href={`/publisher/orders/${tx.orderId}`}
                            className="text-[12px] font-semibold text-[#0e7a5a]"
                          >
                            View order →
                          </Link>
                        )}
                      </div>

                      {tx.payoutRequest &&
                        (tx.payoutRequest.status === "FAILED" ||
                          (tx.payoutRequest.status === "PROCESSING" &&
                            !tx.payoutRequest.stripePayoutId)) &&
                        tx.payoutRequest.stripeTransferId && (
                          <div className="mt-3 border-t border-[#edf0ee] pt-3">
                            <PublisherPayoutRetryForm
                              payoutRequestId={tx.payoutRequest.id}
                            />
                          </div>
                        )}
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-5 flex items-center justify-between border-t border-[#e0e7e3] pt-4">
              <span className="text-[12px] text-[#718079]">
                Page {page} of {totalPages}
              </span>

              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/publisher/wallet?page=${page - 1}`}
                    className="inline-flex h-9 items-center rounded-lg border border-[#e0e7e3] bg-white px-3.5 text-[12px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f6faf7]"
                  >
                    Previous
                  </Link>
                )}

                {page < totalPages && (
                  <Link
                    href={`/publisher/wallet?page=${page + 1}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e0e7e3] bg-white px-3.5 text-[12px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f6faf7]"
                  >
                    Next
                    <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            </nav>
          )}
        </section>

        <footer className="mt-10 border-t border-[#e0e7e3] pt-5 text-center text-[11px] text-[#8a9791]">
          © 2026 LinkLedger
        </footer>
      </div>
    </main>
  );
}
