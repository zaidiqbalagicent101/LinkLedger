import "server-only";

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { prisma } from "@/lib/prisma";

const GOOGLE_SCOPE = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ");
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_API_ROOT = "https://www.googleapis.com/webmasters/v3";

type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  error?: string;
};

type SearchConsoleProperty = {
  siteUrl: string;
  permissionLevel: string;
};

type SearchAnalyticsRow = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
};

export type GoogleAccount = {
  email?: string;
  email_verified?: boolean;
  name?: string;
};

export type SearchConsoleDailyPoint = {
  date: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

export type SearchConsoleDimensionRow = {
  name: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  position: number;
};

export type SearchConsolePropertyPreview = {
  startDate: string;
  endDate: string;
  clicks: number;
  impressions: number;
  clickThroughRate: number;
  averagePosition: number;
  topQueries: SearchConsoleDimensionRow[];
  topPages: SearchConsoleDimensionRow[];
};

function getClientCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Google Search Console credentials are not configured.");
  }
  return { clientId, clientSecret };
}

export function getGoogleRedirectUri(requestUrl: URL): string {
  return process.env.GOOGLE_REDIRECT_URI || new URL(
    "/api/integrations/google/callback",
    requestUrl.origin,
  ).toString();
}

export function createGoogleAuthorizationUrl(
  state: string,
  redirectUri: string,
  includeSearchConsoleScope = true,
) {
  const { clientId } = getClientCredentials();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set(
    "scope",
    includeSearchConsoleScope
      ? GOOGLE_SCOPE
      : "openid email profile",
  );
  if (includeSearchConsoleScope) url.searchParams.set("access_type", "offline");
  url.searchParams.set(
    "prompt",
    includeSearchConsoleScope ? "consent select_account" : "select_account",
  );
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url;
}

function encryptionKey(): Buffer {
  const configuredSecret = process.env.SESSION_PASSWORD;
  if (process.env.NODE_ENV === "production" && (!configuredSecret || configuredSecret.length < 32)) {
    throw new Error("SESSION_PASSWORD must be at least 32 characters in production.");
  }
  const secret = configuredSecret ?? "linkledger-local-development-session-secret-do-not-use-in-production";
  return scryptSync(secret, "linkledger-google-search-console-v1", 32);
}

export function encryptGoogleRefreshToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

function decryptGoogleRefreshToken(value: string): string {
  const [ivValue, tagValue, encryptedValue] = value.split(".");
  if (!ivValue || !tagValue || !encryptedValue) {
    throw new Error("Stored Google credentials are invalid.");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(ivValue, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

async function postTokenRequest(parameters: URLSearchParams): Promise<GoogleTokenResponse> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: parameters,
    cache: "no-store",
  });
  const result = await response.json().catch(() => null) as GoogleTokenResponse | null;
  if (!response.ok || !result?.access_token) {
    throw new Error("Google authorization could not be completed. Please reconnect your account.");
  }
  return result;
}

export async function exchangeGoogleAuthorizationCode(code: string, redirectUri: string) {
  const { clientId, clientSecret } = getClientCredentials();
  return postTokenRequest(new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  }));
}

export async function getGoogleAccount(accessToken: string): Promise<GoogleAccount> {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google account details could not be verified.");
  return response.json() as Promise<GoogleAccount>;
}

async function getGoogleAccessToken(profileId: string): Promise<string> {
  const integration = await prisma.googleSearchConsoleIntegration.findUnique({
    where: { publisherProfileId: profileId },
  });
  if (!integration) throw new Error("Connect Google Search Console before syncing.");

  const { clientId, clientSecret } = getClientCredentials();
  const refreshToken = decryptGoogleRefreshToken(integration.encryptedRefreshToken);
  const token = await postTokenRequest(new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  }));
  if (token.refresh_token) {
    await prisma.googleSearchConsoleIntegration.update({
      where: { id: integration.id },
      data: { encryptedRefreshToken: encryptGoogleRefreshToken(token.refresh_token) },
    });
  }
  return token.access_token!;
}

async function googleApi<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Google Search Console access was denied. Reconnect the account and try again.");
    }
    throw new Error("Google Search Console could not be reached. Please try again.");
  }
  return response.json() as Promise<T>;
}

function hostFor(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function propertyMatchRank(websiteUrl: string, propertyUrl: string): number | null {
  let website: URL;
  try {
    website = new URL(websiteUrl);
  } catch {
    return null;
  }
  const websiteHost = hostFor(websiteUrl);
  if (!websiteHost) return null;

  if (propertyUrl.startsWith("sc-domain:")) {
    const propertyHost = propertyUrl.slice("sc-domain:".length).toLowerCase().replace(/^www\./, "");
    return websiteHost === propertyHost || websiteHost.endsWith(`.${propertyHost}`) ? 1 : null;
  }

  try {
    const property = new URL(propertyUrl);
    const propertyHost = property.hostname.toLowerCase().replace(/^www\./, "");
    if (
      websiteHost !== propertyHost ||
      website.protocol !== property.protocol ||
      website.port !== property.port
    ) return null;
    if (property.pathname === "/") return 0;

    const propertyPath = property.pathname.endsWith("/")
      ? property.pathname
      : `${property.pathname}/`;
    const websitePath = website.pathname.endsWith("/")
      ? website.pathname
      : `${website.pathname}/`;
    if (websitePath.startsWith(propertyPath)) return 2;
  } catch {
    return null;
  }
  return null;
}

function findMatchingProperty(websiteUrl: string, properties: SearchConsoleProperty[]) {
  return properties
    .map((property) => ({
      property,
      rank: propertyMatchRank(websiteUrl, property.siteUrl),
    }))
    .filter((match): match is { property: SearchConsoleProperty; rank: number } => match.rank !== null)
    .sort((left, right) => left.rank - right.rank)[0]?.property;
}

function dateRange() {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 27);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

async function getAggregateMetrics(
  accessToken: string,
  propertyUrl: string,
  range: ReturnType<typeof dateRange>,
) {
  const result = await googleApi<{ rows?: SearchAnalyticsRow[] }>(
    `${GOOGLE_API_ROOT}/sites/${encodeURIComponent(propertyUrl)}/searchAnalytics/query`,
    accessToken,
    {
      method: "POST",
      body: JSON.stringify(range),
    },
  );
  const row = result.rows?.[0];
  return {
    clicks: Math.round(row?.clicks ?? 0),
    impressions: Math.round(row?.impressions ?? 0),
    clickThroughRate: row?.ctr ?? 0,
    averagePosition: row?.position ?? 0,
  };
}

async function getDimensionRows(
  accessToken: string,
  propertyUrl: string,
  range: ReturnType<typeof dateRange>,
  dimensions: string[],
  rowLimit = 25,
) {
  const result = await googleApi<{ rows?: SearchAnalyticsRow[] }>(
    `${GOOGLE_API_ROOT}/sites/${encodeURIComponent(propertyUrl)}/searchAnalytics/query`,
    accessToken,
    {
      method: "POST",
      body: JSON.stringify({ ...range, dimensions, rowLimit }),
    },
  );

  return (result.rows ?? []).map((row): SearchConsoleDimensionRow => ({
    name: row.keys?.[0] ?? "Unknown",
    clicks: Math.round(row.clicks ?? 0),
    impressions: Math.round(row.impressions ?? 0),
    clickThroughRate: row.ctr ?? 0,
    position: row.position ?? 0,
  }));
}

export async function getGoogleSearchConsolePropertyPreviews(
  profileId: string,
  propertyUrls: string[],
): Promise<Map<string, SearchConsolePropertyPreview | null>> {
  const uniqueUrls = [...new Set(propertyUrls)];
  const previews = new Map<string, SearchConsolePropertyPreview | null>();
  if (uniqueUrls.length === 0) return previews;

  let accessToken: string;
  try {
    accessToken = await getGoogleAccessToken(profileId);
  } catch {
    uniqueUrls.forEach((propertyUrl) => previews.set(propertyUrl, null));
    return previews;
  }

  const range = dateRange();
  for (let index = 0; index < uniqueUrls.length; index += 5) {
    const batch = uniqueUrls.slice(index, index + 5);
    await Promise.all(batch.map(async (propertyUrl) => {
      try {
        const [aggregate, topQueries, topPages] = await Promise.all([
          getAggregateMetrics(accessToken, propertyUrl, range),
          getDimensionRows(accessToken, propertyUrl, range, ["query"], 3),
          getDimensionRows(accessToken, propertyUrl, range, ["page"], 3),
        ]);
        previews.set(propertyUrl, {
          ...range,
          ...aggregate,
          topQueries,
          topPages,
        });
      } catch {
        previews.set(propertyUrl, null);
      }
    }));
  }

  return previews;
}

async function getDailyTrend(
  accessToken: string,
  propertyUrl: string,
  range: ReturnType<typeof dateRange>,
) {
  const result = await googleApi<{ rows?: SearchAnalyticsRow[] }>(
    `${GOOGLE_API_ROOT}/sites/${encodeURIComponent(propertyUrl)}/searchAnalytics/query`,
    accessToken,
    {
      method: "POST",
      body: JSON.stringify({ ...range, dimensions: ["date"], rowLimit: 28 }),
    },
  );

  return (result.rows ?? []).map((row): SearchConsoleDailyPoint => ({
    date: row.keys?.[0] ?? "",
    clicks: Math.round(row.clicks ?? 0),
    impressions: Math.round(row.impressions ?? 0),
    clickThroughRate: row.ctr ?? 0,
    position: row.position ?? 0,
  })).sort((left, right) => left.date.localeCompare(right.date));
}

async function getDetailedMetrics(
  accessToken: string,
  propertyUrl: string,
  range: ReturnType<typeof dateRange>,
) {
  const [dailyTrend, topQueries, topPages, countries, devices, searchAppearances] =
    await Promise.all([
      getDailyTrend(accessToken, propertyUrl, range),
      getDimensionRows(accessToken, propertyUrl, range, ["query"], 25),
      getDimensionRows(accessToken, propertyUrl, range, ["page"], 25),
      getDimensionRows(accessToken, propertyUrl, range, ["country"], 25),
      getDimensionRows(accessToken, propertyUrl, range, ["device"], 10),
      getDimensionRows(accessToken, propertyUrl, range, ["searchAppearance"], 25),
    ]);

  return { dailyTrend, topQueries, topPages, countries, devices, searchAppearances };
}

export async function syncGoogleSearchConsole(profileId: string) {
  const accessToken = await getGoogleAccessToken(profileId);
  const [websiteRows, propertyResult, googleAccount] = await Promise.all([
    prisma.publisherWebsite.findMany({
      where: { publisherProfileId: profileId },
      select: { id: true, websiteUrl: true },
    }),
    googleApi<{ siteEntry?: SearchConsoleProperty[] }>(
      `${GOOGLE_API_ROOT}/sites`,
      accessToken,
    ),
    getGoogleAccount(accessToken).catch(() => ({
      email: undefined,
      email_verified: false,
      name: undefined,
    })),
  ]);
  const properties = (propertyResult.siteEntry ?? []).filter(
    (property) => property.permissionLevel !== "siteUnverifiedUser",
  );
  const websiteMatches = websiteRows.map((website) => ({
    website,
    property: findMatchingProperty(website.websiteUrl, properties),
  }));
  const matchedWebsites = websiteMatches.filter((match) => match.property).length;
  const range = dateRange();
  const syncTime = new Date();
  const metrics: Array<{
    publisherWebsiteId: string;
    propertyUrl: string;
    clicks: number;
    impressions: number;
    clickThroughRate: number;
    averagePosition: number;
    dailyTrend: SearchConsoleDailyPoint[];
    topQueries: SearchConsoleDimensionRow[];
    topPages: SearchConsoleDimensionRow[];
    countries: SearchConsoleDimensionRow[];
    devices: SearchConsoleDimensionRow[];
    searchAppearances: SearchConsoleDimensionRow[];
  }> = [];

  for (let index = 0; index < websiteMatches.length; index += 5) {
    const batch = websiteMatches.slice(index, index + 5);
    const rows = await Promise.all(batch.map(async ({ website, property }) => {
      if (!property) return null;
      const [aggregate, detailed] = await Promise.all([
        getAggregateMetrics(accessToken, property.siteUrl, range),
        getDetailedMetrics(accessToken, property.siteUrl, range),
      ]);
      return {
        publisherWebsiteId: website.id,
        propertyUrl: property.siteUrl,
        ...aggregate,
        ...detailed,
      };
    }));
    metrics.push(...rows.filter((row): row is NonNullable<typeof row> => row !== null));
  }

  const linkedWebsiteIds = metrics.map((metric) => metric.publisherWebsiteId);
  await prisma.$transaction([
    ...metrics.map((metric) => prisma.googleSearchConsoleMetric.upsert({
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
        countries: metric.countries,
        devices: metric.devices,
        searchAppearances: metric.searchAppearances,
        lastSyncedAt: syncTime,
      },
    })),
    prisma.googleSearchConsoleMetric.deleteMany({
      where: {
        website: { publisherProfileId: profileId },
        ...(linkedWebsiteIds.length ? { publisherWebsiteId: { notIn: linkedWebsiteIds } } : {}),
      },
    }),
    prisma.googleSearchConsoleIntegration.update({
      where: { publisherProfileId: profileId },
      data: {
        googleAccountEmail: googleAccount.email_verified ? googleAccount.email : null,
        googleAccountName: googleAccount.name?.trim() || null,
        discoveredProperties: properties.map((property) => ({
          siteUrl: property.siteUrl,
          permissionLevel: property.permissionLevel,
        })),
        lastSyncedAt: syncTime,
      },
    }),
  ]);

  return {
    syncedWebsites: metrics.length,
    checkedWebsites: websiteRows.length,
    availableProperties: properties.length,
    matchedWebsites,
    ...range,
  };
}