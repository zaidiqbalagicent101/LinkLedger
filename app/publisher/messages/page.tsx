import { Suspense } from "react";
import { connection } from "next/server";
import { OrderMessagesInbox } from "@/components/messages/OrderMessagesInbox";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PublisherMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<MessagesLoading />}>
      <PublisherMessagesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherMessagesContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[] }>;
}) {
  await connection();
  const user = await requireRole("PUBLISHER");
  const params = await searchParams;
  const requestedOrderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;
  const orders = await prisma.order.findMany({
    where: { website: { is: { publisherProfile: { is: { userId: user.id } } } } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      websiteNameSnapshot: true,
      serviceNameSnapshot: true,
      topic: true,
      status: true,
      createdAt: true,
      agreedDeliveryTimeDays: true,
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { body: true, createdAt: true },
      },
    },
  });

  const activeOrder = orders.find((order) => order.id === requestedOrderId) ?? orders[0] ?? null;
  if (activeOrder) {
    await prisma.orderMessage.updateMany({
      where: { orderId: activeOrder.id, senderId: { not: user.id }, readAt: null },
      data: { readAt: new Date() },
    });
  }
  const messages = activeOrder
    ? (await prisma.orderMessage.findMany({
        where: { orderId: activeOrder.id },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          senderId: true,
          body: true,
          createdAt: true,
          sender: { select: { fullName: true, role: true } },
        },
      })).reverse().map((message) => ({
        id: message.id,
        senderId: message.senderId,
        senderName: message.sender.fullName,
        senderRole: message.sender.role,
        body: message.body,
        createdAt: message.createdAt.toISOString(),
      }))
    : [];

  const conversations = orders.map((order) => {
    const due = new Date(order.createdAt);
    due.setDate(due.getDate() + order.agreedDeliveryTimeDays);
    return {
      id: order.id,
      orderCode: `LL-${order.id.slice(-4).toUpperCase()}`,
      websiteName: order.websiteNameSnapshot,
      title: order.topic?.trim() || order.serviceNameSnapshot,
      statusLabel: order.status.toLowerCase().replaceAll("_", " "),
      dueDate: due.toLocaleDateString("en", { day: "numeric", month: "long" }),
      lastMessage: order.messages[0]?.body ?? "",
      lastMessageAt: order.messages[0]?.createdAt.toISOString() ?? null,
    };
  });

  return (
    <OrderMessagesInbox
      role="PUBLISHER"
      userId={user.id}
      conversations={conversations}
      activeOrderId={activeOrder?.id ?? null}
      messages={messages}
    />
  );
}

function MessagesLoading() {
  return (
    <main className="min-h-full bg-[#f3f6f4] px-4 py-5 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-[#e1ebe5]" />
      <div className="mt-5 h-[500px] animate-pulse rounded-xl border border-[#dfe7e2] bg-white" />
    </main>
  );
}
