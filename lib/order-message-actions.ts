"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deliverNotification } from "@/lib/notifications";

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
        select: {
          id: true,
          advertiserId: true,
          website: { select: { publisherProfile: { select: { userId: true } } } },
        },
      })
    : await prisma.order.findFirst({
        where: {
          id: result.data.orderId,
          website: { is: { publisherProfile: { is: { userId: user.id } } } },
        },
        select: {
          id: true,
          advertiserId: true,
          website: { select: { publisherProfile: { select: { userId: true } } } },
        },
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

  if (user.role === "ADVERTISER") {
    const publisherUserId = order.website?.publisherProfile?.userId;
    if (publisherUserId) {
      await deliverNotification({
        userId: publisherUserId,
        type: "message",
        title: "New order message",
        body: result.data.body.length > 160 ? `${result.data.body.slice(0, 157)}...` : result.data.body,
        href: `/publisher/orders/${order.id}`,
        channels: { email: false },
      });
    }
  } else {
    await deliverNotification({
      userId: order.advertiserId,
      type: "message",
      title: "New order message",
      body: result.data.body.length > 160 ? `${result.data.body.slice(0, 157)}...` : result.data.body,
      href: `/advertiser/orders/${order.id}`,
      channels: { email: false },
    });
  }

  revalidatePath("/advertiser/messages");
  revalidatePath("/publisher/messages");
  revalidatePath(`/advertiser/orders/${order.id}`);
  revalidatePath(`/publisher/orders/${order.id}`);
  return { success: true };
}
