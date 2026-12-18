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
      shareSearchConsoleDetails: true,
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
          dailyTrend: true,
          topQueries: true,
          topPages: true,
          countries: true,
          devices: true,
          searchAppearances: true,
          lastSyncedAt: true,
        },
      },
      bingWebmasterMetric: {
        select: {
          clicks: true,
          impressions: true,
          clickThroughRate: true,
          averagePosition: true,
          dailyTrend: true,
          topQueries: true,
          topPages: true,
          crawlStats: true,
          crawlIssues: true,
          inboundLinks: true,
          lastSyncedAt: true,
        },
      },
    },
  });

  const advertiserWebsites = websites.map((website) => ({
    ...website,
    searchConsoleMetric: website.shareSearchConsoleDetails && website.searchConsoleMetric
      ? {
          ...website.searchConsoleMetric,
          dailyTrend: Array.isArray(website.searchConsoleMetric.dailyTrend)
            ? website.searchConsoleMetric.dailyTrend
            : [],
          topQueries: Array.isArray(website.searchConsoleMetric.topQueries)
            ? website.searchConsoleMetric.topQueries
            : [],
          topPages: Array.isArray(website.searchConsoleMetric.topPages)
            ? website.searchConsoleMetric.topPages
            : [],
          countries: Array.isArray(website.searchConsoleMetric.countries)
            ? website.searchConsoleMetric.countries
            : [],
          devices: Array.isArray(website.searchConsoleMetric.devices)
            ? website.searchConsoleMetric.devices
            : [],
          searchAppearances: Array.isArray(website.searchConsoleMetric.searchAppearances)
            ? website.searchConsoleMetric.searchAppearances
            : [],
        }
      : null,
    bingWebmasterMetric: website.bingWebmasterMetric
      ? {
          ...website.bingWebmasterMetric,
          dailyTrend: Array.isArray(website.bingWebmasterMetric.dailyTrend)
            ? website.bingWebmasterMetric.dailyTrend
            : [],
          topQueries: Array.isArray(website.bingWebmasterMetric.topQueries)
            ? website.bingWebmasterMetric.topQueries
            : [],
          topPages: Array.isArray(website.bingWebmasterMetric.topPages)
            ? website.bingWebmasterMetric.topPages
            : [],
          crawlStats: Array.isArray(website.bingWebmasterMetric.crawlStats)
            ? website.bingWebmasterMetric.crawlStats
            : [],
          crawlIssues: Array.isArray(website.bingWebmasterMetric.crawlIssues)
            ? website.bingWebmasterMetric.crawlIssues
            : [],
          inboundLinks: Array.isArray(website.bingWebmasterMetric.inboundLinks)
            ? website.bingWebmasterMetric.inboundLinks
            : [],
        }
      : null,
  })) as Parameters<typeof DashboardView>[0]["advertiserWebsites"];

  return <DashboardView user={user} advertiserWebsites={advertiserWebsites} />;
}