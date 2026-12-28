import "server-only";

import { buyPublisherServiceAction, startCustomDealCheckoutAction } from "@/lib/purchase-actions";
import { consumeRateLimit } from "@/lib/rate-limit";
import { requireRole } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await requireRole("ADVERTISER");
  if (!consumeRateLimit(`payment-create:${user.id}`, 10, 60_000)) {
    return Response.json({ message: "Too many payment requests. Please wait and try again." }, { status: 429 });
  }

  const body = await request.json().catch(() => null) as { serviceId?: string; orderId?: string; idempotencyKey?: string; provider?: unknown; brief?: unknown } | null;
  if (!body?.idempotencyKey || Boolean(body.serviceId) === Boolean(body.orderId)) {
    return Response.json({ message: "Invalid purchase request." }, { status: 400 });
  }

  const formData = new FormData();
  formData.set("idempotencyKey", body.idempotencyKey);
  formData.set("provider", String(body.provider ?? "RAZORPAY"));
  if (body.orderId) {
    formData.set("orderId", body.orderId);
    const result = await startCustomDealCheckoutAction(formData, request.headers.get("origin"));
    if (result.checkout) return Response.json(result);
    return Response.json(result, { status: result.pending ? 202 : 409 });
  }
  if (!body.serviceId) return Response.json({ message: "Invalid purchase request." }, { status: 400 });
  formData.set("serviceId", body.serviceId);
  if (body.brief !== undefined) {
    if (typeof body.brief !== "object" || body.brief === null || Array.isArray(body.brief)) {
      return Response.json({ message: "Invalid brief." }, { status: 400 });
    }
    for (const key of ["topic", "targetUrl", "anchorText", "contentRequirements", "additionalInstructions"]) {
      const value = (body.brief as Record<string, unknown>)[key];
      if (typeof value !== "string") return Response.json({ message: "Invalid brief." }, { status: 400 });
      formData.set(key, value);
    }
  }
  const result = await buyPublisherServiceAction(undefined, formData, request.headers.get("origin"));
  if (result.checkout) return Response.json(result);
  return Response.json(result, { status: 409 });
}
