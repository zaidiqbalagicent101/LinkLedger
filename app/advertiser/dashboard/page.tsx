import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserDashboardPage() {
  return (
    <Suspense fallback={<div className="dashboard" />}>
      <AdvertiserDashboard />
    </Suspense>
  );
}

async function AdvertiserDashboard() {
  const user = await requireRole("ADVERTISER");
  const websites = await prisma.publisherWebsite.findMany({
    where: {
      approvalStatus: "APPROVED",
      services: { some: { isActive: true, archivedAt: null } },
    },
    orderBy: [{ websiteName: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      websiteNiche: true,
      monthlyTraffic: true,
      websiteLanguage: true,
      targetAudienceCountry: true,
      websiteDescription: true,
      domainRating: true,
      domainAuthority: true,
      metricsVerified: true,
      services: {
        where: { isActive: true, archivedAt: null },
        select: { id: true },
      },
      searchConsoleMetric: {
        select: {
          clicks: true,
          impressions: true,
          clickThroughRate: true,
          averagePosition: true,
          lastSyncedAt: true,
        },
      },
    },
  });

  return <DashboardView user={user} advertiserWebsites={websites} />;
}