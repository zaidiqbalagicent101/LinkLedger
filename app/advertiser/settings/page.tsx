import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdvertiserSettingsClient } from "@/components/advertiser/AdvertiserSettingsClient";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const settingTabs = ["profile", "security", "verification", "notifications"] as const;

export default async function AdvertiserSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const params = await searchParams;
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = settingTabs.includes(requestedTab as (typeof settingTabs)[number])
    ? requestedTab as (typeof settingTabs)[number]
    : "security";
  const [account, sessions, session, notificationPreferences] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { fullName: true, email: true, country: true },
    }),
    prisma.session.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, expiresAt: true },
    }),
    getSession(),
    prisma.notificationPreferences.findUnique({
      where: { userId: user.id },
    }),
  ]);

  if (!account) notFound();

  return (
    <AdvertiserSettingsClient
      tab={tab}
      profile={account}
      sessions={sessions}
      currentSessionId={session.sessionId}
      notificationPreferences={notificationPreferences ? {
        liveLink: { email: notificationPreferences.liveLinkEmail, app: notificationPreferences.liveLinkApp },
        offerReply: { email: notificationPreferences.offerReplyEmail, app: notificationPreferences.offerReplyApp },
        dueOrder: { email: notificationPreferences.dueOrderEmail, app: notificationPreferences.dueOrderApp },
        message: { email: notificationPreferences.messageEmail, app: notificationPreferences.messageApp },
        payment: { email: notificationPreferences.paymentEmail, app: notificationPreferences.paymentApp },
        newWebsite: { email: notificationPreferences.newWebsiteEmail, app: notificationPreferences.newWebsiteApp },
      } : null}
    />
  );
}
