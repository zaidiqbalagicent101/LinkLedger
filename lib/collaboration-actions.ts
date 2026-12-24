"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getCollaborationResponseWindowStart } from "@/lib/collaboration-request-policy";
import { prisma } from "@/lib/prisma";

export type CollaborationActionState = {
  message?: string;
  errors?: Record<string, string>;
};

const requestIdSchema = z.string().cuid("Request not found.");
const supportedCurrencies = new Set(Intl.supportedValuesOf("currency"));
const moneySchema = z.string()
  .trim()
  .regex(/^\d{1,8}(?:\.\d{1,2})?$/, "Enter an amount with up to two decimal places.")
  .refine((value) => Number(value) > 0, "Amount must be greater than zero.");
const optionalText = z.string().trim().max(5000).optional().transform((value) => value || null);
const collaborationRequestSchema = z.object({
  serviceId: z.string().cuid("Service not found."),
  topic: z.string().trim().min(1, "Enter a topic.").max(191),
  targetUrl: z.string().trim().url("Enter a valid target URL.").max(2048).refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Target URL must use HTTP or HTTPS."),
  anchorText: z.string().trim().min(1, "Enter anchor text.").max(191),
  proposedBudget: moneySchema,
  proposedCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).refine((value) => supportedCurrencies.has(value), "Choose a supported currency."),
  proposedDeliveryDays: z.string().trim().regex(/^\d{1,3}$/, "Enter delivery time in days.").transform(Number).refine((value) => value > 0 && value <= 365, "Delivery must be between 1 and 365 days."),
  offerReason: z.string().trim().max(5000).optional().transform((value) => value || ""),
  contentRequirements: z.string().trim().max(5000).optional().transform((value) => value || ""),
  additionalInstructions: z.string().trim().max(5000).optional().transform((value) => value || ""),
});

const publisherResponseSchema = z.object({
  requestId: requestIdSchema,
  decision: z.enum(["ACCEPTED", "REJECTED", "NEGOTIATION", "QUESTION"]),
  publisherResponse: optionalText,
  revisedPrice: z.union([z.literal(""), moneySchema]).optional(),
  revisedCurrency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).refine((value) => supportedCurrencies.has(value)).optional(),
  revisedDeliveryDays: z.string().trim().optional(),
  revisedTerms: optionalText,
}).superRefine((data, context) => {
  if (data.decision === "NEGOTIATION") {
    if (!data.revisedPrice) context.addIssue({ code: "custom", path: ["revisedPrice"], message: "Enter your revised price." });
    if (!data.revisedCurrency) context.addIssue({ code: "custom", path: ["revisedCurrency"], message: "Choose a currency." });
    const deliveryDays = Number(data.revisedDeliveryDays);
    if (!data.revisedDeliveryDays || !/^\d{1,3}$/.test(data.revisedDeliveryDays) || deliveryDays < 1 || deliveryDays > 365) {
      context.addIssue({ code: "custom", path: ["revisedDeliveryDays"], message: "Enter delivery time between 1 and 365 days." });
    }
  }
  if (data.decision === "QUESTION" && !data.publisherResponse) {
    context.addIssue({ code: "custom", path: ["publisherResponse"], message: "Write your question for the advertiser." });
  }
});

const advertiserDecisionSchema = z.object({
  requestId: requestIdSchema,
  decision: z.enum(["ACCEPTED", "REJECTED"]),
});

function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  return schema.safeParse(Object.fromEntries(formData.entries()));
}

function fieldErrors(error: z.ZodError): CollaborationActionState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && errors[key] === undefined) errors[key] = issue.message;
  }
  return { errors };
}

export async function createCollaborationRequestAction(
  _previousState: CollaborationActionState | undefined,
  formData: FormData,
): Promise<CollaborationActionState> {
  const user = await requireRole("ADVERTISER");
  const result = parseForm(collaborationRequestSchema, formData);
  if (!result.success) return fieldErrors(result.error);

  const service = await prisma.publisherService.findFirst({
    where: {
      id: result.data.serviceId,
      isActive: true,
      archivedAt: null,
      website: { approvalStatus: "APPROVED" },
    },
    select: {
      id: true,
      publisherWebsiteId: true,
      serviceName: true,
      serviceType: true,
      price: true,
      currency: true,
      website: { select: { websiteName: true, websiteUrl: true } },
    },
  });

  if (!service) return { message: "This service is no longer available." };

  await prisma.collaborationRequest.create({
    data: {
      advertiserId: user.id,
      publisherWebsiteId: service.publisherWebsiteId,
      publisherServiceId: service.id,
      websiteNameSnapshot: service.website.websiteName,
      websiteUrlSnapshot: service.website.websiteUrl,
      serviceNameSnapshot: service.serviceName,
      serviceTypeSnapshot: service.serviceType,
      originalPrice: service.price,
      originalCurrency: service.currency,
      topic: result.data.topic,
      targetUrl: result.data.targetUrl,
      anchorText: result.data.anchorText,
      proposedBudget: result.data.proposedBudget,
      proposedCurrency: result.data.proposedCurrency,
      contentRequirements: result.data.contentRequirements,
      additionalInstructions: [
        `Requested delivery: ${result.data.proposedDeliveryDays} days`,
        result.data.offerReason ? `Offer rationale: ${result.data.offerReason}` : "",
        result.data.additionalInstructions,
      ].filter(Boolean).join("\n\n"),
    },
  });

  revalidatePath("/advertiser/requests");
  revalidatePath("/publisher/requests");
  redirect("/advertiser/requests");
}

export async function respondToCollaborationRequestAction(
  _previousState: CollaborationActionState | undefined,
  formData: FormData,
): Promise<CollaborationActionState> {
  const user = await requireRole("PUBLISHER");
  const result = parseForm(publisherResponseSchema, formData);
  if (!result.success) return fieldErrors(result.error);

  const responseWindowStart = getCollaborationResponseWindowStart();

  const request = await prisma.collaborationRequest.findFirst({
    where: {
      id: result.data.requestId,
      status: "PENDING",
      createdAt: { gte: responseWindowStart },
      website: { publisherProfile: { userId: user.id } },
    },
    select: { id: true, publisherWebsiteId: true },
  });
  if (!request?.publisherWebsiteId) return { message: "Request not found or no longer pending." };

  const updated = await prisma.collaborationRequest.updateMany({
    where: {
      id: request.id,
      publisherWebsiteId: request.publisherWebsiteId,
      status: "PENDING",
      createdAt: { gte: responseWindowStart },
    },
    data: {
      status: result.data.decision === "QUESTION" ? "PENDING" : result.data.decision,
      publisherResponse: result.data.publisherResponse ?? null,
      revisedPrice: result.data.decision === "NEGOTIATION" ? result.data.revisedPrice || null : null,
      revisedCurrency: result.data.decision === "NEGOTIATION" ? result.data.revisedCurrency : null,
      revisedTerms: result.data.decision === "NEGOTIATION" ? `Delivery: ${result.data.revisedDeliveryDays} days` : null,
      revisedAt: result.data.decision === "NEGOTIATION" ? new Date() : null,
      acceptedAt: result.data.decision === "ACCEPTED" ? new Date() : null,
    },
  });

  if (updated.count !== 1) return { message: "Request not found or no longer pending." };
  revalidatePath("/publisher/requests");
  revalidatePath(`/publisher/requests/${request.id}`);
  revalidatePath("/advertiser/requests");
  redirect(`/publisher/requests/${request.id}`);
}

export async function respondToRevisedProposalAction(
  _previousState: CollaborationActionState | undefined,
  formData: FormData,
): Promise<CollaborationActionState> {
  const user = await requireRole("ADVERTISER");
  const result = parseForm(advertiserDecisionSchema, formData);
  if (!result.success) return fieldErrors(result.error);

  const responseWindowStart = getCollaborationResponseWindowStart();

  const updated = await prisma.collaborationRequest.updateMany({
    where: {
      id: result.data.requestId,
      advertiserId: user.id,
      status: "NEGOTIATION",
      revisedPrice: { not: null },
      revisedAt: { gte: responseWindowStart },
    },
    data: {
      status: result.data.decision,
      acceptedAt: result.data.decision === "ACCEPTED" ? new Date() : null,
    },
  });

  if (updated.count !== 1) return { message: "This proposal is no longer available. Send another offer to continue." };
  revalidatePath("/advertiser/requests");
  redirect("/advertiser/requests");
}

export async function cancelCollaborationRequestAction(formData: FormData): Promise<void> {
  const user = await requireRole("ADVERTISER");
  const requestId = requestIdSchema.safeParse(formData.get("requestId"));
  if (!requestId.success) return;

  const cancelled = await prisma.collaborationRequest.updateMany({
    where: {
      id: requestId.data,
      advertiserId: user.id,
      status: { in: ["PENDING", "NEGOTIATION"] },
    },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });

  if (cancelled.count === 1) revalidatePath("/advertiser/requests");
}