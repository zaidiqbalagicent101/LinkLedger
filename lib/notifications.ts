import "server-only";

import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mail";

export type NotificationType = "liveLink" | "offerReply" | "dueOrder" | "message" | "payment" | "newWebsite";

const defaults: Record<NotificationType, { email: boolean; app: boolean }> = {
  liveLink: { email: true, app: true },
  offerReply: { email: true, app: true },
  dueOrder: { email: true, app: true },
  message: { email: false, app: true },
  payment: { email: true, app: true },
  newWebsite: { email: false, app: false },
};

export async function deliverNotification(options: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  channels?: { email?: boolean; app?: boolean };
}) {
  const [preferences, user] = await Promise.all([
    prisma.notificationPreferences.findUnique({
      where: { userId: options.userId },
    }),
    prisma.user.findUnique({
      where: { id: options.userId },
      select: { email: true },
    }),
  ]);

  const fields = preferences
    ? {
        liveLink: { email: preferences.liveLinkEmail, app: preferences.liveLinkApp },
        offerReply: { email: preferences.offerReplyEmail, app: preferences.offerReplyApp },
        dueOrder: { email: preferences.dueOrderEmail, app: preferences.dueOrderApp },
        message: { email: preferences.messageEmail, app: preferences.messageApp },
        payment: { email: preferences.paymentEmail, app: preferences.paymentApp },
        newWebsite: { email: preferences.newWebsiteEmail, app: preferences.newWebsiteApp },
      }[options.type]
    : defaults[options.type];

  if (fields.app && options.channels?.app !== false) {
    await prisma.notification.create({
      data: {
        userId: options.userId,
        type: options.type,
        title: options.title,
        body: options.body,
        href: options.href,
      },
    });
  }

  if (fields.email && options.channels?.email !== false && user?.email) {
    try {
      await sendNotificationEmail(user.email, options.title, options.body);
    } catch (error) {
      console.error("notification_email_failed", {
        userId: options.userId,
        type: options.type,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }
}

export async function deliverNotificationOnce(
  eventKey: string,
  options: Parameters<typeof deliverNotification>[0],
) {
  const claimed = await prisma.notificationDispatch.createMany({
    data: [{ eventKey }],
    skipDuplicates: true,
  });
  if (claimed.count !== 1) return false;

  try {
    await deliverNotification(options);
    return true;
  } catch (error) {
    await prisma.notificationDispatch.deleteMany({ where: { eventKey } });
    throw error;
  }
}