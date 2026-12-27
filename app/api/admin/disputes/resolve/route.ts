import "server-only";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { POST as refundPayment } from "@/app/api/admin/payments/refund/route";

const schema = z.object({
  orderId: z.string().cuid(),
  decision: z.enum(["GIVE_TIME", "PARTIAL_REFUND", "FULL_REFUND", "RELEASE"]),
  reason: z.string().trim().min(1).max(500),
  deadline: z.string().optional(),
  amountMinor: z.number().int().positive().optional(),
});

export async function POST(request: Request) {
  await requireRole("ADMIN");
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ message: "Complete the dispute decision and reason." }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: body.data.orderId },
    select: { id: true, status: true, paymentAmount: true, paymentStatus: true },
  });
  if (!order) return Response.json({ message: "Dispute not found." }, { status: 404 });

  if (body.data.decision === "GIVE_TIME") {
    const deadline = body.data.deadline ? new Date(`${body.data.deadline}T23:59:59.000Z`) : null;
    await prisma.order.update({
      where: { id: order.id },
      data: {
        cancellationRequestedAt: deadline,
        cancellationReason: body.data.reason,
        cancellationResponse: body.data.reason,
        cancellationRespondedAt: new Date(),
      },
    });
    return Response.json({ success: true, message: "The publisher has been given more time." });
  }

  if (body.data.decision === "RELEASE") {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        cancellationReason: body.data.reason,
        cancellationResponse: body.data.reason,
        cancellationRespondedAt: new Date(),
      },
    });
    return Response.json({ success: true, message: "The payment has been released." });
  }

  if (order.paymentStatus !== "PAID") {
    return Response.json({ message: "The captured payment is not eligible for refund." }, { status: 409 });
  }

  const amountMinor = body.data.decision === "FULL_REFUND"
    ? order.paymentAmount ?? undefined
    : body.data.amountMinor;

  const refundRequest = new Request("http://localhost/api/admin/payments/refund", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ orderId: order.id, amountMinor, reason: body.data.reason }),
  });
  const refundResponse = await refundPayment(refundRequest);
  const refundResult = await refundResponse.json().catch(() => ({ message: "Refund could not be completed." }));
  if (!refundResponse.ok || !refundResult.success) {
    return Response.json({ message: refundResult.message ?? "Refund could not be completed." }, { status: refundResponse.status });
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      cancellationReason: body.data.reason,
      cancellationResponse: body.data.reason,
      cancellationRespondedAt: new Date(),
    },
  });

  return Response.json({ success: true, message: body.data.decision === "FULL_REFUND" ? "The full refund was completed." : "The partial refund was completed." });
}
