"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function markAdvertiserNotificationsReadAction() {
  const user = await requireRole("ADVERTISER");
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/advertiser/notifications");
}