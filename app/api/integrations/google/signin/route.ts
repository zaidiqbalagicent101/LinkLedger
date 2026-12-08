import "server-only";

import { randomBytes } from "node:crypto";
import {
  createGoogleAuthorizationUrl,
  getGoogleRedirectUri,
} from "@/lib/google-search-console";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const state = randomBytes(32).toString("base64url");

  try {
    const authorizationUrl = createGoogleAuthorizationUrl(
      state,
      getGoogleRedirectUri(requestUrl),
    );
    const session = await getSession();
    const requestedRole = requestUrl.searchParams.get("role")?.toUpperCase();
    const role =
      requestedRole === "ADVERTISER" || requestedRole === "PUBLISHER"
        ? requestedRole
        : undefined;
    session.googleOAuthState = state;
    session.googleOAuthStartedAt = Date.now();
    session.googleOAuthReturnOrigin = requestUrl.origin;
    session.googleOAuthIntent = role ? "signup" : "signin";
    session.googleOAuthRole = role;
    await session.save();
    return Response.redirect(authorizationUrl);
  } catch {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "notice",
      "Google sign-in is temporarily unavailable. Use your email and password instead.",
    );
    return Response.redirect(loginUrl);
  }
}