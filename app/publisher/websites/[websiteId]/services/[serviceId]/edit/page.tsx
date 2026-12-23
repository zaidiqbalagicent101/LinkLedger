import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Bell } from "lucide-react";
import { notFound } from "next/navigation";
import { PublisherServiceForm } from "@/components/publisher/PublisherServiceForm";
import { requirePublisherProfile } from "@/lib/auth";
import { getCurrencyOptions } from "@/lib/currency-options";
import { prisma } from "@/lib/prisma";

type EditServicePageProps = {
  params: Promise<{ websiteId: string; serviceId: string }>;
};

export default async function EditPublisherServicePage({
  params,
}: EditServicePageProps) {
  await connection();
  const user = await requirePublisherProfile();
  const { websiteId, serviceId } = await params;

  const service = await prisma.publisherService.findFirst({
    where: {
      id: serviceId,
      publisherWebsiteId: websiteId,
      archivedAt: null,
      website: { publisherProfile: { userId: user.id } },
    },
    include: { website: { select: { websiteName: true } } },
  });

  if (!service) notFound();

  const currencyOptions = getCurrencyOptions(service.currency);

  return (
    <main className="min-h-screen w-full bg-[#f4f8f6] text-[#12211c] antialiased">
      <div className="w-full px-5 py-6 sm:px-8 lg:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/publisher/websites/${websiteId}/services`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={14} />
            Services
          </Link>

          <button
            type="button"
            aria-label="Notifications"
            className="grid size-9 place-items-center rounded-lg border border-[#d5e0da] bg-white text-[#12211c] transition-colors hover:bg-[#eef5f1]"
          >
            <Bell size={16} />
          </button>
        </div>

        <div className="mt-2.5 mb-5">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#12211c]">
            Edit service
          </h1>
          <p className="mt-0.5 text-[13px] text-[#52645d]">
            {service.website.websiteName}
          </p>
        </div>

        <PublisherServiceForm
          websiteId={websiteId}
          websiteName={service.website.websiteName}
          currencyOptions={currencyOptions}
          service={{
            id: service.id,
            serviceName: service.serviceName,
            serviceType: service.serviceType,
            price: service.price.toString(),
            currency: service.currency,
            deliveryTimeDays: service.deliveryTimeDays,
            contentWritingIncluded: service.contentWritingIncluded,
            linkType: service.linkType,
            maximumLinks: service.maximumLinks,
            homepageLinkAvailable: service.homepageLinkAvailable,
            description: service.description,
            publishingGuidelines: service.publishingGuidelines,
            additionalConditions: service.additionalConditions,
            isActive: service.isActive,
          }}
        />
      </div>
    </main>
  );
}
