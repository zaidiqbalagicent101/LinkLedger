"use server";

import "server-only";
import { randomBytes } from "node:crypto";
import { lookup, resolveTxt } from "node:dns/promises";
import { isIP } from "node:net";
import https from "node:https";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { syncGoogleSearchConsole } from "@/lib/google-search-console";
import { revalidatePath } from "next/cache";

export type PublisherActionState = {
  message?: string;
  errors?: Record<string, string>;
};

const optionalUrl = z
  .union([z.literal(""), z.string().max(2048).url("Enter a valid image URL.")])
  .optional()
  .transform((value) => value || null);

const optionalProfileImage = z
  .string()
  .max(60_000)
  .refine((value) => {
    if (!value) return true;
    if (
      value.length <= 2048 &&
      isHttpUrl(value)
    ) {
      return true;
    }
    return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
  }, "Choose a JPEG photo or enter a valid HTTP image URL.")
  .optional()
  .transform((value) => value || null);

function isHttpUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const profileSchema = z.object({
  publisherName: z.string().trim().min(2, "Enter your publisher name.").max(191),
  businessName: z.string().trim().max(191).optional().transform((value) => value || null),
  country: z.string().trim().min(2, "Enter your country.").max(100),
  contactNumber: z.string().trim().max(40).optional().transform((value) => value || null),
  description: z.string().trim().min(20, "Add at least 20 characters about your publication.").max(5000),
  profileImage: optionalProfileImage,
});

const websiteSchema = z.object({
  websiteName: z.string().trim().min(2, "Enter a website name.").max(191),
  websiteUrl: z
    .string()
    .trim()
    .max(512, "Website URL is too long.")
    .url("Enter a valid website URL.")
    .refine(isHttpUrl, "Use an HTTP or HTTPS website URL.")
    .transform((value) => {
      const url = new URL(value);
      const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
      return `https://${hostname}${url.port ? `:${url.port}` : ""}`;
    }),
  websiteNiche: z.string().trim().min(2, "Choose a website niche.").max(120),
  monthlyTraffic: z.coerce.number().int().min(0).max(2147483647),
  websiteLanguage: z.string().trim().min(2, "Enter the website language.").max(80),
  targetAudienceCountry: z.string().trim().min(2, "Enter a target country.").max(100),
  websiteDescription: z.string().trim().min(20, "Add at least 20 characters about the website.").max(5000),
  websiteLogo: optionalUrl,
  domainRating: z.union([z.literal(""), z.coerce.number().int().min(0).max(100)]).optional().transform((value) => value === "" || value === undefined ? null : value),
  domainAuthority: z.union([z.literal(""), z.coerce.number().int().min(0).max(100)]).optional().transform((value) => value === "" || value === undefined ? null : value),
});

function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  return schema.safeParse(Object.fromEntries(formData.entries()));
}

function fieldErrors(error: z.ZodError): PublisherActionState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && errors[key] === undefined) errors[key] = issue.message;
  }
  return { errors };
}

function isUniqueConstraint(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function savePublisherProfileAction(
  _previousState: PublisherActionState | undefined,
  formData: FormData,
): Promise<PublisherActionState> {
  const user = await requireRole("PUBLISHER");
  const result = parseForm(profileSchema, formData);

  if (!result.success) return fieldErrors(result.error);

  const profile = await prisma.publisherProfile.upsert({
    where: { userId: user.id },
    create: { ...result.data, userId: user.id },
    update: result.data,
    select: { id: true },
  });

  const session = await getSession();
  const pendingToken = session.pendingGoogleSearchConsoleRefreshToken;
  if (pendingToken) {
    await prisma.googleSearchConsoleIntegration.upsert({
      where: { publisherProfileId: profile.id },
      create: {
        publisherProfileId: profile.id,
        encryptedRefreshToken: pendingToken,
        discoveredProperties: [],
        connectedAt: new Date(),
      },
      update: { encryptedRefreshToken: pendingToken, connectedAt: new Date() },
    });
    delete session.pendingGoogleSearchConsoleRefreshToken;
    await session.save();

    let status = "sync-failed";
    try {
      const syncResult = await syncGoogleSearchConsole(profile.id);
      status = syncResult.availableProperties === 0
        ? "no-properties"
        : syncResult.matchedWebsites === 0
          ? "no-matches"
          : "connected";
    } catch {
      status = "sync-failed";
    }
    redirect(`/publisher/search-console?status=${status}`);
  }

  const next = formData.get("next");
  if (next === "/publisher/websites/add") {
    redirect("/publisher/websites/add");
  }

  redirect("/publisher/dashboard");
}

async function publisherProfileId(userId: string): Promise<string> {
  const profile = await prisma.publisherProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) redirect("/publisher/onboarding");
  return profile.id;
}

type WebsiteOwnershipMethod = "file" | "meta" | "dns";

function ownershipHostname(websiteUrl: string) {
  let url: URL;
  try {
    url = new URL(websiteUrl);
  } catch {
    throw new Error("Enter a valid website URL first.");
  }
  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    isIP(hostname) ||
    !hostname.includes(".") ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost")
  ) {
    throw new Error("Ownership checks require a public website domain.");
  }
  return hostname;
}

function isPublicIpv4(address: string) {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second, third] = octets;
  return !(
    first === 0 || first === 10 || first === 127 || first >= 224 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && (second === 168 || (second === 0 && third === 0) || (second === 0 && third === 2))) ||
    (first === 198 && (second === 18 || second === 19 || (second === 51 && third === 100))) ||
    (first === 203 && second === 0 && third === 113)
  );
}

async function fetchOwnershipResource(hostname: string, pathname: string) {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  const address = addresses.find((record) => record.family === 4 && isPublicIpv4(record.address));
  if (!address) throw new Error("This domain does not resolve to a public IPv4 address.");

  return new Promise<string>((resolve, reject) => {
    let body = "";
    const request = https.get(
      {
        hostname,
        path: pathname,
        servername: hostname,
        agent: false,
        headers: { Accept: "text/html,text/plain;q=0.9,*/*;q=0.1" },
        lookup: (_host, _options, callback) => callback(null, address.address, 4),
      },
      (response) => {
        if (!response.statusCode || response.statusCode < 200 || response.statusCode >= 300) {
          response.resume();
          reject(new Error("The verification file could not be reached."));
          return;
        }
        response.setEncoding("utf8");
        response.on("data", (chunk: string) => {
          body += chunk;
          if (body.length > 512_000) request.destroy(new Error("The verification response is too large."));
        });
        response.on("end", () => resolve(body));
      },
    );
    request.setTimeout(5000, () => request.destroy(new Error("The verification request timed out.")));
    request.on("error", reject);
  });
}

export async function createWebsiteOwnershipChallenge(websiteUrl: string) {
  const user = await requireRole("PUBLISHER");
  let hostname: string;
  try {
    hostname = ownershipHostname(websiteUrl);
  } catch (error) {
    return { ok: false as const, message: error instanceof Error ? error.message : "Invalid website URL." };
  }

  const session = await getSession();
  const existingChallenge = session.pendingWebsiteVerification;
  if (
    existingChallenge?.userId === user.id &&
    existingChallenge.hostname === hostname &&
    existingChallenge.expiresAt > Date.now()
  ) {
    return { ok: true as const, hostname, token: existingChallenge.token };
  }

  const token = randomBytes(18).toString("hex");
  session.pendingWebsiteVerification = {
    userId: user.id,
    hostname,
    token,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  delete session.verifiedWebsiteOwnership;
  await session.save();

  return { ok: true as const, hostname, token };
}

export async function verifyWebsiteOwnership(input: {
  websiteUrl: string;
  token: string;
  method: WebsiteOwnershipMethod;
}) {
  const user = await requireRole("PUBLISHER");
  let hostname: string;
  try {
    hostname = ownershipHostname(input.websiteUrl);
  } catch (error) {
    return { verified: false, message: error instanceof Error ? error.message : "Invalid website URL." };
  }

  const session = await getSession();
  const challenge = session.pendingWebsiteVerification;
  if (
    !challenge ||
    challenge.userId !== user.id ||
    challenge.hostname !== hostname ||
    challenge.token !== input.token ||
    challenge.expiresAt < Date.now()
  ) {
    return { verified: false, message: "This verification code has expired. Generate a new one and try again." };
  }

  try {
    let verified = false;
    if (input.method === "dns") {
      const records = await resolveTxt(`_linkledger-verification.${hostname}`);
      verified = records.some((record) => record.join("").trim() === challenge.token);
    } else if (input.method === "file") {
      const body = await fetchOwnershipResource(hostname, "/.well-known/linkledger-verification.txt");
      verified = body.trim() === challenge.token;
    } else {
      const html = await fetchOwnershipResource(hostname, "/");
      const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
      verified = tags.some((tag) => {
        const name = /\bname\s*=\s*(["'])(.*?)\1/i.exec(tag)?.[2];
        const content = /\bcontent\s*=\s*(["'])(.*?)\1/i.exec(tag)?.[2];
        return name?.toLowerCase() === "linkledger-verification" && content === challenge.token;
      });
    }

    if (!verified) {
      return { verified: false, message: "We couldn't find the verification code yet. Check the instructions and try again." };
    }

    session.verifiedWebsiteOwnership = {
      userId: user.id,
      hostname,
      method: input.method,
      verifiedAt: Date.now(),
    };
    await session.save();
    return { verified: true, message: "Website ownership verified." };
  } catch {
    return { verified: false, message: "We couldn't check this method right now. Confirm the setup and try again." };
  }
}

export async function createPublisherWebsiteAction(
  _previousState: PublisherActionState | undefined,
  formData: FormData,
): Promise<PublisherActionState> {
  const user = await requireRole("PUBLISHER");
  const result = parseForm(websiteSchema, formData);

  if (!result.success) return fieldErrors(result.error);

  const profileId = await publisherProfileId(user.id);
  let createdWebsiteId: string;

  try {
    const website = await prisma.publisherWebsite.create({
      data: {
        ...result.data,
        publisherProfileId: profileId,
        metricsVerified: false,
        shareSearchConsoleDetails: formData.get("shareSearchConsoleDetails") === "on",
      },
      select: { id: true },
    });
    createdWebsiteId = website.id;
  } catch (error) {
    if (isUniqueConstraint(error)) return { message: "This website has already been submitted." };
    return { message: "We couldn't submit this website. Please try again." };
  }

  redirect(`/publisher/websites/${createdWebsiteId}`);
}

export async function updatePublisherWebsiteAction(
  _previousState: PublisherActionState | undefined,
  formData: FormData,
): Promise<PublisherActionState> {
  const user = await requireRole("PUBLISHER");
  const websiteId = z.string().cuid().safeParse(formData.get("websiteId"));
  const result = parseForm(websiteSchema, formData);

  if (!websiteId.success) return { message: "Website not found." };
  if (!result.success) return fieldErrors(result.error);

  const profileId = await publisherProfileId(user.id);

  try {
    const updated = await prisma.publisherWebsite.updateMany({
      where: { id: websiteId.data, publisherProfileId: profileId },
      data: {
        ...result.data,
        approvalStatus: "PENDING",
        rejectionReason: null,
        reviewedAt: null,
        reviewedById: null,
      },
    });

    if (updated.count !== 1) return { message: "Website not found." };
  } catch (error) {
    if (isUniqueConstraint(error)) return { message: "Another website already uses this URL." };
    return { message: "We couldn't update this website. Please try again." };
  }

  redirect(`/publisher/websites/${websiteId.data}`);
}

export async function saveGoogleSearchConsoleConsentAction(formData: FormData) {
  const user = await requireRole("PUBLISHER");
  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, country: true },
  });
  if (!profile) redirect("/publisher/onboarding");

  const selectedProperties = new Set(
    formData.getAll("propertyUrls")
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean),
  );

  function propertyHost(propertyUrl: string) {
    if (propertyUrl.startsWith("sc-domain:")) {
      return propertyUrl.slice("sc-domain:".length).toLowerCase().replace(/^www\./, "");
    }
    try {
      return new URL(propertyUrl).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      return propertyUrl.toLowerCase().replace(/^www\./, "");
    }
  }

  const existingWebsites = await prisma.publisherWebsite.findMany({
    where: { publisherProfileId: profile.id },
    select: { id: true, websiteUrl: true },
  });

  const selectedHosts = new Set(Array.from(selectedProperties, propertyHost));

  await prisma.$transaction(
    existingWebsites.map((website) =>
      prisma.publisherWebsite.update({
        where: { id: website.id },
        data: { shareSearchConsoleDetails: selectedHosts.has(propertyHost(website.websiteUrl)) },
      }),
    ),
  );

  for (const propertyUrl of selectedProperties) {
    const host = propertyHost(propertyUrl);
    const alreadyExists = existingWebsites.some(
      (website) => propertyHost(website.websiteUrl) === host,
    );
    if (alreadyExists) continue;

    await prisma.publisherWebsite.create({
      data: {
        publisherProfileId: profile.id,
        websiteName: host,
        websiteUrl: `https://${host}`,
        websiteNiche: "General",
        monthlyTraffic: 0,
        websiteLanguage: "English",
        targetAudienceCountry: profile.country,
        websiteDescription: `Verified website imported from Google Search Console: ${host}.`,
        metricsVerified: true,
        shareSearchConsoleDetails: true,
        approvalStatus: "PENDING",
      },
      select: { id: true },
    });
  }

  revalidatePath("/publisher/search-console");
  revalidatePath("/publisher/websites");
  revalidatePath("/publisher/dashboard");
  revalidatePath("/advertiser/dashboard");
  revalidatePath("/advertiser/marketplace");

  try {
    await syncGoogleSearchConsole(profile.id);
  } catch {}

  redirect("/publisher/websites");
}