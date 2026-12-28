import Link from "next/link";
import { connection } from "next/server";
import { Bell, Bookmark, Search, ShoppingCart } from "lucide-react";
import { AddToCartButton } from "@/components/advertiser/CartActions";
import { RemoveShortlistedServiceButton } from "@/components/advertiser/ShortlistControls";
import { formatServiceLinkType } from "@/components/publisher/service-options";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdvertiserShortlistPage() {
  await connection();
  const user = await requireRole("ADVERTISER");
  const items = await prisma.advertiserShortlistItem.findMany({
    where: { advertiserId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      publisherService: {
        select: {
          id: true,
          serviceName: true,
          serviceType: true,
          price: true,
          currency: true,
          deliveryTimeDays: true,
          linkType: true,
          maximumLinks: true,
          contentWritingIncluded: true,
          isActive: true,
          archivedAt: true,
          website: {
            select: {
              id: true,
              websiteName: true,
              websiteUrl: true,
              monthlyTraffic: true,
              domainRating: true,
              metricsVerified: true,
              approvalStatus: true,
            },
          },
        },
      },
    },
  });

  const serviceIds = items.map(({ publisherService }) => publisherService.id);
  const [cartItems, paidOrders] = await Promise.all([
    serviceIds.length
      ? prisma.advertiserCartItem.findMany({
          where: { advertiserId: user.id, publisherServiceId: { in: serviceIds } },
          select: { publisherServiceId: true },
        })
      : [],
    serviceIds.length
      ? prisma.order.findMany({
          where: { advertiserId: user.id, paymentStatus: "PAID", publisherServiceId: { in: serviceIds } },
          select: { publisherServiceId: true },
        })
      : [],
  ]);
  const cartServiceIds = new Set(cartItems.map((item) => item.publisherServiceId));
  const purchasedServiceIds = new Set(paidOrders.map((order) => order.publisherServiceId));
  const services = items.slice(0, 4).map(({ publisherService }) => publisherService);
  const formatPrice = (amount: number, currency: string, digits = 2) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);

  return (
    <main className="min-h-full bg-[#f3f6f4] px-4 py-6 text-[#12211c] sm:px-6 lg:px-8 lg:py-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.7px]">Shortlist</h1>
          <p className="mt-1 text-[13px] text-[#718078]">Saved to your account, so it is the same on every device.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/advertiser/marketplace" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-4 text-[12px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">
            Find more websites
          </Link>
          <Link href="/advertiser/cart" aria-label="Shopping cart" title="Shopping cart" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]">
            <ShoppingCart size={17} />
          </Link>
          <Link href="/advertiser/notifications" aria-label="Notifications" title="Notifications" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]">
            <Bell size={17} />
          </Link>
        </div>
      </header>

      {services.length > 0 ? (
        <>
          <div className="mt-6 overflow-x-auto rounded-xl border border-[#dfe7e2] bg-white">
            <table className="w-full min-w-[900px] table-fixed border-collapse text-left text-[12px]">
              <colgroup>
                <col className="w-[19%]" />
                {services.map((service) => <col key={service.id} style={{ width: `${81 / services.length}%` }} />)}
              </colgroup>
              <thead>
                <tr className="h-10 bg-[#f3f7f4] text-[11px] font-semibold text-[#53665d]">
                  <th scope="col" className="px-4"><span className="sr-only">Comparison</span></th>
                  {services.map((service) => (
                    <th key={service.id} scope="col" className="px-3 text-center">
                        <div className="relative min-w-0 text-left">
                          <Link href={`/advertiser/marketplace/${service.website.id}`} className="block truncate pr-8 hover:text-[#0e7a5a]">
                          {service.website.websiteName}
                        </Link>
                          <div className="absolute right-0 top-1/2 -translate-y-1/2">
                            <RemoveShortlistedServiceButton serviceId={service.id} compact />
                          </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <ComparisonRow label="Service" services={services.map((service) => service.serviceName)} />
                <ComparisonRow label="Price" services={services.map((service) => formatPrice(Number(service.price), service.currency))} strong />
                <ComparisonRow label="Monthly visits" services={services.map((service) => service.website.monthlyTraffic.toLocaleString("en"))} />
                <ComparisonRow label="Price per 1,000 visits" services={services.map((service) => formatPrice(Number(service.price) * 1000 / Math.max(service.website.monthlyTraffic, 1), service.currency))} />
                <ComparisonRow label="Domain rating" services={services.map((service) => service.website.domainRating?.toString() ?? "—")} />
                <ComparisonRow label="Links" services={services.map((service) => `${service.maximumLinks ?? "As agreed"} ${formatServiceLinkType(service.linkType).toLowerCase()}`)} />
                <ComparisonRow label="Delivery" services={services.map((service) => `${service.deliveryTimeDays} days`)} />
                <ComparisonRow label="Writing" services={services.map((service) => service.contentWritingIncluded ? "Included" : "You supply it")} />
                <tr className="border-t border-[#edf1ee]">
                  <th scope="row" className="px-4 py-3.5 font-medium text-[#364741]">Numbers</th>
                  {services.map((service) => (
                    <td key={service.id} className="px-3 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${service.website.metricsVerified ? "bg-[#e3f3e9] text-[#14704d]" : "bg-[#edf0ef] text-[#60716a]"}`}>
                        {service.website.metricsVerified ? "Verified" : "Publisher reported"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr className="border-t border-[#edf1ee]">
                  <th scope="row" className="px-4 py-3.5"><span className="sr-only">Actions</span></th>
                  {services.map((service) => {
                    const available = service.isActive && !service.archivedAt && service.website.approvalStatus === "APPROVED";
                    return (
                      <td key={service.id} className="px-3 py-3 text-center">
                        {available ? (
                          <div className="mx-auto max-w-[140px]">
                            <AddToCartButton serviceId={service.id} alreadyInCart={cartServiceIds.has(service.id)} alreadyPurchased={purchasedServiceIds.has(service.id)} />
                          </div>
                        ) : <span className="text-[11px] font-medium text-[#b42318]">Unavailable</span>}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[11px] text-[#718078]">Compare up to 4 services. Remove one to add another.</p>
        </>
      ) : (
        <section className="mt-8 flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-[#e6f2eb] text-[#0e7a5a]"><Bookmark size={21} /></span>
          <h2 className="mt-4 text-[16px] font-bold text-[#20372d]">Your shortlist is empty</h2>
          <p className="mt-1 max-w-sm text-[12px] leading-5 text-[#718078]">Save services from a publisher&apos;s marketplace page to compare them here.</p>
          <Link href="/advertiser/marketplace" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[12px] font-semibold text-white hover:bg-[#0a6149]"><Search size={14} /> Find more websites</Link>
        </section>
      )}
    </main>
  );
}

function ComparisonRow({
  label,
  services,
  strong = false,
}: {
  label: string;
  services: string[];
  strong?: boolean;
}) {
  return (
    <tr className="border-t border-[#edf1ee]">
      <th scope="row" className="px-4 py-3.5 font-medium text-[#364741]">{label}</th>
      {services.map((value, index) => (
        <td key={`${label}-${index}`} className={`px-3 py-3.5 text-[#182923] ${strong ? "font-bold tabular-nums" : ""}`}>
          {value}
        </td>
      ))}
    </tr>
  );
}
