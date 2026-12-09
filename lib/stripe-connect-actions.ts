"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePublisherProfile } from "@/lib/auth";
import { getStripeClient } from "@/lib/stripe";
import {
  assertStripePayoutCurrencySupported,
  createStripeOnboardingLink,
  getStripeConnectPlatformCountry,
  publisherCountryCode,
  syncStripeConnectedAccount,
} from "@/lib/stripe-connect";

export type StripeConnectActionState = {
  message?: string;
};

const currencySchema = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/);

function safeErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Stripe setup could not be completed.";
}

export async function startStripeOnboardingAction(
  _previousState: StripeConnectActionState | undefined,
  formData: FormData,
): Promise<StripeConnectActionState> {
  const publisher = await requirePublisherProfile();
  const currencyResult = currencySchema.safeParse(formData.get("currency"));
  if (!currencyResult.success) return { message: "Choose a valid wallet currency." };

  const [profile, wallet, existingAccount] = await Promise.all([
    prisma.publisherProfile.findUnique({
      where: { userId: publisher.id },
      select: { publisherName: true, country: true },
    }),
    prisma.publisherWallet.findUnique({
      where: {
        publisherId_currency: {
          publisherId: publisher.id,
          currency: currencyResult.data,
        },
      },
      select: { id: true },
    }),
    prisma.stripeAccount.findUnique({
      where: { publisherId: publisher.id },
      select: {
        stripeAccountId: true,
        country: true,
        defaultCurrency: true,
      },
    }),
  ]);

  if (!profile || !wallet) return { message: "A wallet in this currency was not found." };

  let stripeAccountId = existingAccount?.stripeAccountId;
  try {
    const platformCountry = getStripeConnectPlatformCountry();
    const publisherCountry = publisherCountryCode(profile.country);
    if (publisherCountry !== platformCountry) {
      return {
        message: `Stripe payouts are currently limited to publishers in ${platformCountry}. Your profile country does not match the platform country.`,
      };
    }

    if (existingAccount) {
      if (
        existingAccount.country !== platformCountry ||
        existingAccount.defaultCurrency !== currencyResult.data
      ) {
        return {
          message: `This Stripe account is already set up for ${existingAccount.defaultCurrency ?? "another currency"}.`,
        };
      }
    } else {
      await assertStripePayoutCurrencySupported(platformCountry, currencyResult.data);
      const stripe = getStripeClient();
      const account = await stripe.v2.core.accounts.create(
        {
          contact_email: publisher.email,
          display_name: profile.publisherName,
          dashboard: "express",
          identity: {
            country: platformCountry,
          },
          configuration: {
            recipient: {
              capabilities: {
                stripe_balance: {
                  stripe_transfers: { requested: true },
                },
              },
            },
          },
          defaults: {
            currency: currencyResult.data.toLowerCase(),
            responsibilities: {
              fees_collector: "application",
              losses_collector: "application",
            },
          },
          metadata: { linkledgerPublisherId: publisher.id },
          include: ["configuration.recipient", "identity", "requirements", "defaults"],
        },
        { idempotencyKey: `linkledger-connect-${publisher.id}-${currencyResult.data}` },
      );
      stripeAccountId = account.id;

      await prisma.stripeAccount.create({
        data: {
          publisherId: publisher.id,
          stripeAccountId: account.id,
          country: platformCountry,
          defaultCurrency: currencyResult.data,
        },
      });
    }

    if (!stripeAccountId) return { message: "Stripe did not return a connected account." };

    const accountLink = await createStripeOnboardingLink(stripeAccountId, currencyResult.data);

    redirect(accountLink.url);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("stripe_connect_onboarding_failed", {
      publisherId: publisher.id,
      stripeAccountId,
      error: safeErrorMessage(error),
    });
    return { message: "Stripe onboarding could not be started. Check Stripe Connect country eligibility and try again." };
  }
}

export async function refreshStripeAccountStatusAction() {
  const publisher = await requirePublisherProfile();
  const account = await prisma.stripeAccount.findUnique({
    where: { publisherId: publisher.id },
    select: { stripeAccountId: true },
  });
  if (!account) return;

  try {
    await syncStripeConnectedAccount(publisher.id, account.stripeAccountId);
  } catch (error) {
    console.error("stripe_connect_status_refresh_failed", {
      publisherId: publisher.id,
      error: safeErrorMessage(error),
    });
  }

  revalidatePath("/publisher/wallet");
}