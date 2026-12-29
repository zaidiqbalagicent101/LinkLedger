"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type AdvertiserProfileSettingsState = {
  message?: string;
  errors?: Partial<Record<"fullName" | "country", string>>;
};

export type AdvertiserPasswordSettingsState = {
  message?: string;
  errors?: Partial<Record<"currentPassword" | "newPassword" | "confirmPassword", string>>;
};

export type AdvertiserSettingsActionState = { message?: string };

export type AdvertiserNotificationPreferences = {
  liveLink: { email: boolean; app: boolean };
  offerReply: { email: boolean; app: boolean };
  dueOrder: { email: boolean; app: boolean };
  message: { email: boolean; app: boolean };
  payment: { email: boolean; app: boolean };
  newWebsite: { email: boolean; app: boolean };
};

export async function updateAdvertiserProfileAction(
  _previousState: AdvertiserProfileSettingsState | undefined,
  formData: FormData,
): Promise<AdvertiserProfileSettingsState> {
  const user = await requireRole("ADVERTISER");
  const result = z.object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(191),
    country: z.string().trim().min(2, "Enter your country.").max(100),
  }).safeParse({
    fullName: formData.get("fullName"),
    country: formData.get("country"),
  });

  if (!result.success) {
    const errors: AdvertiserProfileSettingsState["errors"] = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && field in errors === false) {
        errors[field as keyof typeof errors] = issue.message;
      }
    }
    return { errors };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: result.data,
    select: { id: true },
  });
  revalidatePath("/advertiser/settings");
  return { message: "Profile updated." };
}

export async function changeAdvertiserPasswordAction(
  _previousState: AdvertiserPasswordSettingsState | undefined,
  formData: FormData,
): Promise<AdvertiserPasswordSettingsState> {
  const user = await requireRole("ADVERTISER");
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  const result = z.object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string()
      .min(8, "Use at least 8 characters.")
      .regex(/[A-Za-z]/, "Include a letter.")
      .regex(/[0-9]/, "Include a number.")
      .max(72, "Use no more than 72 characters."),
    confirmPassword: z.string(),
  }).refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  }).safeParse({ currentPassword, newPassword, confirmPassword });

  if (!result.success) {
    const errors: AdvertiserPasswordSettingsState["errors"] = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && field in errors === false) {
        errors[field as keyof typeof errors] = issue.message;
      }
    }
    return { errors };
  }

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { password: true },
  });
  if (!account || !(await bcrypt.compare(currentPassword, account.password))) {
    return { errors: { currentPassword: "Current password is incorrect." } };
  }
  if (await bcrypt.compare(newPassword, account.password)) {
    return { errors: { newPassword: "Choose a password different from your current password." } };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(newPassword, 12) },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);
  const session = await getSession();
  session.destroy();
  redirect("/login?notice=Your%20password%20has%20been%20changed.%20Please%20sign%20in%20again.");
}

export async function logoutOtherAdvertiserSessionsAction(formData: FormData): Promise<void> {
  void formData;
  const user = await requireRole("ADVERTISER");
  const session = await getSession();
  await prisma.session.deleteMany({
    where: {
      userId: user.id,
      ...(session.sessionId ? { id: { not: session.sessionId } } : {}),
    },
  });
  revalidatePath("/advertiser/settings");
}

export async function closeAdvertiserAccountAction(
  previousState: AdvertiserSettingsActionState | undefined,
  formData: FormData,
): Promise<AdvertiserSettingsActionState> {
  void previousState;
  void formData;
  const user = await requireRole("ADVERTISER");
  const [activeOrders, activeRequests] = await Promise.all([
    prisma.order.count({
      where: { advertiserId: user.id, status: { notIn: ["COMPLETED", "CANCELLED"] } },
    }),
    prisma.collaborationRequest.count({
      where: { advertiserId: user.id, status: { in: ["PENDING", "ACCEPTED", "NEGOTIATION"] } },
    }),
  ]);

  if (activeOrders > 0 || activeRequests > 0) {
    return { message: "Resolve your active orders and requests before closing your account." };
  }

  const session = await getSession();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { status: "INACTIVE" },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);
  session.destroy();
  redirect("/login?notice=Your%20advertiser%20account%20has%20been%20closed.");
}

export async function saveAdvertiserNotificationPreferencesAction(preferences: AdvertiserNotificationPreferences): Promise<{ message: string }> {
  const user = await requireRole("ADVERTISER");
  const pair = z.object({ email: z.boolean(), app: z.boolean() });
  const parsed = z.object({ liveLink: pair, offerReply: pair, dueOrder: pair, message: pair, payment: pair, newWebsite: pair }).safeParse(preferences);
  if (!parsed.success) return { message: "Invalid notification preferences." };

  await prisma.notificationPreferences.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      liveLinkEmail: parsed.data.liveLink.email, liveLinkApp: parsed.data.liveLink.app,
      offerReplyEmail: parsed.data.offerReply.email, offerReplyApp: parsed.data.offerReply.app,
      dueOrderEmail: parsed.data.dueOrder.email, dueOrderApp: parsed.data.dueOrder.app,
      messageEmail: parsed.data.message.email, messageApp: parsed.data.message.app,
      paymentEmail: parsed.data.payment.email, paymentApp: parsed.data.payment.app,
      newWebsiteEmail: parsed.data.newWebsite.email, newWebsiteApp: parsed.data.newWebsite.app,
    },
    update: {
      liveLinkEmail: parsed.data.liveLink.email, liveLinkApp: parsed.data.liveLink.app,
      offerReplyEmail: parsed.data.offerReply.email, offerReplyApp: parsed.data.offerReply.app,
      dueOrderEmail: parsed.data.dueOrder.email, dueOrderApp: parsed.data.dueOrder.app,
      messageEmail: parsed.data.message.email, messageApp: parsed.data.message.app,
      paymentEmail: parsed.data.payment.email, paymentApp: parsed.data.payment.app,
      newWebsiteEmail: parsed.data.newWebsite.email, newWebsiteApp: parsed.data.newWebsite.app,
    },
  });
  revalidatePath("/advertiser/settings");
  return { message: "Notification preferences saved." };
}
