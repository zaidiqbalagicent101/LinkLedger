"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type SendOrderMessageResult = {
  success: boolean;
  message?: string;
};

const messageSchema = z.object({
  orderId: z.string().cuid(),
  body: z.string().trim().min(1, "Write a message first.").max(5000, "Messages must be 5,000 characters or fewer."),
});

export async function sendOrderMessage(
  orderId: string,
  body: string,
): Promise<SendOrderMessageResult> {
  const user = await requireAuth();
  if (user.role !== "ADVERTISER" && user.role !== "PUBLISHER") {
    return { success: false, message: "Messaging is available to order participants only." };
  }

  const result = messageSchema.safeParse({ orderId, body });
  if (!result.success) {
    return { success: false, message: result.error.issues[0]?.message ?? "Enter a valid message." };
  }

  const order = user.role === "ADVERTISER"
    ? await prisma.order.findFirst({
        where: { id: result.data.orderId, advertiserId: user.id },
        select: { id: true },
      })
    : await prisma.order.findFirst({
        where: {
          id: result.data.orderId,
          website: { is: { publisherProfile: { is: { userId: user.id } } } },
        },
        select: { id: true },
      });

  if (!order) {
    return { success: false, message: "This conversation is not available." };
  }

  await prisma.orderMessage.create({
    data: {
      orderId: order.id,
      senderId: user.id,
      body: result.data.body,
    },
    select: { id: true },
  });

  revalidatePath("/advertiser/messages");
  revalidatePath("/publisher/messages");
  revalidatePath(`/advertiser/orders/${order.id}`);
  revalidatePath(`/publisher/orders/${order.id}`);
  return { success: true };
}
