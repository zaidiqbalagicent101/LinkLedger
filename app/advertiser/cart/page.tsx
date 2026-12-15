import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShoppingCart,
  ShoppingBag,
  Package,
  CalendarDays,
} from "lucide-react";
import { BuyNowButton } from "@/components/advertiser/BuyNowButton";
import { RemoveFromCartButton } from "@/components/advertiser/CartActions";
import { formatServiceType } from "@/components/publisher/service-options";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserCartPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen w-full bg-[#f3f6f4]"
          aria-busy="true"
        />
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
      createdAt: true,
      publisherService: {
        select: {
          id: true,
          serviceName: true,
          serviceType: true,
          price: true,
          currency: true,
          deliveryTimeDays: true,
          isActive: true,
          archivedAt: true,
          website: {
            select: {
              id: true,
              websiteName: true,
              websiteUrl: true,
              approvalStatus: true,
            },
          },
        },
      },
    },
  });

  const paidOrders = items.length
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
    paidOrders
      .map((order) => order.publisherServiceId)
      .filter((serviceId): serviceId is string => Boolean(serviceId)),
  );

  const availableCount = items.filter(({ publisherService: service }) =>
    service.isActive &&
    !service.archivedAt &&
    service.website.approvalStatus === "APPROVED" &&
    !purchasedServiceIds.has(service.id)
  ).length;

  const purchasedCount = items.filter(({ publisherService: service }) =>
    purchasedServiceIds.has(service.id)
  ).length;

  const totalValue = items.reduce(
    (total, { publisherService: service }) =>
      total + Number(service.price),
    0
  );

  const formatCurrency = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <main className="h-full w-full overflow-y-auto bg-[#f3f6f4] text-[#12211c] antialiased">
      <section className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:px-10">
        {/* Back navigation */}
        <Link
          href="/advertiser/marketplace"
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#5f6f69] transition-colors hover:text-[#0e7a5a]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        {/* Page heading */}
        <div className="mb-6 mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.8px] text-[#12211c] sm:text-[28px]">
              Your cart
            </h1>
            <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#718078]">
              Review your saved publishing services and manage your purchases in one place.
            </p>
          </div>

          <Link
            href="/advertiser/marketplace"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[13px] font-bold text-white shadow-[0_6px_16px_-8px_rgba(14,122,90,0.55)] transition-all hover:bg-[#0a6149]"
          >
            <ShoppingBag size={16} />
            Browse marketplace
          </Link>
        </div>

        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Saved services
              </span>
              <ShoppingCart size={18} className="text-[#0e7a5a]" />
            </div>
            <p className="text-[28px] font-bold tracking-tight tabular-nums text-[#12211c]">
              {items.length}
            </p>
            <p className="mt-1 text-[12px] text-[#82918b]">
              {availableCount} available · {purchasedCount} purchased
            </p>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Cart value
              </span>
              <span className="text-[18px] font-semibold text-[#0e7a5a]">
                $
              </span>
            </div>
            <p className="text-[28px] font-bold tracking-tight tabular-nums text-[#12211c]">
              {formatCurrency(
                totalValue,
                items[0]?.publisherService.currency || "USD"
              )}
            </p>
            <p className="mt-1 text-[12px] text-[#82918b]">
              Combined value of saved services
            </p>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Recently added
              </span>
              <CalendarDays size={18} className="text-[#0e7a5a]" />
            </div>
            <p className="text-[28px] font-bold tracking-tight text-[#12211c]">
              {items[0]
                ? items[0].createdAt.toLocaleDateString("en", {
                    day: "numeric",
                    month: "short",
                  })
                : "—"}
            </p>
            <p className="mt-1 truncate text-[12px] text-[#82918b]">
              {items[0]
                ? items[0].publisherService.serviceName
                : "No services added yet"}
            </p>
          </div>
        </div>

        {/* Cart history */}
        <section>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-[#12211c]">
                Saved services
              </h2>
              <p className="mt-0.5 text-[12px] text-[#82918b]">
                Review service details, availability, delivery time, and pricing.
              </p>
            </div>

            <span className="text-[12px] font-medium text-[#718078]">
              {items.length} {items.length === 1 ? "service" : "services"}
            </span>
          </div>

          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map(({ publisherService: service, createdAt }) => {
                const initial =
                  service.website.websiteName.trim().charAt(0).toUpperCase() || "L";

                const isAvailable =
                  service.isActive &&
                  !service.archivedAt &&
                  service.website.approvalStatus === "APPROVED";

                const isPurchased = purchasedServiceIds.has(service.id);

                return (
                  <article
                    key={service.id}
                    className="group flex flex-col gap-4 rounded-2xl border border-[#e0e7e3] bg-white p-4 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.06)] transition-all hover:border-[#c5d9ce] hover:shadow-[0_8px_24px_-12px_rgba(14,122,90,0.18)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5"
                  >
                    {/* Service details */}
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a]">
                        {initial}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[14px] font-bold tracking-[-0.2px] text-[#203d33]">
                            {service.serviceName}
                          </h3>

                          <span className="rounded-full bg-[#edf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#28634d]">
                            {formatServiceType(service.serviceType)}
                          </span>

                          {!isAvailable && (
                            <span className="rounded-full bg-[#fff1f0] px-2.5 py-1 text-[11px] font-semibold text-[#a33d3d]">
                              Unavailable
                            </span>
                          )}

                          {isPurchased && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#edf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#16734e]">
                              <CheckCircle2 size={12} />
                              Purchased
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/advertiser/marketplace/${service.website.id}`}
                          className="mt-1 inline-flex max-w-full items-center gap-1 text-[12px] font-medium text-[#5f6f69] transition-colors hover:text-[#0e7a5a]"
                        >
                          <span className="truncate">
                            {service.website.websiteName}
                          </span>
                          <ArrowRight size={12} className="shrink-0" />
                        </Link>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#82918b]">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={12} />
                            Added{" "}
                            {createdAt.toLocaleDateString("en", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>

                          <span className="inline-flex items-center gap-1">
                            <Package size={12} />
                            {service.deliveryTimeDays} day
                            {service.deliveryTimeDays === 1 ? "" : "s"} delivery
                          </span>
                        </div>

                        {!isAvailable && (
                          <p className="mt-2 text-[11px] font-semibold text-[#a33d3d]" role="status">
                            This service is no longer available.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Price and actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ee] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                      <div className="sm:min-w-[120px] sm:text-right">
                        <p className="text-[11px] font-medium text-[#82918b]">
                          Service price
                        </p>
                        <p className="text-[18px] font-bold tracking-tight tabular-nums text-[#203d33]">
                          {new Intl.NumberFormat("en", {
                            style: "currency",
                            currency: service.currency,
                          }).format(Number(service.price))}
                        </p>
                      </div>

                      {isAvailable && !isPurchased && (
                        <div className="w-[140px]">
                          <BuyNowButton serviceId={service.id} />
                        </div>
                      )}

                      {isPurchased && (
                        <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#f0f7f3] px-3 text-[12px] font-semibold text-[#16734e]">
                          <CheckCircle2 size={14} />
                          Already purchased
                        </span>
                      )}

                      <RemoveFromCartButton serviceId={service.id} />
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Empty state */
            <div className="rounded-2xl border border-dashed border-[#c5d9ce] bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0f7f3] text-[#0e7a5a]">
                <ShoppingCart size={28} strokeWidth={1.5} />
              </div>

              <h3 className="mt-5 text-[18px] font-bold text-[#12211c]">
                Your cart is empty
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-[#718078]">
                Your saved services will appear here. Explore the marketplace
                to compare publishers and find the right service for your needs.
              </p>

              <Link
                href="/advertiser/marketplace"
                className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[13px] font-bold !text-white transition-all hover:bg-[#0a6149]"
              >
                <ShoppingBag size={16} />
                Browse marketplace
              </Link>
            </div>
          )}
        </section>

        {/* Footer */}
        <p className="mt-10 pb-4 text-center text-[11px] text-[#a0aaa5]">
          © {new Date().getFullYear()} LinkLedger
        </p>
      </section>
    </main>
  );
}
