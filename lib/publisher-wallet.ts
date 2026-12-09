import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { PaymentProvider } from "@/generated/prisma/enums";
import { getCurrencyMinorUnitExponent } from "@/lib/money";

type WalletTransactionClient = Prisma.TransactionClient;

function fromMinorUnits(amount: number, currency: string) {
  const exponent = getCurrencyMinorUnitExponent(currency);
  return new Prisma.Decimal(amount).div(10 ** exponent);
}

export async function recordCapturedPublisherEarning(
  transaction: WalletTransactionClient,
  orderId: string,
  paymentAttemptId: string,
) {
  const order = await transaction.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      paymentAmount: true,
      paymentCurrency: true,
      website: {
        select: {
          publisherProfile: { select: { userId: true } },
        },
      },
    },
  });

  if (
    !order ||
    order.paymentStatus !== "PAID" ||
    !order.paymentAmount ||
    !order.paymentCurrency ||
    !order.website
  ) {
    return;
  }

  const referenceId = `order-earning:${paymentAttemptId}`;
  const existing = await transaction.walletTransaction.findUnique({
    where: { referenceId },
    select: { id: true },
  });
  if (existing) return;

  const publisherId = order.website.publisherProfile.userId;
  const amount = fromMinorUnits(order.paymentAmount, order.paymentCurrency);
  const wallet = await transaction.publisherWallet.upsert({
    where: {
      publisherId_currency: {
        publisherId,
        currency: order.paymentCurrency,
      },
    },
    update: {},
    create: {
      publisherId,
      currency: order.paymentCurrency,
    },
    select: { id: true },
  });

  const status = order.status === "COMPLETED"
    ? "COMPLETED"
    : order.status === "CANCELLED"
      ? "ON_HOLD"
      : "PENDING";

  await transaction.walletTransaction.create({
    data: {
      walletId: wallet.id,
      publisherId,
      orderId: order.id,
      paymentAttemptId,
      type: "ORDER_EARNING",
      status,
      amount,
      currency: order.paymentCurrency,
      description: `Publisher earning for order ${order.id}`,
      referenceId,
    },
  });

  await transaction.publisherWallet.update({
    where: { id: wallet.id },
    data: {
      totalEarned: { increment: amount },
      ...(status === "COMPLETED"
        ? { availableBalance: { increment: amount } }
        : status === "ON_HOLD"
          ? { onHoldBalance: { increment: amount } }
          : { pendingBalance: { increment: amount } }),
    },
  });
}

export async function releaseCompletedPublisherEarnings(
  transaction: WalletTransactionClient,
  orderId: string,
) {
  const order = await transaction.order.findUnique({
    where: { id: orderId },
    select: { status: true, paymentStatus: true },
  });
  if (!order || order.status !== "COMPLETED" || order.paymentStatus !== "PAID") return;

  const earnings = await transaction.walletTransaction.findMany({
    where: { orderId, type: "ORDER_EARNING", status: "PENDING" },
    select: { id: true, walletId: true, paymentAttemptId: true, amount: true },
  });

  for (const earning of earnings) {
    const refunds = earning.paymentAttemptId
      ? await transaction.walletTransaction.aggregate({
          where: {
            paymentAttemptId: earning.paymentAttemptId,
            type: "REFUND_DEDUCTION",
            status: "COMPLETED",
          },
          _sum: { amount: true },
        })
      : null;
    const netAmount = earning.amount.minus(refunds?._sum.amount ?? 0);
    const changed = await transaction.walletTransaction.updateMany({
      where: { id: earning.id, status: "PENDING" },
      data: { status: "COMPLETED" },
    });
    if (changed.count !== 1 || netAmount.lte(0)) continue;

    await transaction.publisherWallet.update({
      where: { id: earning.walletId },
      data: {
        pendingBalance: { decrement: netAmount },
        availableBalance: { increment: netAmount },
      },
    });
  }
}

export async function recordPublisherRefundDeduction(
  transaction: WalletTransactionClient,
  {
    orderId,
    paymentAttemptId,
    provider,
    refundId,
    amountMinor,
  }: {
    orderId: string;
    paymentAttemptId: string;
    provider: PaymentProvider;
    refundId: string;
    amountMinor: number;
  },
) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return;

  const referenceId = `refund:${provider.toLowerCase()}:${refundId}`;
  const existingRefund = await transaction.walletTransaction.findUnique({
    where: { referenceId },
    select: { id: true },
  });
  if (existingRefund) return;

  const earning = await transaction.walletTransaction.findUnique({
    where: { referenceId: `order-earning:${paymentAttemptId}` },
    select: {
      orderId: true,
      walletId: true,
      publisherId: true,
      paymentAttemptId: true,
      status: true,
      amount: true,
      currency: true,
    },
  });
  if (!earning || earning.orderId !== orderId || !earning.paymentAttemptId) return;

  const priorRefunds = await transaction.walletTransaction.aggregate({
    where: {
      paymentAttemptId,
      type: "REFUND_DEDUCTION",
      status: "COMPLETED",
    },
    _sum: { amount: true },
  });
  const remainingEarning = earning.amount.minus(priorRefunds._sum.amount ?? 0);
  const requestedAmount = fromMinorUnits(amountMinor, earning.currency);
  const amount = requestedAmount.lt(remainingEarning) ? requestedAmount : remainingEarning;
  if (amount.lte(0)) return;

  const wallet = await transaction.publisherWallet.findUnique({
    where: { id: earning.walletId },
    select: { availableBalance: true, pendingBalance: true, onHoldBalance: true },
  });
  if (!wallet) return;

  const balanceField = earning.status === "PENDING"
    ? "pendingBalance"
    : earning.status === "ON_HOLD"
      ? "onHoldBalance"
      : "availableBalance";
  const sourceBalance = wallet[balanceField];
  const canDeduct = sourceBalance.gte(amount);
  const amountToHold = canDeduct
    ? new Prisma.Decimal(0)
    : sourceBalance.greaterThan(0)
      ? sourceBalance
      : new Prisma.Decimal(0);

  await transaction.walletTransaction.create({
    data: {
      walletId: earning.walletId,
      publisherId: earning.publisherId,
      orderId,
      paymentAttemptId,
      type: "REFUND_DEDUCTION",
      status: canDeduct ? "COMPLETED" : "ON_HOLD",
      amount,
      currency: earning.currency,
      description: canDeduct
        ? `Refund deduction for order ${orderId}`
        : `Refund deduction for order ${orderId} held for review`,
      referenceId,
    },
  });

  if (canDeduct) {
    await transaction.publisherWallet.update({
      where: { id: earning.walletId },
      data: {
        [balanceField]: { decrement: amount },
        totalEarned: { decrement: amount },
      },
    });
  } else {
    if (amountToHold.gt(0) && balanceField !== "onHoldBalance") {
      await transaction.publisherWallet.update({
        where: { id: earning.walletId },
        data: {
          [balanceField]: { decrement: amountToHold },
          onHoldBalance: { increment: amountToHold },
        },
      });
    }
  }
}