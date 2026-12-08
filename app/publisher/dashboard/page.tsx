import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function PublisherDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ searchConsole?: string }>;
}) {
  return (
    <Suspense fallback={<div className="dashboard" />}>
      <PublisherDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherDashboard({
  searchParams,
}: {
  searchParams: Promise<{ searchConsole?: string }>;
}) {
  const user = await requirePublisherProfile();
  const [integration, params] = await Promise.all([
    prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: {
        googleSearchConsoleIntegration: {
          select: { lastSyncedAt: true },
        },
        bingWebmasterIntegration: {
          select: { lastSyncedAt: true },
        },
      },
    }),
    searchParams,
  ]);

  return (
    <DashboardView
      user={user}
      googleSearchConsole={{
        connected: Boolean(integration?.googleSearchConsoleIntegration),
        lastSyncedAt: integration?.googleSearchConsoleIntegration?.lastSyncedAt?.toISOString() ?? null,
        status: params.searchConsole,
      }}
      bingWebmaster={{
        connected: Boolean(integration?.bingWebmasterIntegration),
        lastSyncedAt: integration?.bingWebmasterIntegration?.lastSyncedAt?.toISOString() ?? null,
      }}
    />
  );
}