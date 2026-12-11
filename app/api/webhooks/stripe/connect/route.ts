import "server-only";

import crypto from "node:crypto";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { logPaymentEvent } from "@/lib/razorpay";
import {
  getStripeClient,
  getStripeConnectAccountWebhookSecret,
  getStripeConnectWebhookSecret,
} from "@/lib/stripe";
import { syncStripeConnectedAccount } from "@/lib/stripe-connect";
import { toMinorUnitsExact } from "@/lib/stripe-connect";

function payoutRequestIdFrom(payout: Stripe.Payout) {
  return payout.metadata?.payoutRequestId || null;
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("stripe-signature");

  let event: Stripe.Event | Stripe.V2.Core.EventNotification;
  try {
    if (!signature) throw new Error("Missing Stripe signature.");
    const parsedBody = JSON.parse(raw) as { object?: string };
    const stripe = getStripeClient();
    const isV2Notification = parsedBody.object === "v2.core.event";
    event = isV2Notification
      ? stripe.parseEventNotification(raw, signature, getStripeConnectAccountWebhookSecret())
      : stripe.webhooks.constructEvent(raw, signature, getStripeConnectWebhookSecret());
  } catch (error) {
    logPaymentEvent("stripe_connect_webhook_signature_failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const payloadHash = crypto.createHash("sha256").update(raw).digest("hex");
  try {
    await prisma.stripeWebhookEvent.create({
      data: { id: event.id.slice(0, 191), eventName: event.type, payloadHash },
    });
  } catch {
    logPaymentEvent("stripe_connect_webhook_duplicate", { eventId: event.id, eventName: event.type });
    return Response.json({ received: true, duplicate: true });
  }

  try {
    if (
      event.type === "account.updated" ||
      event.type === "v1.account.updated" ||
      event.type.startsWith("v2.core.account") ||
      event.type === "account.external_account.created" ||
      event.type === "account.external_account.updated" ||
      event.type === "account.external_account.deleted"
    ) {
      let connectedAccountId: string | null = null;
      if (event.type === "account.updated" && "data" in event) {
        const account = event.data.object as Stripe.Account;
        if (event.account && event.account !== account.id) {
          throw new Error("Connected account event scope did not match its account.");
        }
        connectedAccountId = account.id;
      } else if ("related_object" in event && event.related_object) {
        if (event.type === "v1.account.updated") {
          const account = await event.fetchRelatedObject();
          connectedAccountId = account.id;
        } else if ("id" in event.related_object) {
          connectedAccountId = event.related_object.id;
        }
      } else if (event.type.startsWith("account.external_account.") && "account" in event) {
        connectedAccountId = event.account ?? null;
      }

      if (connectedAccountId) {
        const stored = await prisma.stripeAccount.findUnique({
          where: { stripeAccountId: connectedAccountId },
          select: { publisherId: true },
        });
        if (stored) await syncStripeConnectedAccount(stored.publisherId, connectedAccountId);
      }
      logPaymentEvent("stripe_connect_account_event_processed", {
        eventId: event.id,
        eventName: event.type,
        stripeAccountId: connectedAccountId,
      });
    }

    if ("data" in event && ["payout.created", "payout.updated", "payout.paid", "payout.failed", "payout.canceled"].includes(event.type)) {
      const payout = event.data.object as Stripe.Payout;
      logPaymentEvent("stripe_bank_payout_webhook_received", {
        eventId: event.id,
        eventName: event.type,
        stripePayoutId: payout.id,
        stripeAccountId: event.account,
        payoutRequestId: payout.metadata?.payoutRequestId,
        amount: payout.amount,
        currency: payout.currency,
        stripeStatus: payout.status,
      });
      const payoutRequestId = payoutRequestIdFrom(payout);
      if (!payoutRequestId || !event.account) {
        throw new Error("Connected payout event is missing its request or account reference.");
      }

      const payoutRequest = await prisma.payoutRequest.findFirst({
        where: { id: payoutRequestId },
        include: {
          publisher: { select: { stripeAccount: { select: { stripeAccountId: true } } } },
        },
      });
      const accountId = payoutRequest?.publisher.stripeAccount?.stripeAccountId;
      if (!payoutRequest || !accountId || accountId !== event.account) {
        throw new Error("Connected payout event does not match the stored publisher account.");
      }

      const attemptNumber = Number(payout.metadata?.payoutAttempt);
      const expectedAmount = toMinorUnitsExact(payoutRequest.amount, payoutRequest.currency);
      if (
        payout.currency.toUpperCase() !== payoutRequest.currency ||
        payout.amount !== expectedAmount ||
        !Number.isSafeInteger(attemptNumber) ||
        attemptNumber < 1
      ) {
        throw new Error("Connected payout event did not match the stored request amount, currency, and attempt metadata.");
      }
      if (attemptNumber < payoutRequest.payoutAttemptCount) {
        logPaymentEvent("stripe_bank_payout_stale_attempt", {
          eventId: event.id,
          payoutRequestId,
          stripePayoutId: payout.id,
          eventAttempt: attemptNumber,
          currentAttempt: payoutRequest.payoutAttemptCount,
        });
        return Response.json({ received: true, stale: true });
      }
      if (attemptNumber > payoutRequest.payoutAttemptCount) {
        throw new Error("Connected payout event attempt is newer than the stored withdrawal attempt.");
      }
      if (payoutRequest.stripePayoutId && payoutRequest.stripePayoutId !== payout.id) {
        return Response.json({ received: true, stale: true });
      }

      if (event.type === "payout.created" || event.type === "payout.updated") {
        if (payout.status === "paid") {
          event = { ...event, type: "payout.paid" } as Stripe.Event;
        } else if (payout.status === "failed" || payout.status === "canceled") {
          event = { ...event, type: payout.status === "failed" ? "payout.failed" : "payout.canceled" } as Stripe.Event;
        } else {
          await prisma.$transaction(async (transaction) => {
            await transaction.payoutRequest.updateMany({
              where: {
                id: payoutRequest.id,
                payoutAttemptCount: attemptNumber,
                status: { in: ["PENDING", "PROCESSING", "FAILED"] },
                OR: [{ stripePayoutId: null }, { stripePayoutId: payout.id }],
              },
              data: {
                stripePayoutId: payout.id,
                status: "PROCESSING",
                failureReason: null,
              },
            });
            await transaction.walletTransaction.updateMany({
              where: { payoutRequestId: payoutRequest.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
              data: { status: "PROCESSING" },
            });
          });
        }
      }

      if (event.type === "payout.paid" || payout.status === "paid") {
        await prisma.$transaction(async (transaction) => {
          const current = await transaction.payoutRequest.findUnique({
            where: { id: payoutRequest.id },
            select: { id: true, walletId: true, publisherId: true, amount: true, currency: true, status: true },
          });
          if (!current || current.status === "COMPLETED") return;

          const updated = await transaction.payoutRequest.updateMany({
            where: {
              id: current.id,
              payoutAttemptCount: attemptNumber,
              status: { in: ["PENDING", "PROCESSING", "FAILED"] },
              OR: [{ stripePayoutId: null }, { stripePayoutId: payout.id }],
            },
            data: {
              stripePayoutId: payout.id,
              status: "COMPLETED",
              failureReason: null,
              processedAt: new Date(),
            },
          });
          if (updated.count !== 1) return;

          const walletUpdated = await transaction.publisherWallet.updateMany({
            where: { id: current.walletId, onHoldBalance: { gte: current.amount } },
            data: {
              onHoldBalance: { decrement: current.amount },
              totalWithdrawn: { increment: current.amount },
            },
          });
          if (walletUpdated.count !== 1) {
            throw new Error("Reserved wallet balance could not be reconciled for the paid bank payout.");
          }
          await transaction.walletTransaction.updateMany({
            where: { payoutRequestId: current.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
            data: { status: "COMPLETED" },
          });
          await transaction.walletTransaction.create({
            data: {
              walletId: current.walletId,
              publisherId: current.publisherId,
              payoutRequestId: current.id,
              type: "PAYOUT_COMPLETED",
              status: "COMPLETED",
              amount: current.amount,
              currency: current.currency,
              description: `Stripe bank payout ${payout.id} completed`,
              referenceId: `payout-completed:${payout.id}`,
            },
          });
        });
        logPaymentEvent("stripe_bank_payout_paid", {
          eventId: event.id,
          payoutRequestId: payoutRequest.id,
          stripePayoutId: payout.id,
        });
      }

      if (event.type === "payout.failed" || event.type === "payout.canceled" || payout.status === "failed" || payout.status === "canceled") {
        await prisma.$transaction(async (transaction) => {
          const current = await transaction.payoutRequest.findUnique({
            where: { id: payoutRequest.id },
            select: { id: true, walletId: true, publisherId: true, amount: true, currency: true, status: true },
          });
          if (!current || current.status === "FAILED") return;

          const failureReason = [payout.failure_code, payout.failure_message].filter(Boolean).join(": ")
            || (event.type === "payout.canceled" ? "Stripe canceled the bank payout." : "Stripe could not complete the bank payout.");
          const updated = await transaction.payoutRequest.updateMany({
            where: {
              id: current.id,
              payoutAttemptCount: attemptNumber,
              status: { in: ["PENDING", "PROCESSING", "COMPLETED"] },
              OR: [{ stripePayoutId: null }, { stripePayoutId: payout.id }],
            },
            data: {
              stripePayoutId: payout.id,
              status: "FAILED",
              failureReason,
              processedAt: new Date(),
            },
          });
          if (updated.count !== 1) return;

          if (current.status === "COMPLETED") {
            const walletUpdated = await transaction.publisherWallet.updateMany({
              where: { id: current.walletId, totalWithdrawn: { gte: current.amount } },
              data: {
                totalWithdrawn: { decrement: current.amount },
                onHoldBalance: { increment: current.amount },
              },
            });
            if (walletUpdated.count !== 1) {
              throw new Error("Completed wallet balance could not be reconciled for the failed payout.");
            }
          }
          await transaction.walletTransaction.updateMany({
            where: { payoutRequestId: current.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING", "COMPLETED"] } },
            data: { status: "FAILED" },
          });
          await transaction.walletTransaction.create({
            data: {
              walletId: current.walletId,
              publisherId: current.publisherId,
              payoutRequestId: current.id,
              type: "PAYOUT_FAILED",
              status: "FAILED",
              amount: current.amount,
              currency: current.currency,
              description: `Stripe bank payout ${payout.id} failed: ${failureReason.slice(0, 320)}`,
              referenceId: `payout-failed:${payout.id}`,
            },
          });
        });
        logPaymentEvent("stripe_bank_payout_failed", {
          eventId: event.id,
          payoutRequestId: payoutRequest.id,
          stripePayoutId: payout.id,
          stripeStatus: payout.status,
        });
      }
    }

    logPaymentEvent("stripe_connect_webhook_processed", { eventId: event.id, eventName: event.type });
    return Response.json({ received: true });
  } catch (error) {
    logPaymentEvent("stripe_connect_webhook_processing_failed", {
      eventId: event.id,
      eventName: event.type,
      error: error instanceof Error ? error.message : "unknown",
    });
    try {
      await prisma.stripeWebhookEvent.deleteMany({ where: { id: event.id.slice(0, 191) } });
    } catch {
      logPaymentEvent("stripe_connect_webhook_event_cleanup_failed", { eventId: event.id });
    }
    return Response.json({ received: false, recoveryRequired: true }, { status: 500 });
  }
}