import "server-only";

import Stripe from "stripe";

let stripeClient: Stripe | undefined;

export function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is not configured.");

  stripeClient ??= new Stripe(secretKey, {
    maxNetworkRetries: 2,
    timeout: 20_000,
  });
  return stripeClient;
}

export function getStripeWebhookSecret() {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
  return webhookSecret;
}

export function getStripeConnectWebhookSecret() {
  const webhookSecret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error("STRIPE_CONNECT_WEBHOOK_SECRET is not configured.");
  return webhookSecret;
}

export function getStripeConnectAccountWebhookSecret() {
  const webhookSecret = process.env.STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error("STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET is not configured.");
  return webhookSecret;
}

export function getAppBaseUrl(requestOrigin?: string | null) {
  let localRequestOrigin: string | null = null;
  if (process.env.NODE_ENV !== "production" && requestOrigin) {
    try {
      const requestUrl = new URL(requestOrigin);
      if (["localhost", "127.0.0.1", "[::1]"].includes(requestUrl.hostname)) {
        localRequestOrigin = requestUrl.origin;
      }
    } catch {
      // Ignore invalid origins.
    }
  }

  const configuredUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (!configuredUrl) {
    if (process.env.NODE_ENV !== "production") return localRequestOrigin ?? "http://localhost:3000";
    throw new Error("APP_BASE_URL must be configured for Stripe Checkout.");
  }

  const url = new URL(configuredUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("APP_BASE_URL must use HTTPS outside localhost.");
  }

  if (requestOrigin) {
    try {
      const requestUrl = new URL(requestOrigin);
      if (requestUrl.origin === url.origin || requestUrl.origin === localRequestOrigin) {
        return requestUrl.origin;
      }
    } catch {
      // Ignore invalid or untrusted origins and use the configured app URL.
    }
  }

  return url.origin;
}