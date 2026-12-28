import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await requireRole("ADVERTISER");
  const orderId = z.string().cuid().safeParse(
    new URL(request.url).searchParams.get("orderId"),
  );
  if (!orderId.success) {
    return Response.json({ message: "Invalid order." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: {
      id: orderId.data,
      advertiserId: user.id,
      paymentStatus: { in: ["PAID", "REFUNDED"] },
    },
    select: {
      id: true,
      serviceNameSnapshot: true,
      websiteNameSnapshot: true,
      agreedCurrency: true,
      paymentCurrency: true,
      paymentAmount: true,
      paymentCapturedAt: true,
      paymentRefundedAt: true,
      paymentStatus: true,
      createdAt: true,
    },
  });
  if (!order || order.paymentAmount === null) {
    return Response.json({ message: "Paid receipt not found." }, { status: 404 });
  }

  const currency = order.paymentCurrency ?? order.agreedCurrency;
  const fractionDigits = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits ?? 2;
  const amount = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(order.paymentAmount / 10 ** fractionDigits);
  const paidAt = order.paymentCapturedAt ?? order.createdAt;
  const receipt = [
    order.paymentStatus === "REFUNDED" ? "LinkLedger refund receipt" : "LinkLedger payment receipt",
    "",
    `Order: ${order.id}`,
    `Service: ${order.serviceNameSnapshot}`,
    `Publisher: ${order.websiteNameSnapshot}`,
    `${order.paymentStatus === "REFUNDED" ? "Amount refunded" : "Amount paid"}: ${amount}`,
    `Paid on: ${paidAt.toLocaleString("en", { dateStyle: "long", timeStyle: "short" })}`,
    ...(order.paymentStatus === "REFUNDED" && order.paymentRefundedAt
      ? [`Refunded on: ${order.paymentRefundedAt.toLocaleString("en", { dateStyle: "long", timeStyle: "short" })}`]
      : []),
    `Advertiser: ${user.email}`,
    "",
    "Thank you for using LinkLedger.",
  ].join("\n");

  return new Response(receipt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="linkledger-${order.paymentStatus === "REFUNDED" ? "refund" : "receipt"}-${order.id}.txt"`,
      "Cache-Control": "private, no-store",
    },
  });
}