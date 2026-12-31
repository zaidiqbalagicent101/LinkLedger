import "server-only";

import { randomBytes } from "node:crypto";
import { dashboardForRole, getCurrentUser } from "@/lib/auth";
import { getSession } from "@/lib/session";
import {
  createGoogleAuthorizationUrl,
  getGoogleRedirectUri,
} from "@/lib/google-search-console";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL("/login", request.url));
  if (user.role !== "PUBLISHER") {
    return Response.redirect(new URL(dashboardForRole(user.role), request.url));
  }

  const state = randomBytes(32).toString("base64url");
  const session = await getSession();
  session.googleOAuthState = state;
  session.googleOAuthStartedAt = Date.now();
  const requestUrl = new URL(request.url);
  const redirectUri = getGoogleRedirectUri(requestUrl, request.headers);
  session.googleOAuthReturnOrigin = new URL(redirectUri).origin;
  session.googleOAuthIntent = "connect";
  await session.save();

  return Response.redirect(createGoogleAuthorizationUrl(
    state,
    redirectUri,
  ));
}