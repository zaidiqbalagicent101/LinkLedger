
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  BriefcaseBusiness,
  PackageOpen,
} from "lucide-react";
import { notFound } from "next/navigation";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatServiceType } from "@/components/publisher/service-options";
import { PublisherServiceControls } from "@/components/publisher/PublisherServiceControls";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";

type WebsiteServicesPageProps = {
  params: Promise<{ websiteId: string }>;
};

export default async function WebsiteServicesPage({
  params,
}: WebsiteServicesPageProps) {
  await connection();

  const user = await requirePublisherProfile();
  const { websiteId } = await params;

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: websiteId,
      publisherProfile: { userId: user.id },
    },
    select: {
      id: true,
      websiteName: true,
    },
  });

  if (!website) notFound();

  const services = await prisma.publisherService.findMany({
    where: { publisherWebsiteId: website.id },
    orderBy: [
      { serviceType: "asc" },
      { serviceName: "asc" },
      { createdAt: "desc" },
    ],
  });

  const addServiceUrl = `/publisher/websites/${website.id}/services/add`;
  const websiteUrl = `/publisher/websites/${website.id}`;

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">

      {/* Header */}
      {/* <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white/90 backdrop-blur-xl">
        <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0e7a5a] text-lg font-bold text-white shadow-[0_4px_12px_-4px_rgba(14,122,90,0.4)] transition-colors group-hover:bg-[#0a6149]">
              L
            </span>

            <span className="text-[19px] font-extrabold tracking-[-0.7px] text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#dcebe2] bg-white px-3 py-1.5 lg:flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                <span className="relative inline-flex size-2 rounded-full bg-[#0e7a5a]" />
              </span>

              <span className="text-[12px] font-medium text-[#0a6149]">
                Publisher workspace
              </span>
            </div>

            <PublisherAccountMenu />
          </div>
        </div>
      </header> */}

      {/* Main Content */}
      <section className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-none">

          {/* Page Heading */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <Link
                href={websiteUrl}
                className="mb-3 inline-flex items-center gap-2 text-[13px] font-medium text-[#82918b] transition-colors hover:text-[#0e7a5a]"
              >
                <ArrowLeft size={15} />
                Website details
              </Link>

              <div className="mb-2 flex items-center gap-2 text-[12px] font-medium text-[#0e7a5a]">
                <BriefcaseBusiness size={15} />
                Publisher workspace
              </div>

              <h1 className="break-words text-[26px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                Services &amp; pricing
              </h1>

              <p className="mt-1 text-[13px] leading-5 text-[#6b7c75]">
                Manage your services, pricing and publishing offers for{" "}
                <span className="font-semibold text-[#40584e]">
                  {website.websiteName}
                </span>
                .
              </p>
            </div>

            <Link
              href={addServiceUrl}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[14px] font-semibold !text-white transition-colors hover:bg-[#0a6149] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]"
            >
              <Plus size={17} />
              Add service
            </Link>
          </div>

          {/* Service Summary */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e0e7e3] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
            <div>
              <p className="text-[14px] font-semibold text-[#12211c]">
                Your service listings
              </p>
              <p className="mt-1 text-[13px] text-[#6b7c75]">
                Manage your offers, pricing and availability.
              </p>
            </div>

            <span className="rounded-lg border border-[#dcebe3] bg-[#eaf5ef] px-3 py-1.5 text-[13px] font-semibold text-[#0a6149] tabular-nums">
              {services.length}{" "}
              {services.length === 1 ? "service" : "services"}
            </span>
          </div>

          {/* Services List */}
          {services.length > 0 ? (
            <div className="w-full overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
              {services.map((service) => {
                const status = service.archivedAt
                  ? "Archived"
                  : service.isActive
                    ? "Active"
                    : "Inactive";

                const statusStyle =
                  status === "Active"
                    ? "border-[#dcebe3] bg-[#eaf5ef] text-[#0a6149]"
                    : status === "Inactive"
                      ? "border-[#e5eae8] bg-[#f6f8f7] text-[#65726d]"
                      : "border-[#f0dfc9] bg-[#fff5e9] text-[#895b27]";

                return (
                  <article
                    key={service.id}
                    className="flex flex-col gap-5 border-b border-[#edf0ee] p-5 last:border-b-0 transition-colors hover:bg-[#fcfdfc] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
                  >
                    {/* Service Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`${websiteUrl}/services/${service.id}`}
                          className="break-words text-[16px] font-semibold text-[#12211c] transition-colors hover:text-[#0e7a5a]"
                        >
                          {service.serviceName}
                        </Link>

                        <span className="rounded-md border border-[#e5eae8] bg-[#f6f8f7] px-2.5 py-1 text-[12px] font-semibold text-[#52615b]">
                          {formatServiceType(service.serviceType)}
                        </span>

                        <span
                          className={`rounded-md border px-2.5 py-1 text-[12px] font-semibold ${statusStyle}`}
                        >
                          {status}
                        </span>
                      </div>

                      <p className="mt-2 text-[13px] leading-6 text-[#78847e]">
                        {service.deliveryTimeDays} day
                        {service.deliveryTimeDays === 1 ? "" : "s"} delivery
                        {service.maximumLinks
                          ? ` · Up to ${service.maximumLinks} links`
                          : ""}
                      </p>
                    </div>

                    {/* Price and Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                      <strong className="text-[20px] font-bold tabular-nums text-[#12211c]">
                        {new Intl.NumberFormat("en", {
                          style: "currency",
                          currency: service.currency,
                        }).format(Number(service.price))}
                      </strong>

                      {!service.archivedAt && (
                        <PublisherServiceControls
                          websiteId={website.id}
                          serviceId={service.id}
                          isActive={service.isActive}
                        />
                      )}

                      {service.archivedAt && (
                        <span className="text-[13px] text-[#78847e]">
                          Archived {service.archivedAt.toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Empty State */
            <div className="flex min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd7cf] bg-white px-6 py-10 text-center">
              <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-[#e7f4ed] text-[#0e7a5a]">
                <PackageOpen size={27} strokeWidth={1.7} />
              </div>

              <h2 className="text-[20px] font-bold tracking-tight text-[#12211c]">
                No services listed yet
              </h2>

              <p className="mt-2 max-w-[440px] text-[14px] leading-6 text-[#78847e]">
                Add a named service with its price and publishing terms.
                You can list more than one offer for each service type.
              </p>

              <Link
                href={addServiceUrl}
                className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[14px] font-semibold !text-white transition-colors hover:bg-[#0a6149]"
              >
                <Plus size={17} />
                Add your first service
              </Link>
            </div>
          )}

          {/* Back Link */}
          {/* <Link
            href={websiteUrl}
            className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[#5f6f69] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={15} />
            Back to website
          </Link> */}

          {/* Footer */}
          <footer className="mt-8 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[#8a9791]">
              © 2026 LinkLedger. All rights reserved.
            </p>

            {/* <Link
              href={websiteUrl}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#82918b] transition-colors hover:text-[#0e7a5a]"
            >
              Website details
              <ArrowRight size={13} />
            </Link> */}
          </footer>
        </div>
      </section>
    </main>
  );
}
