const GOOGLE_CALLBACK_PATH = "/api/integrations/google/callback";

function getDevelopmentOrigin(requestUrl: URL, headers?: Headers): string {
  const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
  const forwardedHost = headers?.get("x-forwarded-host")
    ?.split(",", 1)[0]
    .trim()
    .toLowerCase();

  if (configuredBaseUrl && forwardedHost) {
    try {
      const appUrl = new URL(configuredBaseUrl);
      if (
        (appUrl.protocol === "https:" || appUrl.protocol === "http:")
        && !appUrl.username
        && !appUrl.password
        && forwardedHost === appUrl.host.toLowerCase()
      ) {
        return appUrl.origin;
      }
    } catch {
      // Ignore invalid development configuration and use the request origin.
    }
  }

  return requestUrl.origin;
}

export function getGoogleRedirectUri(requestUrl: URL, headers?: Headers): string {
  if (process.env.NODE_ENV !== "production") {
    return new URL(GOOGLE_CALLBACK_PATH, getDevelopmentOrigin(requestUrl, headers)).toString();
  }

  const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
  if (!configuredBaseUrl) {
    throw new Error("APP_BASE_URL must be configured for Google OAuth in production.");
  }

  let appUrl: URL;
  try {
    appUrl = new URL(configuredBaseUrl);
  } catch {
    throw new Error("APP_BASE_URL must be an absolute URL for Google OAuth.");
  }

  if (appUrl.protocol !== "https:" || appUrl.username || appUrl.password) {
    throw new Error("APP_BASE_URL must be an HTTPS origin for Google OAuth in production.");
  }

  return new URL(GOOGLE_CALLBACK_PATH, appUrl.origin).toString();
}
