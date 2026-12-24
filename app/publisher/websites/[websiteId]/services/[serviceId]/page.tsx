import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle, ArrowLeft, Bell, CheckCircle2, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";

import { PublisherServiceControls } from "@/components/publisher/PublisherServiceControls";
import { formatServiceType } from "@/components/publisher/service-options";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ServiceDetailsPageProps = {
  params: Promise<{ websiteId: string; serviceId: string }>;
};

export default async function PublisherServiceDetailsPage({
  params,
}: ServiceDetailsPageProps) {
  await connection();

  const user = await requirePublisherProfile();
  const { websiteId, serviceId } = await params;

  const service = await prisma.publisherService.findFirst({
    where: {
      id: serviceId,
      publisherWebsiteId: websiteId,
      website: {
        publisherProfile: {
          userId: user.id,
        },
      },
    },
    include: {
      website: {
        select: {
          websiteName: true,
          websiteUrl: true,
          approvalStatus: true,
        },
      },
    },
  });

  if (!service) notFound();

  const archived = service.archivedAt !== null;
  const approvalPending = service.website.approvalStatus === "PENDING";
  const websiteRejected = service.website.approvalStatus === "REJECTED";
  const websiteApproved = service.website.approvalStatus === "APPROVED";

  const price = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: service.currency,
  }).format(Number(service.price));

  const statusLabel = archived
    ? "Archived"
    : approvalPending
      ? "Awaiting admin approval"
      : websiteRejected
        ? "Website not approved"
    : service.isActive && websiteApproved
      ? "Active"
      : "Paused";

  const statusBadgeClass = archived
    ? "bg-[#fff5e9] text-[#895b27]"
    : approvalPending
      ? "bg-[#fff5e9] text-[#895b27]"
      : websiteRejected
        ? "bg-[#fff0ed] text-[#a33d31]"
    : service.isActive && websiteApproved
      ? "bg-[#e3f3ea] text-[#0e7a5a]"
      : "bg-[#eef1f0] text-[#5e6d66]";

  const statusBannerClass = archived
    ? "border-[#f0dfc9] bg-[#fff8ef]"
    : approvalPending
      ? "border-[#f0dfc9] bg-[#fff8ef]"
      : websiteRejected
        ? "border-[#f0d2cd] bg-[#fff4f2]"
        : service.isActive && websiteApproved
          ? "border-[#c7e5d5] bg-[#e5f4ec]"
          : "border-[#dce4e0] bg-white";
  const StatusIcon = approvalPending ? Clock3 : websiteRejected ? AlertCircle : CheckCircle2;

  const linkSummary =
    service.maximumLinks && service.linkType !== "NOT_APPLICABLE"
      ? `${service.maximumLinks}, ${service.linkType.toLowerCase()}`
      : formatServiceType(service.serviceType);

  return (
    <main className="min-h-screen w-full bg-[#f4f8f6] text-[#12211c] antialiased">
      <div className="w-full px-5 py-6 sm:px-8 lg:px-10">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/publisher/websites/${websiteId}/services`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={14} />
            Services
          </Link>

          <div className="flex items-center gap-2">
            {!archived && (
              <>
                <Link
                  href={`/publisher/websites/${websiteId}/services/${serviceId}/edit`}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d5e0da] bg-white px-4 text-[13px] font-semibold text-[#12211c] transition-colors hover:bg-[#eef5f1]"
                >
                  Edit
                </Link>

                <PublisherServiceControls
                  websiteId={websiteId}
                  serviceId={serviceId}
                  isActive={service.isActive}
                  variant="header"
                />
              </>
            )}

            <button
              type="button"
              aria-label="Notifications"
              className="grid size-9 place-items-center rounded-lg border border-[#d5e0da] bg-white text-[#12211c] transition-colors hover:bg-[#eef5f1]"
            >
              <Bell size={16} />
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="mt-2.5">
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-[#12211c]">
            {service.serviceName}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#52645d]">
            {service.website.websiteName}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {/* Status Banner */}
          <div
            className={`flex flex-col gap-3 rounded-xl border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${statusBannerClass}`}
          >
            <div className="flex items-start gap-3">
              <StatusIcon
                size={18}
                className={`mt-0.5 shrink-0 ${
                  archived
                    ? "text-[#9c6621]"
                    : approvalPending
                      ? "text-[#9c6621]"
                      : websiteRejected
                        ? "text-[#a33d31]"
                    : service.isActive && websiteApproved
                      ? "text-[#0e7a5a]"
                      : "text-[#6b7c75]"
                }`}
              />
              <div>
                <p
                  className={`text-[13px] font-bold ${
                    archived
                      ? "text-[#895b27]"
                      : service.isActive
                        ? "text-[#0e7a5a]"
                        : "text-[#12211c]"
                  }`}
                >
                  {archived
                    ? "This service is archived"
                    : approvalPending
                      ? "Your website is awaiting admin approval"
                      : websiteRejected
                        ? "Your website was not approved by admin"
                    : service.isActive && websiteApproved
                      ? "Your service is live"
                      : "Your service is paused"}
                </p>
                <p className="mt-0.5 text-[12px] text-[#3f554d]">
                  {archived
                    ? `Archived on ${service.archivedAt?.toLocaleDateString()}. It is hidden from new orders.`
                    : approvalPending
                      ? "Advertisers cannot see or order this service until the website is approved."
                      : websiteRejected
                        ? "This service is hidden from advertisers because the website has not been approved. Check your website review for details."
                    : service.isActive && websiteApproved
                      ? "Advertisers can add it to their cart or send you an offer."
                      : "Paused services stay hidden from the marketplace. Orders already paid are not affected."}
                </p>
              </div>
            </div>

            <Link
              href={`/publisher/websites/${websiteId}/services/add`}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-[#d5e0da] bg-white px-4 text-[12px] font-semibold text-[#12211c] transition-colors hover:bg-[#f4f8f6]"
            >
              Add another service
            </Link>
          </div>

          {/* 3-Column Metrics Strip */}
          <div className="grid divide-y divide-[#e4eae7] overflow-hidden rounded-2xl border border-[#dce5df] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-6 py-5">
              <p className="text-[12px] font-medium text-[#6b7c75]">Price</p>
              <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#12211c] tabular-nums">
                {price}
              </p>
              <p className="mt-1 text-[12px] text-[#788881]">
                {service.currency}
              </p>
            </div>

            <div className="px-6 py-5">
              <p className="text-[12px] font-medium text-[#6b7c75]">Delivery</p>
              <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#12211c] tabular-nums">
                {service.deliveryTimeDays}{" "}
                {service.deliveryTimeDays === 1 ? "day" : "days"}
              </p>
              <p className="mt-1 text-[12px] text-[#788881]">Listed time</p>
            </div>

            <div className="px-6 py-5">
              <p className="text-[12px] font-medium text-[#6b7c75]">Orders</p>
              <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#12211c] tabular-nums">
                0
              </p>
              <p className="mt-1 text-[12px] text-[#788881]">In progress</p>
            </div>
          </div>

          {/* Bottom Split */}
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
            <section className="rounded-2xl border border-[#dce5df] bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#12211c]">
                  What advertisers see
                </h2>
                <span
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${statusBadgeClass}`}
                >
                  {statusLabel}
                </span>
              </div>

              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-medium text-[#788881]">
                    Links
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold text-[#12211c]">
                    {linkSummary}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] font-medium text-[#788881]">
                    Writing
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold text-[#12211c]">
                    {service.contentWritingIncluded
                      ? "You write the article"
                      : "Advertiser supplies it"}
                  </dd>
                </div>
              </dl>

              <p className="mt-5 whitespace-pre-wrap break-words text-[13px] leading-6 text-[#263d33]">
                {service.description}
              </p>

              {(service.publishingGuidelines || service.additionalConditions) && (
                <dl className="mt-5 grid gap-4 border-t border-[#edf2ef] pt-4 sm:grid-cols-2">
                  {service.publishingGuidelines && (
                    <div>
                      <dt className="text-[11px] font-medium text-[#788881]">
                        Publishing guidelines
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-5 text-[#3f554d]">
                        {service.publishingGuidelines}
                      </dd>
                    </div>
                  )}

                  {service.additionalConditions && (
                    <div>
                      <dt className="text-[11px] font-medium text-[#788881]">
                        Additional conditions
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-5 text-[#3f554d]">
                        {service.additionalConditions}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </section>

            <aside className="rounded-2xl border border-[#dce5df] bg-white p-6">
              <h2 className="text-[15px] font-bold text-[#12211c]">
                Stop offering this
              </h2>
              <p className="mt-2 text-[12px] leading-5 text-[#6b7c75]">
                Archiving hides this service for good. Orders already in
                progress are not affected.
              </p>

              <div className="mt-5">
                {archived ? (
                  <p className="text-[12px] font-medium text-[#895b27]">
                    Archived on {service.archivedAt?.toLocaleDateString()}
                  </p>
                ) : (
                  <PublisherServiceControls
                    websiteId={websiteId}
                    serviceId={serviceId}
                    isActive={service.isActive}
                    variant="archive"
                  />
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}
