"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/mail";

export type PasswordResetState = {
  message?: string;
  errors?: Partial<Record<"email" | "password" | "confirmPassword", string>>;
  sent?: boolean;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordResetAction(
  _previousState: PasswordResetState | undefined,
  formData: FormData,
): Promise<PasswordResetState> {
  const result = z.object({
    email: z.email("Enter a valid email address.").trim().toLowerCase(),
  }).safeParse({ email: formData.get("email") });

  if (!result.success) {
    return { errors: { email: result.error.issues[0]?.message || "Enter a valid email address." } };
  }

  const user = await prisma.user.findUnique({
    where: { email: result.data.email },
    select: { id: true, email: true },
  });

  if (user) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
    });

    const baseUrl = (process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

    try {
      await sendPasswordResetEmail(user.email, resetUrl);
    } catch (error) {
      console.error("Password reset email failed", error);
      return { message: "We could not send the reset email right now. Please try again." };
    }
  }

  return { sent: true };
}

export async function resetPasswordAction(
  _previousState: PasswordResetState | undefined,
  formData: FormData,
): Promise<PasswordResetState> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  const passwordSchema = z.string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Use no more than 72 characters.");

  const passwordResult = passwordSchema.safeParse(password);
  if (!passwordResult.success) {
    return { errors: { password: passwordResult.error.issues[0].message } };
  }

  if (password !== confirmPassword) {
    return { errors: { confirmPassword: "Passwords do not match." } };
  }

  if (!token) {
    return { message: "This reset link is invalid or has expired." };
  }

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= new Date()) {
    return { message: "This reset link is invalid or has expired." };
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { password: hashedPassword },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    prisma.session.deleteMany({ where: { userId: resetToken.userId } }),
  ]);

  redirect("/login?notice=Your%20password%20has%20been%20reset.%20Please%20sign%20in.");
}
