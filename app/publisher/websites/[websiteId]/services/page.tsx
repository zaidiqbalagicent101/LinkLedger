import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Bell, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatServiceLinkType, formatServiceType } from "@/components/publisher/service-options";
import { PublisherServiceControls } from "@/components/publisher/PublisherServiceControls";

type WebsiteServicesPageProps = {
  params: Promise<{ websiteId: string }>;
};

export default function WebsiteServicesPage({
  params,
}: WebsiteServicesPageProps) {
  return (
    <Suspense fallback={<main className="min-h-screen w-full animate-pulse bg-[#f4f8f6]" aria-busy="true" />}>
      <WebsiteServicesContent params={params} />
    </Suspense>
  );
}

async function WebsiteServicesContent({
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
    where: {
      publisherWebsiteId: website.id,
      archivedAt: null,
    },
    orderBy: [
      { serviceType: "asc" },
      { serviceName: "asc" },
      { createdAt: "desc" },
    ],
  });

  const addServiceUrl = `/publisher/websites/${website.id}/services/add`;
  const websiteUrl = `/publisher/websites/${website.id}`;
  const servicesBaseUrl = `/publisher/websites/${website.id}/services`;

  return (
    <main className="h-full min-h-screen w-full bg-[#f4f8f6] text-[#12211c] antialiased">
      <div className="w-full px-5 py-6 sm:px-8 lg:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={websiteUrl}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={14} />
            My websites
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={addServiceUrl}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[13px] font-semibold !text-white transition-colors hover:bg-[#0a6149]"
            >
              <Plus size={16} />
              Add service
            </Link>
            <button
              type="button"
              aria-label="Notifications"
              className="grid size-10 place-items-center rounded-lg border border-[#d5e0da] bg-white text-[#52645d] transition-colors hover:bg-[#eef5f1]"
            >
              <Bell size={17} />
            </button>
          </div>
        </div>

        <div className="mt-2">
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-[#12211c]">
            {website.websiteName} services
          </h1>
          <p className="mt-2 text-[13px] text-[#52645d]">
            Paused services stay hidden from the marketplace. Orders already paid are not affected.
          </p>
        </div>

        {services.length === 0 ? (
          <div className="mt-6 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd7cf] bg-white px-6 text-center">
            <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-[#e7f4ed] text-[#0e7a5a]">
              <Plus size={27} />
            </div>
            <h2 className="text-[20px] font-bold tracking-tight text-[#12211c]">
              No services listed yet
            </h2>
            <p className="mt-2 max-w-[440px] text-[14px] leading-6 text-[#78847e]">
              Add a named service with its price and publishing terms.
            </p>
            <Link
              href={addServiceUrl}
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[14px] font-semibold !text-white transition-colors hover:bg-[#0a6149]"
            >
              <Plus size={17} />
              Add your first service
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[940px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e7ece9] bg-[#fbfcfb]">
                    <th className="px-5 py-3 text-[11px] font-bold text-[#607069]">Service</th>
                    <th className="w-[110px] px-4 py-3 text-[11px] font-bold text-[#607069]">Price</th>
                    <th className="w-[110px] px-4 py-3 text-[11px] font-bold text-[#607069]">Delivery</th>
                    <th className="w-[210px] px-4 py-3 text-[11px] font-bold text-[#607069]">Links</th>
                    <th className="w-[120px] px-4 py-3 text-[11px] font-bold text-[#607069]">Status</th>
                    <th className="w-[170px] px-5 py-3 text-right text-[11px] font-bold text-[#607069]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => {
                    const subtitle = service.contentWritingIncluded
                      ? `${formatServiceType(service.serviceType)}, writing included`
                      : service.serviceType === "GUEST_POST"
                        ? "You supply the article"
                        : formatServiceType(service.serviceType);

                    const links = service.maximumLinks
                      ? `${service.maximumLinks}, ${formatServiceLinkType(service.linkType).toLowerCase()}`
                      : "—";

                    return (
                      <tr
                        key={service.id}
                        className="border-b border-[#edf1ef] last:border-b-0 hover:bg-[#fbfcfb]"
                      >
                        <td className="px-5 py-4 align-middle">
                          <p className="text-[13px] font-bold text-[#25352e]">
                            <Link
                              href={`${servicesBaseUrl}/${service.id}`}
                              className="text-[13px] font-bold text-[#25352e] transition-colors hover:text-[#0e7a5a]"
                            >
                              {service.serviceName}
                            </Link>
                          </p>
                          <p className="mt-1 text-[12px] text-[#78847e]">{subtitle}</p>
                        </td>
                        <td className="px-4 py-4 align-middle text-[13px] font-bold tabular-nums text-[#25352e]">
                          {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: service.currency,
                          }).format(Number(service.price))}
                        </td>
                        <td className="px-4 py-4 align-middle text-[12px] text-[#52645d]">
                          {service.deliveryTimeDays} {service.deliveryTimeDays === 1 ? "day" : "days"}
                        </td>
                        <td className="px-4 py-4 align-middle text-[12px] text-[#52645d]">
                          {links}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <span
                            className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${
                              service.isActive
                                ? "bg-[#e3f3ea] text-[#0e7a5a]"
                                : "bg-[#edf0ee] text-[#617069]"
                            }`}
                          >
                            {service.isActive ? "Active" : "Paused"}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-middle">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`${servicesBaseUrl}/${service.id}/edit`}
                              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d5e0da] bg-white px-4 text-[12px] font-semibold text-[#25352e] transition-colors hover:bg-[#eef5f1]"
                            >
                              Edit
                            </Link>
                            <PublisherServiceControls
                              websiteId={website.id}
                              serviceId={service.id}
                              isActive={service.isActive}
                              variant="status"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
