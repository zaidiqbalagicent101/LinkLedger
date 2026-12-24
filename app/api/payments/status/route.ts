import "server-only";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";
import { logPaymentEvent } from "@/lib/razorpay";
import { recordCapturedPublisherEarning } from "@/lib/publisher-wallet";

const orderIdSchema = z.string().cuid();

export async function GET(request: Request) {
  const user = await requireRole("ADVERTISER");
  if (!consumeRateLimit(`payment-status:${user.id}`, 30, 60_000)) {
    return Response.json({ message: "Too many status requests. Please wait and try again." }, { status: 429 });
  }

  const orderId = new URL(request.url).searchParams.get("orderId");
  const parsedOrderId = orderIdSchema.safeParse(orderId);
  if (!parsedOrderId.success) {
    return Response.json({ message: "Invalid order." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { id: parsedOrderId.data, advertiserId: user.id },
    select: { paymentStatus: true },
  });
  if (!order) return Response.json({ message: "Order not found." }, { status: 404 });

  return Response.json(
    { paymentStatus: order.paymentStatus },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const user = await requireRole("ADVERTISER");
  if (!consumeRateLimit(`payment-confirm:${user.id}`, 10, 60_000)) {
    return Response.json({ message: "Too many confirmation requests. Please wait and try again." }, { status: 429 });
  }

  const body = await request.json().catch(() => null) as { orderId?: string } | null;
  const parsedOrderId = orderIdSchema.safeParse(body?.orderId);
  if (!parsedOrderId.success) {
    return Response.json({ message: "Invalid order." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { id: parsedOrderId.data, advertiserId: user.id },
    select: {
      id: true,
      paymentStatus: true,
      publisherServiceId: true,
      paymentAttempts: {
        where: { provider: "STRIPE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, amount: true, currency: true, stripeCheckoutSessionId: true },
      },
    },
  });
  if (!order) return Response.json({ message: "Order not found." }, { status: 404 });
  if (order.paymentStatus === "PAID") {
    return Response.json({ paymentStatus: order.paymentStatus }, { headers: { "Cache-Control": "no-store" } });
  }
  if (order.paymentStatus !== "PENDING" && order.paymentStatus !== "AUTHORIZED") {
    return Response.json({ paymentStatus: order.paymentStatus }, { headers: { "Cache-Control": "no-store" } });
  }

  const attempt = order.paymentAttempts[0];
  if (!attempt?.stripeCheckoutSessionId) {
    return Response.json({ paymentStatus: order.paymentStatus }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const session = await getStripeClient().checkout.sessions.retrieve(attempt.stripeCheckoutSessionId);
    if (
      session.metadata?.orderId !== order.id ||
      session.metadata?.paymentAttemptId !== attempt.id ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      session.amount_total !== attempt.amount ||
      session.currency?.toUpperCase() !== attempt.currency
    ) {
      return Response.json({ paymentStatus: order.paymentStatus }, { headers: { "Cache-Control": "no-store" } });
    }

    const paymentIntentId = typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;
    const verifiedAt = new Date();
    await prisma.$transaction(async (transaction) => {
      await transaction.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          paymentAmount: attempt.amount,
          paymentCurrency: attempt.currency,
          paymentCapturedAt: verifiedAt,
          paymentUpdatedAt: verifiedAt,
          paymentFailureCode: null,
          paymentFailureMessage: null,
        },
      });
      await transaction.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          stripeCheckoutSessionId: session.id,
          stripePaymentIntentId: paymentIntentId,
          status: "PAID",
          lastVerifiedAt: verifiedAt,
          failureCode: null,
          failureMessage: null,
        },
      });
      if (order.publisherServiceId) {
        await transaction.advertiserCartItem.deleteMany({
          where: {
            advertiserId: user.id,
            publisherServiceId: order.publisherServiceId,
          },
        });
      }
      await recordCapturedPublisherEarning(transaction, order.id, attempt.id);
    });

    return Response.json({ paymentStatus: "PAID" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logPaymentEvent("stripe_return_confirmation_failed", {
      orderId: order.id,
      paymentAttemptId: attempt.id,
      error: error instanceof Error ? error.message : "unknown",
    });
    return Response.json({ message: "Payment is still being confirmed." }, { status: 503 });
  }
}