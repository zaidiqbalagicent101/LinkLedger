"use server";

import "server-only";

import { createHash, randomInt } from "crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { dashboardForRole } from "@/lib/auth";
import { sendVerificationCodeEmail } from "@/lib/mail";

export type VerificationState = {
  message?: string;
  error?: string;
  resent?: boolean;
};

export async function verifyEmailAction(
  _previousState: VerificationState | undefined,
  formData: FormData,
): Promise<VerificationState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").replace(/\D/g, "").slice(0, 6);

  if (!email) return { error: "Email is missing. Register again." };
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit verification code." };

  const pending = await prisma.emailVerification.findUnique({ where: { email } });
  if (!pending) return { error: "This verification code has expired. Request a new code." };
  if (pending.expiresAt <= new Date()) return { error: "This verification code has expired. Request a new code." };

  const codeHash = createHash("sha256").update(code).digest("hex");
  if (codeHash !== pending.codeHash) return { error: "The verification code is incorrect." };

  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    await prisma.emailVerification.delete({ where: { email } });
    return { error: "An account with this email already exists." };
  }

  try {
    const user = await prisma.$transaction(async (transaction) => {
      const created = await transaction.user.create({
        data: {
          fullName: pending.fullName,
          email,
          password: pending.passwordHash,
          role: pending.role,
          status: "ACTIVE",
          country: pending.country,
          lastLoginAt: new Date(),
        },
        select: { id: true, role: true },
      });

      await transaction.emailVerification.delete({ where: { email } });
      return created;
    });

    const session = await getSession(true);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const createdSession = await prisma.session.create({
      data: { userId: user.id, expiresAt },
      select: { id: true },
    });
    session.sessionId = createdSession.id;
    await session.save();

    redirect(pending.role === "PUBLISHER" ? "/publisher/onboarding" : dashboardForRole(user.role));
  } catch (error) {
    if (typeof error === "object" && error !== null && "digest" in error) throw error;
    console.error("Email verification failed", error);
    return { error: "We couldn't verify this account. Please try again." };
  }
}

export async function resendVerificationAction(
  _previousState: VerificationState | undefined,
  formData: FormData,
): Promise<VerificationState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const pending = await prisma.emailVerification.findUnique({ where: { email } });
  if (!pending) return { error: "Registration details expired. Please register again." };

  const code = String(randomInt(100000, 999999));
  try {
    await prisma.emailVerification.update({
      where: { email },
      data: {
        codeHash: createHash("sha256").update(code).digest("hex"),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    await sendVerificationCodeEmail(email, code);
    return { resent: true };
  } catch (error) {
    console.error("Verification resend failed", error);
    return { error: "We couldn't resend the code. Please try again." };
  }
}
