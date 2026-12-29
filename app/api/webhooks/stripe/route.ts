import "server-only";

import crypto from "node:crypto";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe";
import { logPaymentEvent } from "@/lib/razorpay";
import { recordCapturedPublisherEarning, recordPublisherRefundDeduction } from "@/lib/publisher-wallet";
import { toMinorUnitsExact } from "@/lib/stripe-connect";
import { deliverNotificationOnce } from "@/lib/notifications";

function paymentIntentId(paymentIntent: string | Stripe.PaymentIntent | null): string | null {
  if (!paymentIntent) return null;
  return typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
}

async function notifyAdvertiserPayment(attempt: { id: string; orderId: string; order: {
  advertiserId: string;
  serviceNameSnapshot: string;
  websiteNameSnapshot: string;
} }) {
  const appUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const receiptUrl = `${appUrl.replace(/\/$/, "")}/api/payments/receipt?orderId=${encodeURIComponent(attempt.orderId)}`;
  await deliverNotificationOnce(`payment:${attempt.id}`, {
    userId: attempt.order.advertiserId,
    type: "payment",
    title: "Payment received",
    body: `Your payment for ${attempt.order.serviceNameSnapshot} on ${attempt.order.websiteNameSnapshot} was received. Receipt: ${receiptUrl}`,
    href: `/advertiser/orders/${attempt.orderId}`,
  });
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("stripe-signature");

  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("Missing Stripe signature.");
    event = getStripeClient().webhooks.constructEvent(raw, signature, getStripeWebhookSecret());
  } catch (error) {
    logPaymentEvent("stripe_webhook_signature_failed", {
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
    logPaymentEvent("stripe_webhook_duplicate", { eventId: event.id, eventName: event.type });
    return Response.json({ received: true, duplicate: true });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      const paymentAttemptId = session.metadata?.paymentAttemptId;

      const attempt = paymentAttemptId
        ? await prisma.paymentAttempt.findUnique({ where: { id: paymentAttemptId }, include: { order: true } })
        : await prisma.paymentAttempt.findUnique({ where: { stripeCheckoutSessionId: session.id }, include: { order: true } });

      if (attempt && attempt.provider === "STRIPE" && attempt.orderId === (orderId || attempt.orderId)) {
        const intentId = paymentIntentId(session.payment_intent);
        if (session.payment_status !== "paid" || session.amount_total !== attempt.amount || session.currency?.toUpperCase() !== attempt.currency) {
          throw new Error("Stripe checkout details did not match the payment attempt.");
        }

        await prisma.$transaction(async (transaction) => {
          await transaction.order.update({
            where: { id: attempt.orderId },
            data: {
              paymentStatus: "PAID",
              paymentAmount: attempt.amount,
              paymentCurrency: attempt.currency,
              paymentCapturedAt: new Date(),
              paymentUpdatedAt: new Date(),
              paymentFailureCode: null,
              paymentFailureMessage: null,
            },
          });
          await transaction.paymentAttempt.update({
            where: { id: attempt.id },
            data: {
              stripeCheckoutSessionId: session.id,
              stripePaymentIntentId: intentId,
              status: "PAID",
              lastVerifiedAt: new Date(),
              failureCode: null,
              failureMessage: null,
            },
          });
          if (attempt.order.publisherServiceId) {
            await transaction.advertiserCartItem.deleteMany({
              where: {
                advertiserId: attempt.order.advertiserId,
                publisherServiceId: attempt.order.publisherServiceId,
              },
            });
          }
          await recordCapturedPublisherEarning(transaction, attempt.orderId, attempt.id);
        });
        await notifyAdvertiserPayment(attempt);
      }
    }

    if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const attempt = await prisma.paymentAttempt.findUnique({
        where: { stripePaymentIntentId: intent.id },
        include: { order: true },
      });

      if (attempt && attempt.provider === "STRIPE" && attempt.order.paymentStatus !== "PAID") {
        if (intent.amount !== attempt.amount || intent.currency.toUpperCase() !== attempt.currency) {
          throw new Error("Stripe payment intent details did not match the payment attempt.");
        }
        await prisma.$transaction(async (transaction) => {
          await transaction.order.update({
            where: { id: attempt.orderId },
            data: {
              paymentStatus: "PAID",
              paymentAmount: attempt.amount,
              paymentCurrency: attempt.currency,
              paymentCapturedAt: new Date(),
              paymentUpdatedAt: new Date(),
              paymentFailureCode: null,
              paymentFailureMessage: null,
            },
          });
          await transaction.paymentAttempt.update({
            where: { id: attempt.id },
            data: { status: "PAID", lastVerifiedAt: new Date(), failureCode: null, failureMessage: null },
          });
          if (attempt.order.publisherServiceId) {
            await transaction.advertiserCartItem.deleteMany({
              where: {
                advertiserId: attempt.order.advertiserId,
                publisherServiceId: attempt.order.publisherServiceId,
              },
            });
          }
          await recordCapturedPublisherEarning(transaction, attempt.orderId, attempt.id);
        });
        await notifyAdvertiserPayment(attempt);
      }
    }

    if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const attempt = await prisma.paymentAttempt.findUnique({
        where: { stripePaymentIntentId: intent.id },
        include: { order: true },
      });

      if (attempt && attempt.provider === "STRIPE") {
        const failure = intent.last_payment_error;
        const failureCode = failure?.code || "PAYMENT_FAILED";
        const failureMessage = failure?.message || "Payment failed";
        await prisma.$transaction([
          prisma.order.update({
            where: { id: attempt.orderId },
            data: {
              paymentStatus: "FAILED",
              paymentUpdatedAt: new Date(),
              paymentFailureCode: failureCode,
              paymentFailureMessage: failureMessage,
            },
          }),
          prisma.paymentAttempt.update({
            where: { id: attempt.id },
            data: { status: "FAILED", failureCode, failureMessage, lastVerifiedAt: new Date() },
          }),
        ]);
      }
    }

    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const intentId = paymentIntentId(charge.payment_intent);
      if (!intentId) throw new Error("Refund charge has no payment intent.");

      const attempt = await prisma.paymentAttempt.findUnique({
        where: { stripePaymentIntentId: intentId },
        include: { order: true },
      });
      if (attempt && attempt.provider === "STRIPE") {
        const refunds = charge.refunds?.data.filter((refund) => refund.status === "succeeded") ?? [];
        await prisma.$transaction(async (transaction) => {
          await transaction.order.update({
            where: { id: attempt.orderId },
            data: {
              paymentStatus: "REFUNDED",
              stripeRefundId: refunds[0]?.id || event.id,
              paymentRefundedAt: new Date(),
              paymentUpdatedAt: new Date(),
            },
          });
          await transaction.paymentAttempt.update({
            where: { id: attempt.id },
            data: { status: "REFUNDED", lastVerifiedAt: new Date() },
          });
          for (const refund of refunds) {
            await recordPublisherRefundDeduction(transaction, {
              orderId: attempt.orderId,
              paymentAttemptId: attempt.id,
              provider: "STRIPE",
              refundId: refund.id,
              amountMinor: refund.amount,
            });
          }
        });
      }
    }

    if (event.type === "charge.dispute.created") {
      const dispute = event.data.object as Stripe.Dispute;
      const intentId = paymentIntentId(dispute.payment_intent);
      const attempt = intentId
        ? await prisma.paymentAttempt.findUnique({
            where: { stripePaymentIntentId: intentId },
            select: { orderId: true, id: true },
          })
        : null;
      logPaymentEvent("stripe_charge_dispute_created", {
        eventId: event.id,
        disputeId: dispute.id,
        paymentIntentId: intentId,
        paymentAttemptId: attempt?.id,
        orderId: attempt?.orderId,
        amount: dispute.amount,
        currency: dispute.currency,
        reason: dispute.reason,
        disputeStatus: dispute.status,
      });
    }

    if (event.type === "transfer.created") {
      const transfer = event.data.object as Stripe.Transfer;
      const payoutRequestId = transfer.metadata?.payoutRequestId;
      const destinationId = typeof transfer.destination === "string"
        ? transfer.destination
        : transfer.destination?.id;

      logPaymentEvent("stripe_transfer_webhook_received", {
        eventId: event.id,
        stripeTransferId: transfer.id,
        payoutRequestId,
        destinationId,
        amount: transfer.amount,
        currency: transfer.currency,
      });

      if (payoutRequestId) {
        if (!destinationId) throw new Error("Stripe transfer event is missing its destination account.");
        const payoutRequest = await prisma.payoutRequest.findUnique({
          where: { id: payoutRequestId },
          include: { publisher: { select: { stripeAccount: { select: { stripeAccountId: true } } } } },
        });
        if (
          !payoutRequest ||
          payoutRequest.publisher.stripeAccount?.stripeAccountId !== destinationId ||
          payoutRequest.publisherId !== transfer.metadata?.publisherId ||
          payoutRequest.currency !== transfer.currency.toUpperCase() ||
          toMinorUnitsExact(payoutRequest.amount, payoutRequest.currency) !== transfer.amount
        ) {
          throw new Error("Stripe transfer event did not match the stored withdrawal and connected account.");
        }

        await prisma.$transaction(async (transaction) => {
          const updated = await transaction.payoutRequest.updateMany({
            where: {
              id: payoutRequest.id,
              status: { in: ["PENDING", "PROCESSING"] },
              OR: [{ stripeTransferId: null }, { stripeTransferId: transfer.id }],
            },
            data: { stripeTransferId: transfer.id, status: "PROCESSING", failureReason: null },
          });
          if (updated.count !== 1) {
            const current = await transaction.payoutRequest.findUnique({
              where: { id: payoutRequest.id },
              select: { stripeTransferId: true },
            });
            if (current?.stripeTransferId !== transfer.id) {
              throw new Error("Stripe transfer event conflicts with the stored withdrawal state.");
            }
          }
          await transaction.walletTransaction.updateMany({
            where: {
              payoutRequestId: payoutRequest.id,
              type: "PAYOUT_REQUEST",
              status: { in: ["PENDING", "PROCESSING"] },
            },
            data: { status: "PROCESSING" },
          });
        });
        logPaymentEvent("stripe_transfer_webhook_processed", {
          eventId: event.id,
          payoutRequestId,
          stripeTransferId: transfer.id,
        });
      }
    }

    if (event.type === "transfer.reversed") {
      const transfer = event.data.object as Stripe.Transfer;
      const payoutRequestId = transfer.metadata?.payoutRequestId;
      logPaymentEvent("stripe_transfer_reversal_webhook_received", {
        eventId: event.id,
        stripeTransferId: transfer.id,
        payoutRequestId,
        amountReversed: transfer.amount_reversed,
      });
      if (payoutRequestId) {
        await prisma.$transaction(async (transaction) => {
          const payoutRequest = await transaction.payoutRequest.findFirst({
            where: {
              id: payoutRequestId,
              stripeTransferId: transfer.id,
              stripePayoutId: null,
              status: { in: ["PENDING", "PROCESSING", "FAILED"] },
            },
            select: { id: true, walletId: true, publisherId: true, amount: true, currency: true },
          });
          if (!payoutRequest) return;

          if (transfer.amount_reversed <= 0) return;
          const fullyReversed = transfer.reversed || transfer.amount_reversed >= transfer.amount;
          if (!fullyReversed) {
            await transaction.payoutRequest.updateMany({
              where: { id: payoutRequest.id, stripeTransferId: transfer.id, stripePayoutId: null },
              data: {
                status: "ON_HOLD",
                failureReason: "Stripe partially reversed this transfer. The reserved balance requires review.",
              },
            });
            await transaction.walletTransaction.updateMany({
              where: { payoutRequestId: payoutRequest.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
              data: { status: "ON_HOLD" },
            });
            return;
          }

          const changed = await transaction.payoutRequest.updateMany({
            where: {
              id: payoutRequest.id,
              stripeTransferId: transfer.id,
              stripePayoutId: null,
              status: { in: ["PENDING", "PROCESSING", "FAILED"] },
            },
            data: {
              status: "FAILED",
              stripeTransferId: null,
              failureReason: "Stripe reversed the platform transfer. The reserved wallet balance has been released.",
              processedAt: new Date(),
            },
          });
          if (changed.count !== 1) return;

          const walletUpdated = await transaction.publisherWallet.updateMany({
            where: { id: payoutRequest.walletId, onHoldBalance: { gte: payoutRequest.amount } },
            data: {
              availableBalance: { increment: payoutRequest.amount },
              onHoldBalance: { decrement: payoutRequest.amount },
            },
          });
          if (walletUpdated.count !== 1) {
            throw new Error("Reserved wallet balance could not be released after transfer reversal.");
          }
          await transaction.walletTransaction.updateMany({
            where: { payoutRequestId: payoutRequest.id, type: "PAYOUT_REQUEST", status: { in: ["PENDING", "PROCESSING", "FAILED"] } },
            data: { status: "FAILED" },
          });
          await transaction.walletTransaction.create({
            data: {
              walletId: payoutRequest.walletId,
              publisherId: payoutRequest.publisherId,
              payoutRequestId: payoutRequest.id,
              type: "PAYOUT_FAILED",
              status: "FAILED",
              amount: payoutRequest.amount,
              currency: payoutRequest.currency,
              description: `Stripe reversed transfer ${transfer.id}`,
              referenceId: `payout-transfer-reversed:${transfer.id}`,
            },
          });
        });
        logPaymentEvent("stripe_transfer_reversal_processed", {
          eventId: event.id,
          payoutRequestId,
          stripeTransferId: transfer.id,
          amountReversed: transfer.amount_reversed,
        });
      }
    }

    logPaymentEvent("stripe_webhook_processed", { eventId: event.id, eventName: event.type });
    return Response.json({ received: true });
  } catch (error) {
    logPaymentEvent("stripe_webhook_processing_failed", {
      eventId: event.id,
      eventName: event.type,
      error: error instanceof Error ? error.message : "unknown",
    });
    try {
      await prisma.stripeWebhookEvent.deleteMany({ where: { id: event.id.slice(0, 191) } });
    } catch {
      logPaymentEvent("stripe_webhook_event_cleanup_failed", { eventId: event.id });
    }
    return Response.json({ received: false, recoveryRequired: true }, { status: 500 });
  }
}
