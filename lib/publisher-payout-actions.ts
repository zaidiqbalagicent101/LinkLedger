"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requirePublisherProfile, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";
import { logPaymentEvent } from "@/lib/razorpay";
import {
  assertStripePayoutCurrencySupported,
  getMinimumWithdrawalAmount,
  getStripeConnectPlatformCountry,
  syncStripeConnectedAccount,
  toMinorUnitsExact,
} from "@/lib/stripe-connect";

export type PublisherPayoutActionState = {
  message?: string;
  success?: boolean;
};

const withdrawalSchema = z.object({
  walletId: z.string().cuid(),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  amount: z.string().trim().regex(/^\d{1,12}(?:\.\d{1,3})?$/),
  idempotencyKey: z.string().uuid(),
});

const payoutReviewSchema = z.object({
  payoutRequestId: z.string().cuid(),
  decision: z.enum(["APPROVE", "REJECT"]),
});

function safeErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Stripe could not process the request.";
}

function hasDefinitiveStripeFailure(error: unknown) {
  if (!error || typeof error !== "object" || !("statusCode" in error)) return false;
  const statusCode = error.statusCode;
  return typeof statusCode === "number" && statusCode >= 400 && statusCode < 500 && statusCode !== 429;
}

async function getPublisherStripeAccount(publisherId: string, currency: string) {
  const stored = await prisma.stripeAccount.findUnique({ where: { publisherId } });
  if (!stored) throw new Error("Connect a Stripe account before requesting a withdrawal.");
  if (stored.defaultCurrency !== currency) {
    throw new Error(`This Stripe account is configured for ${stored.defaultCurrency ?? "another currency"}.`);
  }

  const refreshed = await syncStripeConnectedAccount(publisherId, stored.stripeAccountId);
  if (!refreshed.onboardingCompleted || !refreshed.detailsSubmitted) {
    throw new Error("Complete Stripe verification before requesting a withdrawal.");
  }
  if (!refreshed.stripeTransfersEnabled || !refreshed.payoutsEnabled || !refreshed.manualPayoutsEnabled) {
    throw new Error("Stripe has not enabled transfers and manual bank payouts for this account yet.");
  }
  if (refreshed.country !== getStripeConnectPlatformCountry()) {
    throw new Error("This connected account is outside the configured Stripe platform country.");
  }
  await assertStripePayoutCurrencySupported(refreshed.country, currency);
  return refreshed;
}

async function setPayoutProcessing(payoutRequestId: string, message: string) {
  await prisma.$transaction(async (transaction) => {
    await transaction.payoutRequest.updateMany({
      where: { id: payoutRequestId, status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "PROCESSING", failureReason: message },
    });
    await transaction.walletTransaction.updateMany({
      where: {
        payoutRequestId,
        type: "PAYOUT_REQUEST",
        status: { in: ["PENDING", "PROCESSING"] },
      },
      data: { status: "PROCESSING" },
    });
  });
}

async function markConnectedBankPayoutFailure(
  payoutRequestId: string,
  attemptCount: number,
  reason: string,
) {
  await prisma.$transaction(async (transaction) => {
    const request = await transaction.payoutRequest.findUnique({
      where: { id: payoutRequestId },
      select: { id: true, walletId: true, publisherId: true, currency: true, amount: true },
    });
    if (!request) return;

    const changed = await transaction.payoutRequest.updateMany({
      where: {
        id: payoutRequestId,
        status: "PROCESSING",
        payoutAttemptCount: attemptCount,
        stripePayoutId: null,
      },
      data: { status: "FAILED", failureReason: reason, processedAt: new Date() },
    });
    if (changed.count !== 1) return;

    await transaction.walletTransaction.updateMany({
      where: { payoutRequestId, type: "PAYOUT_REQUEST", status: "PROCESSING" },
      data: { status: "FAILED" },
    });
    await transaction.walletTransaction.create({
      data: {
        walletId: request.walletId,
        publisherId: request.publisherId,
        payoutRequestId,
        type: "PAYOUT_FAILED",
        status: "FAILED",
        amount: request.amount,
        currency: request.currency,
        description: `Stripe bank payout attempt failed: ${reason.slice(0, 320)}`,
        referenceId: `payout-bank-failed:${payoutRequestId}:${attemptCount}`,
      },
    });
  });
}

async function releaseUntransferredReservation(payoutRequestId: string, reason: string) {
  await prisma.$transaction(async (transaction) => {
    const request = await transaction.payoutRequest.findUnique({
      where: { id: payoutRequestId },
      select: { id: true, walletId: true, publisherId: true, currency: true, amount: true, stripeTransferId: true },
    });
    if (!request || request.stripeTransferId) return;

    const changed = await transaction.payoutRequest.updateMany({
      where: {
        id: payoutRequestId,
        status: { in: ["PENDING", "PROCESSING"] },
        stripeTransferId: null,
      },
      data: { status: "FAILED", failureReason: reason, processedAt: new Date() },
    });
    if (changed.count !== 1) return;

    const released = await transaction.publisherWallet.updateMany({
      where: { id: request.walletId, onHoldBalance: { gte: request.amount } },
      data: {
        availableBalance: { increment: request.amount },
        onHoldBalance: { decrement: request.amount },
      },
    });
    if (released.count !== 1) throw new Error("Reserved wallet balance could not be released safely.");
    await transaction.walletTransaction.updateMany({
      where: { payoutRequestId, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "FAILED" },
    });
    await transaction.walletTransaction.create({
      data: {
        walletId: request.walletId,
        publisherId: request.publisherId,
        payoutRequestId,
        type: "PAYOUT_FAILED",
        status: "FAILED",
        amount: request.amount,
        currency: request.currency,
        description: `Withdrawal transfer failed: ${reason.slice(0, 360)}`,
        referenceId: `payout-transfer-failed:${payoutRequestId}`,
      },
    });
  });
}

async function createConnectedBankPayout(payoutRequestId: string) {
  const request = await prisma.payoutRequest.findUnique({
    where: { id: payoutRequestId },
    include: { publisher: { select: { stripeAccount: true } } },
  });
  const stripeAccount = request?.publisher.stripeAccount;
  if (!request || !stripeAccount) {
    return { message: "Withdrawal request or Stripe account was not found." };
  }
  if (request.status === "COMPLETED") {
    return { success: true, message: "This withdrawal has already reached the bank." };
  }
  if (request.stripePayoutId) {
    return { success: true, message: "Your bank payout is processing. Stripe will update its status here." };
  }

  const amountMinor = toMinorUnitsExact(request.amount, request.currency);
  const stripe = getStripeClient();

  try {
    const externalAccounts = await stripe.accounts.listExternalAccounts(
      stripeAccount.stripeAccountId,
      { object: "bank_account", limit: 100 },
    );
    const hasUsableBankAccount = externalAccounts.data.some((externalAccount) =>
      externalAccount.object === "bank_account" &&
      !["errored", "verification_failed"].includes(externalAccount.status ?? ""),
    );
    if (!hasUsableBankAccount) {
      const message = "No external bank account is linked to this Stripe account. Add a bank account before retrying.";
      await setPayoutProcessing(payoutRequestId, message);
      logPaymentEvent("stripe_bank_payout_missing_external_account", {
        payoutRequestId,
        stripeAccountId: stripeAccount.stripeAccountId,
      });
      return { message };
    }

    const connectedBalance = await stripe.balance.retrieve({}, {
      stripeAccount: stripeAccount.stripeAccountId,
    });
    const availableCardBalance = connectedBalance.available.find(
      (entry) => entry.currency.toUpperCase() === request.currency,
    )?.source_types?.card ?? 0;
    if (availableCardBalance < amountMinor) {
      const message = "Transfer has been made. Stripe is still settling funds before the bank payout can be created.";
      logPaymentEvent("stripe_connected_balance_insufficient", {
        payoutRequestId,
        stripeAccountId: stripeAccount.stripeAccountId,
        availableAmount: availableCardBalance,
        requestedAmount: amountMinor,
        currency: request.currency,
      });
      await setPayoutProcessing(payoutRequestId, message);
      return { success: true, message };
    }

    let attemptCount = request.payoutAttemptCount;
    if (attemptCount === 0) {
      const changed = await prisma.payoutRequest.updateMany({
        where: {
          id: payoutRequestId,
          status: "PROCESSING",
          stripePayoutId: null,
          payoutAttemptCount: 0,
        },
        data: { payoutAttemptCount: 1 },
      });
      if (changed.count === 1) {
        attemptCount = 1;
      } else {
        const latest = await prisma.payoutRequest.findUnique({
          where: { id: payoutRequestId },
          select: { payoutAttemptCount: true, stripePayoutId: true, status: true },
        });
        if (!latest || latest.status === "COMPLETED") {
          return { success: true, message: "Stripe has completed this withdrawal." };
        }
        if (latest.stripePayoutId) {
          return { success: true, message: "Your bank payout is processing. Stripe will update its status here." };
        }
        attemptCount = latest.payoutAttemptCount;
      }
    }

    const payout = await stripe.payouts.create(
      {
        amount: amountMinor,
        currency: request.currency.toLowerCase(),
        source_type: "card",
        description: `LinkLedger withdrawal ${request.id}`,
        metadata: {
          payoutRequestId: request.id,
          publisherId: request.publisherId,
          transferId: request.stripeTransferId ?? "",
          payoutAttempt: String(attemptCount),
        },
      },
      {
        stripeAccount: stripeAccount.stripeAccountId,
        idempotencyKey: `linkledger-bank-payout-${request.id}-${attemptCount}`,
      },
    );

    await prisma.$transaction(async (transaction) => {
      await transaction.payoutRequest.updateMany({
        where: { id: request.id, status: { in: ["PENDING", "PROCESSING"] } },
        data: {
          stripePayoutId: payout.id,
          status: "PROCESSING",
          failureReason: null,
          processedAt: new Date(),
        },
      });
      await transaction.walletTransaction.updateMany({
        where: { payoutRequestId: request.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING"] } },
        data: { status: "PROCESSING" },
      });
    });

    logPaymentEvent("stripe_bank_payout_created", {
      payoutRequestId: request.id,
      stripePayoutId: payout.id,
      stripeAccountId: stripeAccount.stripeAccountId,
      amount: amountMinor,
      currency: request.currency,
      attemptNumber: attemptCount,
    });

    return {
      success: true,
      message: "Withdrawal submitted to Stripe. It will be marked complete after Stripe confirms the bank payout.",
    };
  } catch (error) {
    const message = safeErrorMessage(error).slice(0, 1500);
    logPaymentEvent("stripe_bank_payout_creation_failed", {
      payoutRequestId,
      stripePayoutId: request.stripePayoutId,
      attemptNumber: request.payoutAttemptCount || 1,
      definitive: hasDefinitiveStripeFailure(error),
      error: message,
    });
    if (hasDefinitiveStripeFailure(error)) {
      await markConnectedBankPayoutFailure(payoutRequestId, request.payoutAttemptCount || 1, message);
      return {
        message: "Stripe rejected the bank payout. Funds remain in your connected Stripe balance; update the account details and retry.",
      };
    }
    await setPayoutProcessing(payoutRequestId, message);
    console.error("stripe_connected_bank_payout_failed", { payoutRequestId, message });
    return {
      success: true,
      message: "Your transfer is reserved and will not be duplicated. Check the withdrawal status or retry after fixing the Stripe account.",
    };
  }
}

async function processPayoutRequest(payoutRequestId: string) {
  let request = await prisma.payoutRequest.findUnique({
    where: { id: payoutRequestId },
    include: { publisher: { select: { stripeAccount: true } } },
  });
  if (!request || !request.publisher.stripeAccount) return { message: "Withdrawal request or Stripe account was not found." };
  if (request.status === "COMPLETED") return { success: true, message: "This withdrawal has already reached the bank." };
  if (request.status === "ON_HOLD") {
    return { message: "This withdrawal is on hold for review and cannot be retried yet." };
  }
  if (request.status === "FAILED" && !request.stripeTransferId) {
    return { message: "This transfer failed and its funds were returned to your available balance. Refresh to make a new request." };
  }

  try {
    const currentAccount = await getPublisherStripeAccount(request.publisherId, request.currency);
    if (currentAccount.stripeAccountId !== request.publisher.stripeAccount.stripeAccountId) {
      return { message: "The connected Stripe account changed. Refresh the wallet before retrying." };
    }
  } catch (error) {
    await setPayoutProcessing(request.id, safeErrorMessage(error));
    return { message: safeErrorMessage(error) };
  }

  const stripe = getStripeClient();
  let transferId = request.stripeTransferId;
  if (!transferId) {
    await setPayoutProcessing(request.id, "Waiting for Stripe to confirm the platform transfer.");
    try {
      const amountMinor = toMinorUnitsExact(request.amount, request.currency);
      const transfer = await stripe.transfers.create(
        {
          amount: amountMinor,
          currency: request.currency.toLowerCase(),
          destination: request.publisher.stripeAccount.stripeAccountId,
          source_type: "card",
          transfer_group: `publisher-payout-${request.id}`,
          description: `Publisher wallet withdrawal ${request.id}`,
          metadata: {
            payoutRequestId: request.id,
            publisherId: request.publisherId,
          },
        },
        { idempotencyKey: `linkledger-platform-transfer-${request.id}` },
      );
      transferId = transfer.id;
      await prisma.$transaction(async (transaction) => {
        await transaction.payoutRequest.updateMany({
          where: { id: payoutRequestId, status: { in: ["PENDING", "PROCESSING"] }, stripeTransferId: null },
          data: { stripeTransferId: transfer.id, status: "PROCESSING", failureReason: null },
        });
        await transaction.walletTransaction.updateMany({
          where: { payoutRequestId, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING"] } },
          data: { status: "PROCESSING" },
        });
      });
      logPaymentEvent("stripe_transfer_created", {
        payoutRequestId: request.id,
        stripeTransferId: transfer.id,
        stripeAccountId: request.publisher.stripeAccount.stripeAccountId,
        amount: amountMinor,
        currency: request.currency,
      });
    } catch (error) {
      const message = safeErrorMessage(error).slice(0, 1500);
      logPaymentEvent("stripe_transfer_creation_failed", {
        payoutRequestId: request.id,
        definitive: hasDefinitiveStripeFailure(error),
        error: message,
      });
      if (hasDefinitiveStripeFailure(error)) {
        await releaseUntransferredReservation(request.id, message);
        revalidatePath("/publisher/wallet");
        return { message: "Stripe rejected the transfer. The reserved amount was returned to your available balance." };
      }
      await setPayoutProcessing(request.id, message);
      console.error("stripe_platform_transfer_uncertain", { payoutRequestId: request.id, message });
      return {
        success: true,
        message: "Stripe is confirming the transfer. Your balance remains reserved to prevent a duplicate payment.",
      };
    }
  }

  request = await prisma.payoutRequest.findUnique({
    where: { id: payoutRequestId },
    include: { publisher: { select: { stripeAccount: true } } },
  });
  if (!request || !request.publisher.stripeAccount) return { message: "Withdrawal request or Stripe account was not found." };
  if (request.stripePayoutId) {
    return { success: true, message: "Your bank payout is processing. Stripe will update its status here." };
  }

  return createConnectedBankPayout(payoutRequestId);
}

export async function requestPublisherWithdrawalAction(
  _previousState: PublisherPayoutActionState | undefined,
  formData: FormData,
): Promise<PublisherPayoutActionState> {
  const publisher = await requirePublisherProfile();
  const parsed = withdrawalSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { message: "Enter a valid withdrawal amount and try again." };

  const { currency, amount: rawAmount, walletId, idempotencyKey } = parsed.data;
  const existingRequest = await prisma.payoutRequest.findUnique({
    where: { idempotencyKey },
    select: { id: true, publisherId: true, status: true },
  });
  if (existingRequest) {
    if (existingRequest.publisherId !== publisher.id) return { message: "This withdrawal request is not available." };
    return {
      success: ["PENDING", "PROCESSING", "COMPLETED"].includes(existingRequest.status),
      message: existingRequest.status === "PENDING"
        ? "Your withdrawal request is awaiting admin review."
        : existingRequest.status === "COMPLETED"
          ? "This withdrawal has already reached the bank."
          : existingRequest.status === "PROCESSING"
            ? "This withdrawal is already being processed."
            : "This withdrawal request is no longer active. Submit a new request if its funds are available.",
    };
  }

  let amount: Prisma.Decimal;
  let minimumAmount: Prisma.Decimal;
  try {
    amount = new Prisma.Decimal(rawAmount);
    minimumAmount = getMinimumWithdrawalAmount(currency);
    toMinorUnitsExact(amount, currency);
  } catch (error) {
    return { message: safeErrorMessage(error) };
  }
  if (amount.lt(minimumAmount)) {
    return { message: `The minimum withdrawal is ${minimumAmount.toFixed()} ${currency}.` };
  }

  const wallet = await prisma.publisherWallet.findFirst({
    where: { id: walletId, publisherId: publisher.id, currency },
    select: { id: true, availableBalance: true },
  });
  if (!wallet) return { message: "Wallet not found." };
  if (amount.gt(wallet.availableBalance)) return { message: "Withdrawal exceeds your available balance." };

  try {
    await getPublisherStripeAccount(publisher.id, currency);
  } catch (error) {
    return { message: safeErrorMessage(error) };
  }

  let payoutRequestId: string;
  try {
    payoutRequestId = await prisma.$transaction(async (transaction) => {
      const reserved = await transaction.publisherWallet.updateMany({
        where: {
          id: wallet.id,
          publisherId: publisher.id,
          currency,
          availableBalance: { gte: amount },
        },
        data: {
          availableBalance: { decrement: amount },
          onHoldBalance: { increment: amount },
        },
      });
      if (reserved.count !== 1) throw new Error("Available balance changed. Refresh the wallet and try again.");

      const payoutRequest = await transaction.payoutRequest.create({
        data: {
          publisherId: publisher.id,
          walletId: wallet.id,
          idempotencyKey,
          amount,
          currency,
          status: "PENDING",
        },
        select: { id: true },
      });
      await transaction.walletTransaction.create({
        data: {
          walletId: wallet.id,
          publisherId: publisher.id,
          payoutRequestId: payoutRequest.id,
          type: "PAYOUT_REQUEST",
          status: "PENDING",
          amount,
          currency,
          description: `Withdrawal request ${payoutRequest.id}`,
          referenceId: `payout-request:${payoutRequest.id}`,
        },
      });
      return payoutRequest.id;
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const duplicate = await prisma.payoutRequest.findUnique({
        where: { idempotencyKey },
        select: { id: true, publisherId: true },
      });
      if (duplicate?.publisherId === publisher.id) return processPayoutRequest(duplicate.id);
    }
    return { message: safeErrorMessage(error) };
  }

  logPaymentEvent("publisher_withdrawal_requested", {
    payoutRequestId,
    publisherId: publisher.id,
    amount: amount.toString(),
    currency,
  });
  revalidatePath("/publisher/wallet");
  revalidatePath("/admin/payouts");
  return { success: true, message: "Your withdrawal request is awaiting admin review." };
}

export async function reviewPublisherPayoutAction(
  _previousState: PublisherPayoutActionState | undefined,
  formData: FormData,
): Promise<PublisherPayoutActionState> {
  const admin = await requireRole("ADMIN");
  const parsed = payoutReviewSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { message: "Withdrawal request not found." };

  const { payoutRequestId, decision } = parsed.data;
  if (decision === "REJECT") {
    try {
      const rejected = await prisma.$transaction(async (transaction) => {
        const request = await transaction.payoutRequest.findFirst({
          where: { id: payoutRequestId, status: "PENDING", stripeTransferId: null, stripePayoutId: null },
          select: { id: true, walletId: true, amount: true },
        });
        if (!request) return false;

        const changed = await transaction.payoutRequest.updateMany({
          where: { id: request.id, status: "PENDING", stripeTransferId: null, stripePayoutId: null },
          data: { status: "REJECTED", failureReason: "Rejected by administrator.", processedAt: new Date() },
        });
        if (changed.count !== 1) return false;

        const released = await transaction.publisherWallet.updateMany({
          where: { id: request.walletId, onHoldBalance: { gte: request.amount } },
          data: {
            availableBalance: { increment: request.amount },
            onHoldBalance: { decrement: request.amount },
          },
        });
        if (released.count !== 1) throw new Error("Reserved wallet balance could not be released safely.");

        await transaction.walletTransaction.updateMany({
          where: { payoutRequestId: request.id, type: "PAYOUT_REQUEST", status: "PENDING" },
          data: { status: "FAILED", description: "Withdrawal request rejected by administrator." },
        });
        return true;
      });

      if (!rejected) return { message: "This request has already been reviewed or processing has started." };
      logPaymentEvent("publisher_withdrawal_rejected", { payoutRequestId, adminId: admin.id });
      revalidatePath("/admin/payouts");
      revalidatePath("/publisher/wallet");
      return { success: true, message: "Withdrawal rejected and reserved funds returned to the publisher wallet." };
    } catch (error) {
      return { message: safeErrorMessage(error) };
    }
  }

  const request = await prisma.payoutRequest.findUnique({
    where: { id: payoutRequestId },
    select: { status: true, stripeTransferId: true, stripePayoutId: true, failureReason: true },
  });
  if (!request) return { message: "Withdrawal request not found." };

  const isApproval = request.status === "PENDING" && !request.stripeTransferId && !request.stripePayoutId;
  const isTransferRetry = request.status === "PROCESSING" && !request.stripeTransferId && !request.stripePayoutId;
  if (!isApproval && !isTransferRetry) {
    return { message: "This request has already been reviewed or a Stripe movement has started." };
  }

  const claimed = await prisma.$transaction(async (transaction) => {
    const changed = await transaction.payoutRequest.updateMany({
      where: isApproval
        ? { id: payoutRequestId, status: "PENDING", stripeTransferId: null, stripePayoutId: null }
        : {
            id: payoutRequestId,
            status: "PROCESSING",
            stripeTransferId: null,
            stripePayoutId: null,
            failureReason: request.failureReason,
          },
      data: {
        status: "PROCESSING",
        failureReason: isApproval
          ? "Approved by administrator; starting Stripe transfer."
          : "Administrator retrying Stripe transfer.",
      },
    });
    if (changed.count !== 1) return false;

    await transaction.walletTransaction.updateMany({
      where: { payoutRequestId, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "PROCESSING" },
    });
    return true;
  });
  if (!claimed) return { message: "This request is already being reviewed or retried." };

  logPaymentEvent(isApproval ? "publisher_withdrawal_approved" : "publisher_withdrawal_transfer_retry", {
    payoutRequestId,
    adminId: admin.id,
  });
  const result = await processPayoutRequest(payoutRequestId);
  revalidatePath("/admin/payouts");
  revalidatePath("/publisher/wallet");
  return result;
}

export async function retryPublisherPayoutAction(
  _previousState: PublisherPayoutActionState | undefined,
  formData: FormData,
): Promise<PublisherPayoutActionState> {
  const publisher = await requirePublisherProfile();
  const requestId = z.string().cuid().safeParse(formData.get("payoutRequestId"));
  if (!requestId.success) return { message: "Withdrawal request not found." };

  const request = await prisma.payoutRequest.findFirst({
    where: { id: requestId.data, publisherId: publisher.id },
    select: { id: true, status: true, stripeTransferId: true, stripePayoutId: true, walletId: true },
  });
  if (!request) return { message: "Withdrawal request not found." };
  if (!request.stripeTransferId) {
    return { message: "This transfer failed before reaching Stripe. The balance was returned; submit a new withdrawal request." };
  }
  if (request.status === "COMPLETED") return { success: true, message: "This withdrawal has already reached the bank." };
  if (request.status === "ON_HOLD") return { message: "This withdrawal is on hold for review and cannot be retried yet." };
  if (request.status !== "FAILED" && request.status !== "PROCESSING") {
    return { message: "This withdrawal is not in a retryable state." };
  }

  if (request.status === "FAILED") {
    const updated = await prisma.$transaction(async (transaction) => {
      const changed = await transaction.payoutRequest.updateMany({
        where: {
          id: request.id,
          publisherId: publisher.id,
          status: "FAILED",
          stripeTransferId: { not: null },
        },
        data: {
          status: "PROCESSING",
          stripePayoutId: null,
          failureReason: null,
          payoutAttemptCount: { increment: 1 },
        },
      });
      if (changed.count !== 1) return false;
      await transaction.walletTransaction.updateMany({
        where: { payoutRequestId: request.id, type: "PAYOUT_REQUEST", status: "FAILED" },
        data: { status: "PROCESSING" },
      });
      return true;
    });
    if (!updated) return { success: true, message: "This withdrawal is already being retried." };
  }

  const result = await processPayoutRequest(request.id);
  revalidatePath("/publisher/wallet");
  return result;
}