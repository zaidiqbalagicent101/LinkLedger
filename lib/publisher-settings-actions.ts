"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type PublisherPasswordState = {
  message?: string;
  errors?: Partial<Record<"currentPassword" | "newPassword" | "confirmPassword", string>>;
};

export async function changePublisherPasswordAction(
  _previousState: PublisherPasswordState | undefined,
  formData: FormData,
): Promise<PublisherPasswordState> {
  const user = await requireRole("PUBLISHER");
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  const result = z
    .object({
      currentPassword: z.string().min(1, "Enter your current password."),
      newPassword: z
        .string()
        .min(8, "Use at least 8 characters.")
        .regex(/[A-Za-z]/, "Include a letter.")
        .regex(/[0-9]/, "Include a number.")
        .max(72, "Use no more than 72 characters."),
      confirmPassword: z.string(),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      path: ["confirmPassword"],
      message: "Passwords do not match.",
    })
    .safeParse({ currentPassword, newPassword, confirmPassword });

  if (!result.success) {
    const errors: PublisherPasswordState["errors"] = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !errors[field as keyof typeof errors]) {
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

export async function logoutOtherPublisherSessionsAction(): Promise<void> {
  const user = await requireRole("PUBLISHER");
  const session = await getSession();

  await prisma.session.deleteMany({
    where: {
      userId: user.id,
      ...(session.sessionId ? { id: { not: session.sessionId } } : {}),
    },
  });

  redirect("/publisher/settings?notice=sessions");
}

export async function closePublisherAccountAction(): Promise<void> {
  const user = await requireRole("PUBLISHER");
  const session = await getSession();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { status: "INACTIVE" },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  session.destroy();
  redirect("/login?notice=Your%20publisher%20account%20has%20been%20closed.");
}
