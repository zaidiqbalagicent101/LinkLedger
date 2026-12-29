import { connection } from "next/server";
import { PublisherSettingsClient } from "@/components/publisher/PublisherSettingsClient";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import {
  getStripeConnectPlatformCountry,
  publisherCountryCode,
  syncStripeConnectedAccount,
} from "@/lib/stripe-connect";

export default async function PublisherSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; notice?: string; connect?: string }>;
}) {
  await connection();
  const user = await requireRole("PUBLISHER");
  const params = await searchParams;
  const session = await getSession();

  const [sessions, profile, websites, stripeAccount, wallets] = await Promise.all([
    prisma.session.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, expiresAt: true },
    }),
    prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: { country: true },
    }),
    prisma.publisherWebsite.findMany({
      where: { publisherProfile: { userId: user.id } },
      select: { approvalStatus: true, rejectionReason: true },
    }),
    prisma.stripeAccount.findUnique({
      where: { publisherId: user.id },
      select: {
        stripeAccountId: true,
        defaultCurrency: true,
        onboardingCompleted: true,
        detailsSubmitted: true,
        payoutsEnabled: true,
        stripeTransfersEnabled: true,
        manualPayoutsEnabled: true,
      },
    }),
    prisma.publisherWallet.findMany({
      where: { publisherId: user.id },
      orderBy: { currency: "asc" },
      select: { currency: true },
    }),
  ]);

  let liveStripeAccount = stripeAccount;
  if (params.connect === "return" && stripeAccount) {
    try {
      liveStripeAccount = await syncStripeConnectedAccount(user.id, stripeAccount.stripeAccountId);
    } catch (error) {
      console.error("publisher_settings_stripe_refresh_failed", {
        publisherId: user.id,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  let stripeConfigurationReady = false;
  let stripeConfigurationMessage = "";
  try {
    const platformCountry = getStripeConnectPlatformCountry();
    if (!profile || publisherCountryCode(profile.country) !== platformCountry) {
      stripeConfigurationMessage = `Stripe Connect is limited to ${platformCountry} publishers on this platform.`;
    } else {
      stripeConfigurationReady = true;
    }
  } catch {
    stripeConfigurationMessage = "Set STRIPE_CONNECT_PLATFORM_COUNTRY to an eligible ISO country code to enable Connect.";
  }

  return (
    <PublisherSettingsClient
      tab={params.tab === "verification" || params.tab === "notifications" ? params.tab : "security"}
      sessions={sessions}
      currentSessionId={session.sessionId}
      verification={{
        email: user.email,
        websites: {
          total: websites.length,
          approved: websites.filter((website) => website.approvalStatus === "APPROVED").length,
          pending: websites.filter((website) => website.approvalStatus === "PENDING").length,
          rejected: websites.filter((website) => website.approvalStatus === "REJECTED").length,
          needsChanges: websites.filter((website) => website.approvalStatus === "REJECTED" || Boolean(website.rejectionReason)).length,
        },
        stripeAccount: liveStripeAccount,
        stripeCurrencies: wallets.map((wallet) => wallet.currency),
        stripeConfigurationReady,
        stripeConfigurationMessage,
      }}
    />
  );
}
