import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft, Bell, ShoppingCart } from "lucide-react";
import { AdvertiserAccountMenu } from "@/components/advertiser/AdvertiserAccountMenu";
import { MarketplaceOfferForm } from "@/components/advertiser/MarketplaceOfferForm";
import { requireRole } from "@/lib/auth";
import { getCurrencyOptions } from "@/lib/currency-options";
import { prisma } from "@/lib/prisma";

export default async function MarketplaceOfferPage({
  params,
}: {
  params: Promise<{ websiteId: string; serviceId: string }>;
}) {
  await connection();
  await requireRole("ADVERTISER");
  const { websiteId, serviceId } = await params;

  const service = await prisma.publisherService.findFirst({
    where: {
      id: serviceId,
      publisherWebsiteId: websiteId,
      isActive: true,
      archivedAt: null,
      website: { approvalStatus: "APPROVED" },
    },
    select: {
      id: true,
      serviceName: true,
      price: true,
      currency: true,
      deliveryTimeDays: true,
      website: { select: { id: true, websiteName: true } },
    },
  });
  if (!service) notFound();

  const listedPrice = Number(service.price);
  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: service.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <main className="min-h-screen bg-[#f1f7f3] text-[#17251f] antialiased">
      <header className="flex items-center justify-between border-b border-[#e2e9e5] px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href={`/advertiser/marketplace/${websiteId}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#718078] hover:text-[#0e7a5a]"
        >
          <ArrowLeft size={14} />
          {service.website.websiteName}
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/advertiser/cart" aria-label="Shopping cart" className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]">
            <ShoppingCart size={15} />
          </Link>
          <Link href="/advertiser/notifications" aria-label="Notifications" className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]">
            <Bell size={15} />
          </Link>
          <AdvertiserAccountMenu />
        </div>
      </header>

      <div className="w-full px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        <h1 className="text-[24px] font-bold tracking-[-0.5px] sm:text-[28px]">
          Make an offer to {service.website.websiteName}
        </h1>
        <p className="mt-1 text-[12px] text-[#718078]">
          For the {service.serviceName}, listed at {formatPrice(listedPrice)} with {service.deliveryTimeDays}-day delivery.
        </p>

        <MarketplaceOfferForm
          websiteId={websiteId}
          serviceId={service.id}
          serviceName={service.serviceName}
          websiteName={service.website.websiteName}
          listedPrice={listedPrice}
          listedCurrency={service.currency}
          deliveryTimeDays={service.deliveryTimeDays}
          currencyOptions={getCurrencyOptions(service.currency)}
        />
      </div>
    </main>
  );
}