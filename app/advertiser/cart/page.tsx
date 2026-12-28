import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  Plus,
  ShoppingCart,
  Bell,
  CheckCircle2,
} from "lucide-react";
import { RemoveFromCartButton } from "@/components/advertiser/CartActions";
import { formatServiceLinkType } from "@/components/publisher/service-options";
// import { AdvertiserAccountMenu } from "@/components/advertiser/AdvertiserAccountMenu";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserCartPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f1f7f3]" aria-busy="true" />
      }
    >
      <AdvertiserCartContent />
    </Suspense>
  );
}

async function AdvertiserCartContent() {
  const user = await requireRole("ADVERTISER");

  const items = await prisma.advertiserCartItem.findMany({
    where: { advertiserId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      publisherServiceId: true,
      publisherService: {
        select: {
          id: true,
          serviceName: true,
          price: true,
          currency: true,
          deliveryTimeDays: true,
          linkType: true,
          isActive: true,
          archivedAt: true,
          website: {
            select: {
              id: true,
              websiteName: true,
              approvalStatus: true,
            },
          },
        },
      },
    },
  });

  const purchasedOrders = items.length
    ? await prisma.order.findMany({
        where: {
          advertiserId: user.id,
          paymentStatus: "PAID",
          publisherServiceId: {
            in: items.map((item) => item.publisherServiceId),
          },
        },
        select: { publisherServiceId: true },
      })
    : [];

  const purchasedServiceIds = new Set(
    purchasedOrders
      .map((order) => order.publisherServiceId)
      .filter((id): id is string => Boolean(id)),
  );

  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);

  // Calculate totals separately for each currency.
  const currencyTotals = items.reduce<Record<string, number>>(
    (totals, { publisherService: service }) => {
      totals[service.currency] =
        (totals[service.currency] || 0) + Number(service.price);
      return totals;
    },
    {},
  );

  return (
    <main className="flex min-h-full flex-col bg-[#f1f7f3] text-[#17251f] antialiased">
      <div className="flex w-full flex-1 flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex items-center justify-between">
          <Link
            href="/advertiser/marketplace"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#68776f] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={15} />
            Marketplace
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/advertiser/cart"
              aria-label="Shopping cart"
              className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]"
            >
              <ShoppingCart size={15} />
            </Link>
            <Link
              href="/advertiser/notifications"
              aria-label="Notifications"
              className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]"
            >
              <Bell size={15} />
            </Link>
            {/* <AdvertiserAccountMenu /> */}
          </div>
        </header>

        {/* Page title */}
        <section className="mb-6">
          <h1 className="text-[26px] font-bold tracking-[-0.7px] text-[#17251f]">
            Cart
          </h1>
          <p className="mt-1 text-[13px] text-[#718078]">
            Each service becomes its own order, with its own brief and payment.
          </p>
        </section>

        {/* Cart layout */}
        <div className={`${items.length > 0 ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]" : "flex flex-1"}`}>
          {/* Cart items */}
          <section className={`min-w-0 ${items.length === 0 ? "flex flex-1 items-center justify-center" : ""}`}>
            {items.length > 0 ? (
              <>
                <div className="space-y-3">
                  {items.map(({ publisherService: service }) => {
                    const isAvailable =
                      service.isActive &&
                      !service.archivedAt &&
                      service.website.approvalStatus === "APPROVED";

                    const isPurchased = purchasedServiceIds.has(service.id);

                    const initial =
                      service.website.websiteName
                        .trim()
                        .charAt(0)
                        .toUpperCase() || "L";

                    return (
                      <article
                        key={service.id}
                        className="flex flex-col gap-4 rounded-xl border border-[#dfe7e2] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        {/* Service information */}
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e3f0e9] text-[13px] font-bold text-[#0e7a5a]">
                            {initial}
                          </div>

                          <div className="min-w-0">
                            <h2 className="truncate text-[14px] font-semibold text-[#20372d]">
                              {service.serviceName}
                            </h2>

                            <Link
                              href={`/advertiser/marketplace/${service.website.id}`}
                              className="mt-0.5 block truncate text-[12px] text-[#718078] hover:text-[#0e7a5a]"
                            >
                              {service.website.websiteName},{" "}
                              {service.deliveryTimeDays} days,{" "}
                              {formatServiceLinkType(
                                service.linkType,
                              ).toLowerCase()}
                            </Link>

                            {!isAvailable && (
                              <p className="mt-1 text-[11px] font-medium text-[#b42318]">
                                Service unavailable
                              </p>
                            )}

                            {isPurchased && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#16734e]">
                                <CheckCircle2 size={12} />
                                Already purchased
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Price and actions */}
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#edf1ee] pt-3 sm:border-0 sm:pt-0">
                          <p className="text-[17px] font-bold tabular-nums text-[#17251f] sm:min-w-[100px] sm:text-right">
                            {formatPrice(
                              Number(service.price),
                              service.currency,
                            )}
                          </p>

                          {isAvailable && !isPurchased ? (
                            <Link
                              href={`/advertiser/cart/${service.id}`}
                              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#0e7a5a] px-4 text-[12px] font-semibold !text-white transition-colors hover:bg-[#0a6149]"
                            >
                              Continue to brief
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#dce7e0] bg-[#f6f8f7] px-4 text-[12px] font-semibold text-[#82918b]"
                            >
                              {isPurchased ? "Already purchased" : "Unavailable"}
                            </button>
                          )}

                          <RemoveFromCartButton serviceId={service.id} />
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Add more services */}
                <Link
                  href="/advertiser/marketplace"
                  className="mt-8 inline-flex items-center gap-2 px-4 text-[13px] font-semibold text-[#176b50] transition-colors hover:text-[#0e7a5a]"
                >
                  <Plus size={16} />
                  Add more services
                </Link>
              </>
            ) : (
              <div className="w-full max-w-[520px] px-6 py-12 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]">
                  <ShoppingCart size={25} />
                </div>

                <h2 className="mt-4 text-[17px] font-semibold">
                  Your cart is empty
                </h2>

                <p className="mt-2 text-[13px] text-[#718078]">
                  Add publishing services from the marketplace to get started.
                </p>

                <Link
                  href="/advertiser/marketplace"
                  className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[12px] font-semibold !text-white hover:bg-[#0a6149]"
                >
                  <Plus size={15} />
                  Browse marketplace
                </Link>
              </div>
            )}
          </section>

          {/* Summary sidebar */}
          {items.length > 0 && (
            <aside className="h-fit rounded-xl border border-[#dfe7e2] bg-white p-4 lg:sticky lg:top-5">
              <h2 className="text-[15px] font-bold text-[#17251f]">
                Summary
              </h2>

              <div className="mt-4 space-y-3">
                {items.map(({ publisherService: service }) => (
                  <div
                    key={service.id}
                    className="flex items-start justify-between gap-3 border-b border-[#edf1ee] pb-3"
                  >
                    <p className="min-w-0 text-[12px] text-[#68776f]">
                      {service.serviceName}
                    </p>

                    <p className="shrink-0 text-[12px] font-semibold tabular-nums text-[#17251f]">
                      {formatPrice(
                        Number(service.price),
                        service.currency,
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-3">
                {Object.entries(currencyTotals).map(([currency, total]) => (
                  <div
                    key={currency}
                    className="flex items-center justify-between gap-3"
                  >
                    <p className="text-[12px] font-medium text-[#68776f]">
                      {Object.keys(currencyTotals).length === 1
                        ? `Total for ${items.length} ${items.length === 1 ? "service" : "services"}`
                        : `Total (${currency})`}
                    </p>

                    <p className="text-[14px] font-bold tabular-nums text-[#17251f]">
                      {formatPrice(total, currency)}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-[12px] leading-5 text-[#718078]">
                Prices are held when you pay, not while they sit in your cart.
              </p>
            </aside>
          )}
        </div>
      </div>
    </main>
  );
}
