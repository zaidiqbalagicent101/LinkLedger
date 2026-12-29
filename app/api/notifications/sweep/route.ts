import "server-only";

import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { deliverNotificationOnce } from "@/lib/notifications";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function weekKey(date: Date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceMonday);
  return start.toISOString().slice(0, 10);
}

function isAuthorized(request: Request, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

async function sendDueOrderReminders(now: Date) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  let cursor: string | undefined;
  let sent = 0;

  while (true) {
    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: "PAID",
        status: { notIn: ["COMPLETED", "CANCELLED", "CANCELLATION_REQUESTED"] },
      },
      orderBy: { id: "asc" },
      take: 250,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        advertiserId: true,
        websiteNameSnapshot: true,
        createdAt: true,
        agreedDeliveryTimeDays: true,
      },
    });
    if (orders.length === 0) break;

    for (const order of orders) {
      const dueDate = new Date(order.createdAt);
      dueDate.setDate(dueDate.getDate() + order.agreedDeliveryTimeDays);
      dueDate.setHours(0, 0, 0, 0);
      const daysUntilDue = Math.round((dueDate.getTime() - today.getTime()) / millisecondsPerDay);
      if (daysUntilDue !== 0 && daysUntilDue !== 1) continue;

      const dueText = daysUntilDue === 1 ? "tomorrow" : "today";
      const delivered = await deliverNotificationOnce(
        `dueOrder:${order.id}:${dateKey(dueDate)}`,
        {
          userId: order.advertiserId,
          type: "dueOrder",
          title: `An order is due ${dueText}`,
          body: `Your order for ${order.websiteNameSnapshot} is due ${dueText}. Review its progress in your orders.`,
          href: `/advertiser/orders/${order.id}`,
        },
      );
      if (delivered) sent += 1;
    }

    cursor = orders[orders.length - 1].id;
    if (orders.length < 250) break;
  }
  return sent;
}

async function sendUnreadMessageEmails(now: Date) {
  const messages = await prisma.orderMessage.findMany({
    where: {
      readAt: null,
      createdAt: { lte: new Date(now.getTime() - 30 * 60 * 1000) },
    },
    orderBy: { createdAt: "asc" },
    take: 500,
    select: {
      id: true,
      body: true,
      sender: { select: { id: true, fullName: true, role: true } },
      order: {
        select: {
          id: true,
          advertiserId: true,
          websiteNameSnapshot: true,
          website: { select: { publisherProfile: { select: { userId: true } } } },
        },
      },
    },
  });
  let sent = 0;

  for (const message of messages) {
    let recipientId: string | undefined;
    let recipientHref: string | undefined;
    if (message.sender.role === "ADVERTISER") {
      recipientId = message.order.website?.publisherProfile.userId;
      recipientHref = `/publisher/orders/${message.order.id}`;
    } else if (message.sender.role === "PUBLISHER") {
      recipientId = message.order.advertiserId;
      recipientHref = `/advertiser/orders/${message.order.id}`;
    }
    if (!recipientId) continue;

    const stillUnread = await prisma.orderMessage.findFirst({
      where: { id: message.id, readAt: null },
      select: { id: true },
    });
    if (!stillUnread) continue;

    const delivered = await deliverNotificationOnce(`messageEmail:${message.id}`, {
      userId: recipientId,
      type: "message",
      title: "You have an unread order message",
      body: `${message.sender.fullName} sent a message about ${message.order.websiteNameSnapshot}: ${message.body.slice(0, 400)}`,
      href: recipientHref,
      channels: { app: false },
    });
    if (delivered) sent += 1;
  }
  return sent;
}

async function sendWeeklyWebsiteMatches(now: Date) {
  const sevenDaysAgo = new Date(now.getTime() - 7 * millisecondsPerDay);
  const [shortlistItems, websites] = await Promise.all([
    prisma.advertiserShortlistItem.findMany({
      select: {
        advertiserId: true,
        publisherService: { select: { website: { select: { websiteNiche: true } } } },
      },
    }),
    prisma.publisherWebsite.findMany({
      where: { approvalStatus: "APPROVED", reviewedAt: { gte: sevenDaysAgo } },
      orderBy: { reviewedAt: "desc" },
      select: { websiteName: true, websiteNiche: true },
    }),
  ]);

  const advertiserNiches = new Map<string, Set<string>>();
  for (const item of shortlistItems) {
    const niches = advertiserNiches.get(item.advertiserId) ?? new Set<string>();
    niches.add(item.publisherService.website.websiteNiche.trim().toLocaleLowerCase());
    advertiserNiches.set(item.advertiserId, niches);
  }

  let sent = 0;
  for (const [advertiserId, niches] of advertiserNiches) {
    const matches = websites.filter((website) => niches.has(website.websiteNiche.trim().toLocaleLowerCase()));
    if (matches.length === 0) continue;

    const websiteNames = matches.slice(0, 5).map((website) => website.websiteName);
    const remaining = matches.length - websiteNames.length;
    const summary = `${websiteNames.join(", ")}${remaining > 0 ? `, and ${remaining} more` : ""}`;
    const delivered = await deliverNotificationOnce(`newWebsite:${advertiserId}:${weekKey(now)}`, {
      userId: advertiserId,
      type: "newWebsite",
      title: "New websites match your shortlist niches",
      body: `${summary} ${matches.length === 1 ? "matches" : "match"} niches from your shortlist.`,
      href: "/advertiser/shortlist",
    });
    if (delivered) sent += 1;
  }
  return sent;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ message: "Notification sweep is not configured." }, { status: 503 });
  if (!isAuthorized(request, secret)) return Response.json({ message: "Unauthorized." }, { status: 401 });

  try {
    const now = new Date();
    const [dueOrders, unreadMessages, websiteMatches] = await Promise.all([
      sendDueOrderReminders(now),
      sendUnreadMessageEmails(now),
      sendWeeklyWebsiteMatches(now),
    ]);
    return Response.json(
      { dueOrders, unreadMessages, websiteMatches },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("notification_sweep_failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return Response.json({ message: "Notification sweep failed." }, { status: 500 });
  }
}
