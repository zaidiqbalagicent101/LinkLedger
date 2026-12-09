import "server-only";

import { isValid } from "i18n-iso-countries";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrencyMinorUnitExponent } from "@/lib/money";
import { getAppBaseUrl, getStripeClient } from "@/lib/stripe";

export { publisherCountryCode } from "@/lib/country-code";

export function getStripeConnectPlatformCountry() {
  const country = process.env.STRIPE_CONNECT_PLATFORM_COUNTRY?.trim().toUpperCase();
  if (!country || !isValid(country) || country.length !== 2) {
    throw new Error("STRIPE_CONNECT_PLATFORM_COUNTRY must be a supported ISO alpha-2 country code.");
  }
  return country;
}

export function getMinimumWithdrawalAmount(currency: string) {
  const configuredAmount = process.env.PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT?.trim();
  if (!configuredAmount || !/^\d+(?:\.\d+)?$/.test(configuredAmount)) {
    throw new Error("PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT must be configured as a positive amount.");
  }

  const exponent = getCurrencyMinorUnitExponent(currency);
  const amount = new Prisma.Decimal(configuredAmount);
  const minorAmount = amount.mul(new Prisma.Decimal(10).pow(exponent));
  if (!amount.gt(0) || !minorAmount.isInteger() || !Number.isSafeInteger(Number(minorAmount.toFixed(0)))) {
    throw new Error("PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT has unsupported precision for this currency.");
  }
  return amount;
}

export function toMinorUnitsExact(amount: Prisma.Decimal, currency: string) {
  const exponent = getCurrencyMinorUnitExponent(currency);
  const minorAmount = amount.mul(new Prisma.Decimal(10).pow(exponent));
  if (!minorAmount.isInteger()) {
    throw new Error("Amount has unsupported precision for this currency.");
  }
  const result = Number(minorAmount.toFixed(0));
  if (!Number.isSafeInteger(result) || result <= 0) {
    throw new Error("Amount must be greater than zero and within Stripe's supported range.");
  }
  return result;
}

export async function assertStripePayoutCurrencySupported(country: string, currency: string) {
  const countrySpec = await getStripeClient().countrySpecs.retrieve(country);
  const supportedCountries = countrySpec.supported_bank_account_currencies[currency.toLowerCase()] ?? [];
  if (!supportedCountries.some((supportedCountry) => supportedCountry.toUpperCase() === country)) {
    throw new Error(`${currency} bank payouts are not supported for Stripe accounts in ${country}.`);
  }
}

export async function createStripeOnboardingLink(stripeAccountId: string, currency: string) {
  const baseUrl = getAppBaseUrl();
  return getStripeClient().v2.core.accountLinks.create({
    account: stripeAccountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        collection_options: { fields: "eventually_due" },
        refresh_url: `${baseUrl}/api/publisher/stripe/connect/refresh?currency=${encodeURIComponent(currency)}`,
        return_url: `${baseUrl}/publisher/wallet?connect=return`,
      },
    },
  });
}

export async function syncStripeConnectedAccount(publisherId: string, stripeAccountId: string) {
  const storedAccount = await prisma.stripeAccount.findFirst({
    where: { publisherId, stripeAccountId },
    select: { id: true },
  });
  if (!storedAccount) throw new Error("Connected Stripe account does not belong to this publisher.");

  const account = await getStripeClient().accounts.retrieve(stripeAccountId);
  const stripeTransfersEnabled = account.capabilities?.transfers === "active";
  let manualPayoutsEnabled = false;

  if (account.details_submitted && account.payouts_enabled) {
    try {
      await getStripeClient().balanceSettings.update(
        { payments: { payouts: { schedule: { interval: "manual" } } } },
        { stripeAccount: stripeAccountId },
      );
      manualPayoutsEnabled = true;
    } catch (error) {
      console.error("stripe_connect_manual_payout_schedule_failed", {
        stripeAccountId,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  const updated = await prisma.stripeAccount.update({
    where: { publisherId },
    data: {
      country: account.country?.toUpperCase() ?? null,
      defaultCurrency: account.default_currency?.toUpperCase() ?? null,
      onboardingCompleted: account.details_submitted,
      detailsSubmitted: account.details_submitted,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      stripeTransfersEnabled,
      manualPayoutsEnabled,
    },
    select: {
      stripeAccountId: true,
      country: true,
      defaultCurrency: true,
      onboardingCompleted: true,
      detailsSubmitted: true,
      chargesEnabled: true,
      payoutsEnabled: true,
      stripeTransfersEnabled: true,
      manualPayoutsEnabled: true,
    },
  });

  return updated;
}