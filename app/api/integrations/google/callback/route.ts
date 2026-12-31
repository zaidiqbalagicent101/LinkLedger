import "server-only";

import { randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  encryptGoogleRefreshToken,
  exchangeGoogleAuthorizationCode,
  getGoogleAccount,
  getGoogleRedirectUri,
  syncGoogleSearchConsole,
} from "@/lib/google-search-console";
import { getSession } from "@/lib/session";

function dashboardUrl(requestUrl: string, result: string, returnOrigin?: string) {
  const callbackUrl = new URL(requestUrl);
  let origin = callbackUrl.origin;
  if (returnOrigin) {
    const candidate = new URL(returnOrigin);
    if (candidate.hostname === callbackUrl.hostname) origin = candidate.origin;
  }
  const url = new URL("/publisher/dashboard", origin);
  url.searchParams.set("searchConsole", result);
  return url;
}

function loginUrl(requestUrl: string, notice: string) {
  const url = new URL("/login", requestUrl);
  url.searchParams.set("notice", notice);
  return url;
}

function registrationUrl(requestUrl: string, role: "ADVERTISER" | "PUBLISHER" | undefined, notice: string) {
  const url = new URL(role === "PUBLISHER" ? "/register/publisher" : "/register/advertiser", requestUrl);
  url.searchParams.set("notice", notice);
  return url;
}

function syncStatus(result: { availableProperties: number; matchedWebsites: number }) {
  return result.availableProperties === 0
    ? "no-properties"
    : result.matchedWebsites === 0
      ? "no-matches"
      : "connected";
}

function searchConsoleReviewUrl(requestUrl: string, status: string) {
  const url = new URL("/publisher/search-console", requestUrl);
  url.searchParams.set("status", status);
  return url;
}

export async function GET(incomingRequest: Request) {
  const incomingUrl = new URL(incomingRequest.url);
  const redirectUri = getGoogleRedirectUri(incomingUrl, incomingRequest.headers);
  const requestUrl = new URL(
    `${incomingUrl.pathname}${incomingUrl.search}`,
    new URL(redirectUri).origin,
  );
  const request = new Request(requestUrl, {
    headers: incomingRequest.headers,
    method: incomingRequest.method,
  });
  const session = await getSession();
  const expectedState = session.googleOAuthState;
  const state = requestUrl.searchParams.get("state");
  const startedAt = session.googleOAuthStartedAt;
  const returnOrigin = session.googleOAuthReturnOrigin;
  const intent = session.googleOAuthIntent ?? "connect";
  const oauthRole = session.googleOAuthRole;
  delete session.googleOAuthState;
  delete session.googleOAuthStartedAt;
  delete session.googleOAuthReturnOrigin;
  delete session.googleOAuthIntent;
  delete session.googleOAuthRole;
  await session.save();

  const stateMatches = Boolean(expectedState && state && expectedState.length === state.length
    && timingSafeEqual(Buffer.from(expectedState), Buffer.from(state)));
  if (!stateMatches || !startedAt || Date.now() - startedAt > 10 * 60 * 1000) {
    if (intent === "signin") {
      return Response.redirect(loginUrl(request.url, "Google sign-in expired. Please try again."));
    }
    if (intent === "signup") {
      return Response.redirect(registrationUrl(request.url, oauthRole, "Google sign-up expired. Please try again."));
    }
    return Response.redirect(dashboardUrl(request.url, "invalid-state", returnOrigin));
  }

  if (requestUrl.searchParams.has("error")) {
    if (intent === "signin") {
      return Response.redirect(loginUrl(request.url, "Google sign-in was cancelled."));
    }
    if (intent === "signup") {
      return Response.redirect(registrationUrl(request.url, oauthRole, "Google sign-up was cancelled."));
    }
    return Response.redirect(dashboardUrl(request.url, "cancelled", returnOrigin));
  }

  const code = requestUrl.searchParams.get("code");
  const isOAuthAuthentication = intent === "signin" || intent === "signup";
  if (isOAuthAuthentication) {
    if (!code) {
      if (intent === "signup") {
        return Response.redirect(registrationUrl(request.url, oauthRole, "Google sign-up could not be completed. Please try again."));
      }
      return Response.redirect(loginUrl(request.url, "Google sign-in could not be completed. Please try again."));
    }

    try {
      const token = await exchangeGoogleAuthorizationCode(
        code,
        redirectUri,
      );
      const googleAccount = await getGoogleAccount(token.access_token!);
      const email = googleAccount.email?.trim().toLowerCase();
      if (!email || !googleAccount.email_verified) {
        if (intent === "signup") {
          return Response.redirect(registrationUrl(request.url, oauthRole, "Google could not verify your email address."));
        }
        return Response.redirect(loginUrl(request.url, "Google could not verify your email address."));
      }

      let user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, fullName: true, role: true, status: true },
      });
      if (!user && intent === "signup") {
        const role = oauthRole ?? "ADVERTISER";
        const randomPassword = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
        const fullName = googleAccount.name?.trim().slice(0, 191)
          || email.split("@")[0].replace(/[._-]+/g, " ").slice(0, 191);
        user = await prisma.user.create({
          data: {
            fullName,
            email,
            password: randomPassword,
            role,
            status: "ACTIVE",
            country: "Not specified",
          },
          select: { id: true, fullName: true, role: true, status: true },
        });
      }
      if (!user) {
        return Response.redirect(loginUrl(request.url, "No LinkLedger account uses this Google email. Create an account first."));
      }
      if (user.status !== "ACTIVE") {
        if (intent === "signup") {
          return Response.redirect(registrationUrl(request.url, oauthRole, "This account is inactive. Contact support for help."));
        }
        return Response.redirect(loginUrl(request.url, "This account is inactive. Contact support for help."));
      }

      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const createdSession = await prisma.$transaction(async (transaction) => {
        if (session.sessionId) {
          await transaction.session.deleteMany({ where: { id: session.sessionId } });
        }
        const newSession = await transaction.session.create({
          data: { userId: user.id, expiresAt },
          select: { id: true },
        });
        await transaction.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
          select: { id: true },
        });
        return newSession;
      });
      session.sessionId = createdSession.id;

      if (user.role !== "PUBLISHER") {
        await session.save();
        return Response.redirect(new URL(
          user.role === "ADMIN" ? "/admin/dashboard" : "/advertiser/dashboard",
          request.url,
        ));
      }

      if (intent === "signin") {
        await session.save();
        return Response.redirect(new URL("/publisher/dashboard", request.url));
      }

      const profile = await prisma.publisherProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, publisherName: true, country: true, description: true },
      });
      if (!profile || !profile.publisherName.trim() || !profile.country.trim() || !profile.description.trim()) {
        if (token.refresh_token) {
          session.pendingGoogleSearchConsoleRefreshToken = encryptGoogleRefreshToken(token.refresh_token);
        }
        await session.save();
        return Response.redirect(new URL("/publisher/dashboard", request.url));
      }

      const existing = await prisma.googleSearchConsoleIntegration.findUnique({
        where: { publisherProfileId: profile.id },
        select: { encryptedRefreshToken: true },
      });
      const encryptedRefreshToken = token.refresh_token
        ? encryptGoogleRefreshToken(token.refresh_token)
        : existing?.encryptedRefreshToken;
      if (!encryptedRefreshToken) {
        await session.save();
        return Response.redirect(dashboardUrl(request.url, "permission-required", returnOrigin));
      }

      await prisma.googleSearchConsoleIntegration.upsert({
        where: { publisherProfileId: profile.id },
        create: {
          publisherProfileId: profile.id,
          encryptedRefreshToken,
          googleAccountEmail: googleAccount.email_verified ? googleAccount.email : null,
          googleAccountName: googleAccount.name?.trim() || null,
          discoveredProperties: [],
          connectedAt: new Date(),
        },
        update: {
          encryptedRefreshToken,
          googleAccountEmail: googleAccount.email_verified ? googleAccount.email : null,
          googleAccountName: googleAccount.name?.trim() || null,
          connectedAt: new Date(),
        },
      });
      await session.save();

      try {
        const result = await syncGoogleSearchConsole(profile.id);
        return Response.redirect(searchConsoleReviewUrl(request.url, syncStatus(result)));
      } catch {
        return Response.redirect(dashboardUrl(request.url, "sync-failed", returnOrigin));
      }
    } catch {
      if (intent === "signup") {
        return Response.redirect(registrationUrl(request.url, oauthRole, "Google sign-up could not be completed. Please try again."));
      }
      return Response.redirect(loginUrl(request.url, "Google sign-in could not be completed. Please try again."));
    }
  }

  const user = await getCurrentUser();
  if (!user || user.role !== "PUBLISHER") {
    return Response.redirect(new URL("/login", request.url));
  }
  if (!code) return Response.redirect(dashboardUrl(request.url, "failed", returnOrigin));

  try {
    const profile = await prisma.publisherProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) return Response.redirect(new URL("/publisher/dashboard", request.url));

    const token = await exchangeGoogleAuthorizationCode(
      code,
      redirectUri,
    );
    const existing = await prisma.googleSearchConsoleIntegration.findUnique({
      where: { publisherProfileId: profile.id },
      select: { encryptedRefreshToken: true },
    });
    const encryptedRefreshToken = token.refresh_token
      ? encryptGoogleRefreshToken(token.refresh_token)
      : existing?.encryptedRefreshToken;
    if (!encryptedRefreshToken) {
      return Response.redirect(dashboardUrl(request.url, "failed", returnOrigin));
    }

    await prisma.googleSearchConsoleIntegration.upsert({
      where: { publisherProfileId: profile.id },
      create: {
        publisherProfileId: profile.id,
        encryptedRefreshToken,
        googleAccountEmail: null,
        googleAccountName: null,
        discoveredProperties: [],
        connectedAt: new Date(),
      },
      update: {
        encryptedRefreshToken,
        connectedAt: new Date(),
      },
    });

    try {
      const syncResult = await syncGoogleSearchConsole(profile.id);
      return Response.redirect(searchConsoleReviewUrl(request.url, syncStatus(syncResult)));
    } catch {
      return Response.redirect(dashboardUrl(request.url, "sync-failed", returnOrigin));
    }
  } catch {
    return Response.redirect(dashboardUrl(request.url, "failed", returnOrigin));
  }
}