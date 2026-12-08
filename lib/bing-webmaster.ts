import "server-only";

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { prisma } from "@/lib/prisma";

const BING_API_ROOT = "https://ssl.bing.com/webmaster/api.svc/json";

type BingSite = {
  Url?: string;
  IsVerified?: boolean;
};

type BingTrafficRow = {
  Date?: string;
  Clicks?: number;
  Impressions?: number;
  AvgClickPosition?: number;
  AvgImpressionPosition?: number;
};

type BingQueryRow = {
  Query?: string;
  Date?: string;
  Clicks?: number;
  Impressions?: number;
  AvgClickPosition?: number;
  AvgImpressionPosition?: number;
};

export type BingDailyPoint = {
  date: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

export type BingDimensionRow = {
  name: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

function encryptionKey(): Buffer {
  const configuredSecret = process.env.SESSION_PASSWORD;
  if (process.env.NODE_ENV === "production" && (!configuredSecret || configuredSecret.length < 32)) {
    throw new Error("SESSION_PASSWORD must be at least 32 characters in production.");
  }
  const secret = configuredSecret ?? "linkledger-local-development-session-secret-do-not-use-in-production";
  return scryptSync(secret, "linkledger-bing-webmaster-v1", 32);
}

export function encryptBingApiKey(apiKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

function decryptBingApiKey(value: string): string {
  const [ivValue, tagValue, encryptedValue] = value.split(".");
  if (!ivValue || !tagValue || !encryptedValue) throw new Error("Stored Bing credentials are invalid.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedValue, "base64url")), decipher.final()]).toString("utf8");
}

async function getApiKey(profileId: string): Promise<string> {
  const integration = await prisma.bingWebmasterIntegration.findUnique({
    where: { publisherProfileId: profileId },
  });
  if (!integration) throw new Error("Connect Bing Webmaster Tools before syncing.");
  return decryptBingApiKey(integration.encryptedApiKey);
}

async function bingApi<T>(method: string, apiKey: string, siteUrl?: string, parameters?: Record<string, string>): Promise<T> {
  const url = new URL(`${BING_API_ROOT}/${method}`);
  url.searchParams.set("apikey", apiKey);
  if (siteUrl) url.searchParams.set("siteUrl", siteUrl);
  for (const [key, value] of Object.entries(parameters ?? {})) url.searchParams.set(key, value);

  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null) as { d?: T; ErrorCode?: number; Message?: string } | null;
  if (!response.ok) {
    throw new Error(result?.Message || "Bing Webmaster Tools could not be reached.");
  }
  if (!result || !("d" in result)) {
    throw new Error(result?.Message || "Bing Webmaster Tools returned an invalid response.");
  }
  return result.d as T;
}

function hostFor(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function propertyMatchRank(websiteUrl: string, propertyUrl: string): number | null {
  const websiteHost = hostFor(websiteUrl);
  if (!websiteHost) return null;
  try {
    const website = new URL(websiteUrl);
    const property = new URL(propertyUrl);
    const propertyHost = property.hostname.toLowerCase().replace(/^www\./, "");
    if (websiteHost !== propertyHost || website.protocol !== property.protocol) return null;
    if (property.pathname === "/") return 0;
    const propertyPath = property.pathname.endsWith("/") ? property.pathname : `${property.pathname}/`;
    const websitePath = website.pathname.endsWith("/") ? website.pathname : `${website.pathname}/`;
    return websitePath.startsWith(propertyPath) ? 2 : null;
  } catch {
    return null;
  }
}

function findMatchingProperty(websiteUrl: string, properties: BingSite[]) {
  return properties
    .filter((site) => site.IsVerified && site.Url)
    .map((property) => ({ property, rank: propertyMatchRank(websiteUrl, property.Url!) }))
    .filter((match): match is { property: BingSite; rank: number } => match.rank !== null)
    .sort((left, right) => left.rank - right.rank)[0]?.property;
}

function parseMicrosoftDate(value?: string): string {
  if (!value) return "";
  const match = value.match(/\/Date\((\d+)/);
  if (match) return new Date(Number(match[1])).toISOString().slice(0, 10);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

function aggregateDimensionRows(rows: BingQueryRow[], key: (row: BingQueryRow) => string): BingDimensionRow[] {
  const map = new Map<string, { clicks: number; impressions: number; position: number }>();
  for (const row of rows) {
    const name = key(row).trim();
    if (!name) continue;
    const previous = map.get(name) ?? { clicks: 0, impressions: 0, position: 0 };
    map.set(name, {
      clicks: previous.clicks + (row.Clicks ?? 0),
      impressions: previous.impressions + (row.Impressions ?? 0),
      position: previous.position + (row.AvgImpressionPosition ?? row.AvgClickPosition ?? 0),
    });
  }
  return [...map.entries()].map(([name, value]) => ({
    name,
    clicks: Math.round(value.clicks),
    impressions: Math.round(value.impressions),
    clickThroughRate: value.impressions ? value.clicks / value.impressions : 0,
    position: value.impressions ? value.position / Math.max(rows.filter((row) => key(row) === name).length, 1) : 0,
  })).sort((left, right) => right.clicks - left.clicks).slice(0, 25);
}

type BingJsonRow = { [key: string]: string | number | boolean | null };

function normalizeJsonRows(value: unknown): BingJsonRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
    .map((row) => Object.fromEntries(Object.entries(row).map(([key, entry]) => {
      if (typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean") return [key, entry];
      if (entry === null) return [key, null];
      return [key, JSON.stringify(entry)];
    })));
}

export async function syncBingWebmaster(profileId: string) {
  const apiKey = await getApiKey(profileId);
  const [websiteRows, sites] = await Promise.all([
    prisma.publisherWebsite.findMany({
      where: { publisherProfileId: profileId },
      select: { id: true, websiteUrl: true },
    }),
    bingApi<BingSite[]>("GetUserSites", apiKey),
  ]);

  const verifiedSites = (sites ?? []).filter((site) => site.IsVerified && site.Url);
  const websiteMatches = websiteRows.map((website) => ({
    website,
    property: findMatchingProperty(website.websiteUrl, verifiedSites),
  }));

  const metrics: Array<{
    publisherWebsiteId: string;
    propertyUrl: string;
    clicks: number;
    impressions: number;
    clickThroughRate: number;
    averagePosition: number;
    dailyTrend: BingDailyPoint[];
    topQueries: BingDimensionRow[];
    topPages: BingDimensionRow[];
    crawlStats: BingJsonRow[];
    crawlIssues: BingJsonRow[];
    inboundLinks: BingJsonRow[];
  }> = [];

  for (const { website, property } of websiteMatches) {
    if (!property?.Url) continue;
    const [trafficRows, queryRows, pageRows, crawlStats, crawlIssues, inboundLinks] = await Promise.all([
      bingApi<BingTrafficRow[]>("GetRankAndTrafficStats", apiKey, property.Url),
      bingApi<BingQueryRow[]>("GetQueryStats", apiKey, property.Url),
      bingApi<BingQueryRow[]>("GetPageStats", apiKey, property.Url),
      bingApi<unknown[]>("GetCrawlStats", apiKey, property.Url),
      bingApi<unknown[]>("GetCrawlIssues", apiKey, property.Url),
      bingApi<unknown[]>("GetLinkCounts", apiKey, property.Url, { count: "25" }),
    ]);

    const dailyTrend = (trafficRows ?? []).map((row): BingDailyPoint => {
      const clicks = Number(row.Clicks ?? 0);
      const impressions = Number(row.Impressions ?? 0);
      return {
        date: parseMicrosoftDate(row.Date),
        clicks,
        impressions,
        clickThroughRate: impressions ? clicks / impressions : 0,
        position: Number(row.AvgImpressionPosition ?? row.AvgClickPosition ?? 0),
      };
    }).filter((row) => row.date).sort((left, right) => left.date.localeCompare(right.date));

    const clicks = dailyTrend.reduce((sum, row) => sum + row.clicks, 0);
    const impressions = dailyTrend.reduce((sum, row) => sum + row.impressions, 0);
    const averagePosition = dailyTrend.length
      ? dailyTrend.reduce((sum, row) => sum + row.position, 0) / dailyTrend.length
      : 0;

    metrics.push({
      publisherWebsiteId: website.id,
      propertyUrl: property.Url,
      clicks,
      impressions,
      clickThroughRate: impressions ? clicks / impressions : 0,
      averagePosition,
      dailyTrend,
      topQueries: aggregateDimensionRows(queryRows ?? [], (row) => row.Query ?? ""),
      topPages: aggregateDimensionRows(pageRows ?? [], (row) => row.Query ?? ""),
      crawlStats: normalizeJsonRows(crawlStats ?? []),
      crawlIssues: normalizeJsonRows(crawlIssues ?? []),
      inboundLinks: normalizeJsonRows(inboundLinks ?? []),
    });
  }

  const syncTime = new Date();
  const linkedWebsiteIds = metrics.map((metric) => metric.publisherWebsiteId);
  await prisma.$transaction([
    ...metrics.map((metric) => prisma.bingWebmasterMetric.upsert({
      where: { publisherWebsiteId: metric.publisherWebsiteId },
      create: metric,
      update: {
        propertyUrl: metric.propertyUrl,
        clicks: metric.clicks,
        impressions: metric.impressions,
        clickThroughRate: metric.clickThroughRate,
        averagePosition: metric.averagePosition,
        dailyTrend: metric.dailyTrend,
        topQueries: metric.topQueries,
        topPages: metric.topPages,
        crawlStats: metric.crawlStats,
        crawlIssues: metric.crawlIssues,
        inboundLinks: metric.inboundLinks,
        lastSyncedAt: syncTime,
      },
    })),
    prisma.bingWebmasterMetric.deleteMany({
      where: {
        website: { publisherProfileId: profileId },
        ...(linkedWebsiteIds.length ? { publisherWebsiteId: { notIn: linkedWebsiteIds } } : {}),
      },
    }),
    prisma.bingWebmasterIntegration.update({
      where: { publisherProfileId: profileId },
      data: { lastSyncedAt: syncTime },
    }),
  ]);

  return {
    syncedWebsites: metrics.length,
    checkedWebsites: websiteRows.length,
    availableProperties: verifiedSites.length,
    matchedWebsites: websiteMatches.filter((match) => match.property).length,
  };
}
