import { redirect } from "next/navigation";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createStripeOnboardingLink } from "@/lib/stripe-connect";

export async function GET(request: Request) {
  const publisher = await requirePublisherProfile();
  const currency = new URL(request.url).searchParams.get("currency")?.toUpperCase();
  if (!currency || !/^[A-Z]{3}$/.test(currency)) {
    redirect("/publisher/wallet?connect=refresh-error");
  }

  const account = await prisma.stripeAccount.findUnique({
    where: { publisherId: publisher.id },
    select: { stripeAccountId: true, defaultCurrency: true },
  });
  if (!account || account.defaultCurrency !== currency) {
    redirect("/publisher/wallet?connect=refresh-error");
  }

  try {
    const accountLink = await createStripeOnboardingLink(account.stripeAccountId, currency);
    redirect(accountLink.url);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    redirect("/publisher/wallet?connect=refresh-error");
  }
}