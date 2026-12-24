import { Fragment } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { notFound } from "next/navigation";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type WebsitePageProps = {
  params: Promise<{ websiteId: string }>;
};

function hostOfProperty(value: string) {
  if (value.startsWith("sc-domain:")) {
    return value.slice("sc-domain:".length).toLowerCase().replace(/^www\./, "");
  }
  try {
    return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return value.toLowerCase().replace(/^www\./, "");
  }
}

export default async function PublisherWebsiteDetailsPage({
  params,
}: WebsitePageProps) {
  await connection();

  const user = await requirePublisherProfile();
  const { websiteId } = await params;

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: websiteId,
      publisherProfile: { userId: user.id },
    },
    include: {
      publisherProfile: {
        select: {
          googleSearchConsoleIntegration: {
            select: { discoveredProperties: true },
          },
        },
      },
      reviews: {
        orderBy: { reviewedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!website) notFound();

  const session = await getSession();
  const websiteHost = hostOfProperty(website.websiteUrl);
  const ownership = session.verifiedWebsiteOwnership;
  const manualOwnershipVerified = Boolean(
    ownership?.userId === user.id && ownership.hostname === websiteHost,
  );
  const properties =
    website.publisherProfile.googleSearchConsoleIntegration
      ?.discoveredProperties;
  const googleOwnershipVerified =
    Array.isArray(properties) &&
    properties.some(
      (property) =>
        typeof property === "object" &&
        property !== null &&
        "siteUrl" in property &&
        typeof property.siteUrl === "string" &&
        hostOfProperty(property.siteUrl) === websiteHost,
    );
  const ownershipVerified = manualOwnershipVerified || googleOwnershipVerified;
  const ownershipMethod = googleOwnershipVerified
    ? "Google Search Console"
    : manualOwnershipVerified && ownership
      ? ownership.method === "file"
        ? "Verification file"
        : ownership.method === "meta"
          ? "Meta tag"
          : "DNS record"
      : null;

  if (website.approvalStatus === "PENDING") {
    const submittedOn = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
    }).format(website.createdAt);

    return (
      <main className="min-h-screen w-full bg-[#f3f7f4] text-[#12211c]">
        <div className="w-full px-5 pb-12 pt-6 sm:px-8 lg:px-8">
          <Link
            href="/publisher/websites"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={15} /> My websites
          </Link>
          <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-[#12211c]">
            {website.websiteName} is in review
          </h1>
          <p className="mt-1 text-sm text-[#52645d]">
            Submitted on {submittedOn}
          </p>

          <ol
            aria-label="Website submission steps"
            className="mt-6 flex max-w-[590px] items-center gap-3 overflow-x-auto pb-1 text-xs sm:gap-4"
          >
            {[
              { label: "Website details", done: true },
              { label: "Prove ownership", done: ownershipVerified },
              { label: "Submit for review", done: true },
            ].map((step, index) => (
              <Fragment key={step.label}>
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={`h-0.5 min-w-5 flex-1 ${
                      step.done ? "bg-[#0e7a5a]" : "bg-[#d8e3dd]"
                    }`}
                  />
                )}
                <li className="flex shrink-0 items-center gap-2 font-semibold text-[#203d33]">
                  <span
                    className={`grid size-6 place-items-center rounded-full text-white ${
                      step.done
                        ? "bg-[#0e7a5a]"
                        : "border-2 border-[#c5d9ce] bg-white"
                    }`}
                  >
                    {step.done ? <Check size={14} /> : index + 1}
                  </span>
                  {step.label}
                </li>
              </Fragment>
            ))}
          </ol>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <section
              className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6"
              aria-labelledby="review-progress-heading"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="review-progress-heading"
                  className="text-sm font-bold text-[#12211c]"
                >
                  Progress
                </h2>
                <span className="rounded-full bg-[#fff1d9] px-2.5 py-1 text-[11px] font-bold text-[#94621b]">
                  In review
                </span>
              </div>
              <ol className="mt-4 space-y-4">
                <li className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0e7a5a] text-white">
                    <Check size={12} />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#203d33]">
                      Details added
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718078]">
                      {submittedOn}
                    </span>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                      ownershipVerified
                        ? "border-[#0e7a5a] bg-[#0e7a5a] text-white"
                        : "border-[#c5d9ce] bg-white"
                    }`}
                  >
                    {ownershipVerified ? <Check size={12} /> : null}
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#203d33]">
                      {ownershipVerified
                        ? "Ownership proved"
                        : "Ownership not yet verified"}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718078]">
                      {ownershipVerified
                        ? `${ownershipMethod}, ${submittedOn}`
                        : "Connect Search Console or use another verification method."}
                    </span>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-[#0e7a5a] bg-white" />
                  <span>
                    <span className="block text-xs font-bold text-[#203d33]">
                      LinkLedger review
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718078]">
                      Usually takes 2 working days
                    </span>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-[#d5e0da] bg-white" />
                  <span>
                    <span className="block text-xs font-medium text-[#718078]">
                      Listed in the marketplace
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718078]">
                      Your active services go live automatically
                    </span>
                  </span>
                </li>
              </ol>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={`/publisher/websites/${website.id}/services`}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#0e7a5a] px-4 text-xs font-bold !text-white hover:bg-[#0a6149]"
                >
                  Prepare your services
                </Link>
                <Link
                  href="/publisher/websites"
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5]"
                >
                  Back to my websites
                </Link>
              </div>
            </section>

            <aside
              className="rounded-2xl border border-[#e0e7e3] bg-white p-5"
              aria-labelledby="while-you-wait-heading"
            >
              <h2
                id="while-you-wait-heading"
                className="text-sm font-bold text-[#12211c]"
              >
                While you wait
              </h2>
              <p className="mt-2 text-xs leading-5 text-[#203d33]">
                We will email {user.email} with the result.
              </p>
              <p className="mt-3 text-xs leading-5 text-[#718078]">
                You can still edit the listing. A changed address or traffic
                figure restarts the review.
              </p>
              <Link
                href={`/publisher/websites/${website.id}/edit`}
                className="mt-3 inline-flex text-xs font-semibold text-[#0e7a5a] hover:underline"
              >
                Edit website
              </Link>
            </aside>
          </div>
        </div>
      </main>
    );
  }

  const isApproved = website.approvalStatus === "APPROVED";
  const isRejected = website.approvalStatus === "REJECTED";

  // Replace these placeholders with real aggregates from your Prisma queries when available
  const activeServicesCount = 0;
  const pausedServicesCount = 0;
  const ordersCompletedCount = 0;
  const ordersInProgressCount = 0;
  const reviewsCount = website.reviews.length;

  return (
    <main className="min-h-screen w-full bg-[#f3f7f4] text-[#12211c]">
      <div className="mx-auto w-full px-5 pb-12 pt-6 sm:px-8 lg:px-8">
        {/* Top header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <Link
              href="/publisher/websites"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a]"
            >
              <ArrowLeft size={15} />
              My websites
            </Link>

            <h1 className="mt-2 break-words text-[26px] font-bold leading-tight tracking-tight text-[#12211c]">
              {website.websiteName}
            </h1>

            <a
              href={website.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm text-[#52645d] transition-colors hover:text-[#0e7a5a] hover:underline"
            >
              {websiteHost}
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:pt-5">
            <Link
              href={`/publisher/websites/${website.id}/edit`}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#dce4df] bg-white px-4 text-[13px] font-semibold text-[#1f332c] transition-colors hover:bg-[#f7faf8]"
            >
              Edit details
            </Link>

            <Link
              href={`/publisher/websites/${website.id}/services`}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0e7a5a] px-4 text-[13px] font-semibold !text-white transition-colors hover:bg-[#0a6149]"
            >
              Manage services
            </Link>

            <button
              type="button"
              aria-label="Notifications"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dce4df] bg-white text-[#263b32] transition-colors hover:bg-[#f7faf8]"
            >
              <Bell size={17} />
            </button>
          </div>
        </header>

        {/* Status banner */}
        <section
          className={`mt-6 flex flex-col justify-between gap-4 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center ${
            isApproved
              ? "border-[#cfe8da] bg-[#e6f4ec]"
              : isRejected
                ? "border-rose-200 bg-rose-50"
                : "border-[#e0e7e3] bg-white"
          }`}
        >
          <div className="flex items-start gap-3">
            {isApproved ? (
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-[#0e7a5a]"
              />
            ) : isRejected ? (
              <XCircle size={18} className="mt-0.5 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-[#52645d]"
              />
            )}

            <div>
              <h2
                className={`text-sm font-bold ${
                  isApproved
                    ? "text-[#0e6b4f]"
                    : isRejected
                      ? "text-rose-900"
                      : "text-[#12211c]"
                }`}
              >
                {isApproved
                  ? "Approved and listed"
                  : isRejected
                    ? "Listing rejected"
                    : website.approvalStatus}
              </h2>
              <p
                className={`mt-0.5 text-[13px] ${
                  isApproved
                    ? "text-[#2c5e4b]"
                    : isRejected
                      ? "text-rose-800/80"
                      : "text-[#52645d]"
                }`}
              >
                {isApproved
                  ? `Advertisers can find this website and buy your ${activeServicesCount} active services.`
                  : isRejected
                    ? website.rejectionReason ||
                      "Review the latest note and update your website details."
                    : "Your website listing status."}
              </p>
            </div>
          </div>

          <a
            href={website.websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#dce4df] bg-white px-4 text-[13px] font-semibold text-[#1f332c] transition-colors hover:bg-[#f7faf8]"
          >
            See it as an advertiser
          </a>
        </section>

        {/* 4-column unified stats strip */}
        <section className="mt-5 overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white">
          <div className="grid grid-cols-1 divide-y divide-[#edf1ef] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="p-5 sm:px-6 sm:py-5">
              <p className="text-[13px] font-medium text-[#52645d]">
                Clicks, 28 days
              </p>
              <p className="mt-1.5 text-[28px] font-bold leading-none tracking-tight tabular-nums text-[#12211c]">
                {website.monthlyTraffic.toLocaleString()}
              </p>
              <p className="mt-2 text-xs text-[#687870]">
                {googleOwnershipVerified
                  ? "Verified by Google"
                  : "Publisher reported"}
              </p>
            </div>

            <div className="p-5 sm:border-l sm:border-[#edf1ef] sm:px-6 sm:py-5 lg:border-l-0">
              <p className="text-[13px] font-medium text-[#52645d]">
                Active services
              </p>
              <p className="mt-1.5 text-[28px] font-bold leading-none tracking-tight tabular-nums text-[#12211c]">
                {activeServicesCount}
              </p>
              <p className="mt-2 text-xs text-[#687870]">
                {pausedServicesCount} paused
              </p>
            </div>

            <div className="p-5 sm:border-t sm:border-[#edf1ef] sm:px-6 sm:py-5 lg:border-t-0">
              <p className="text-[13px] font-medium text-[#52645d]">
                Orders completed
              </p>
              <p className="mt-1.5 text-[28px] font-bold leading-none tracking-tight tabular-nums text-[#12211c]">
                {ordersCompletedCount}
              </p>
              <p className="mt-2 text-xs text-[#687870]">
                {ordersInProgressCount} in progress
              </p>
            </div>

            <div className="p-5 sm:border-l sm:border-t sm:border-[#edf1ef] sm:px-6 sm:py-5 lg:border-l-0 lg:border-t-0">
              <p className="text-[13px] font-medium text-[#52645d]">Rating</p>
              <p className="mt-1.5 text-[28px] font-bold leading-none tracking-tight tabular-nums text-[#12211c]">
                {website.domainRating ?? "—"}
              </p>
              <p className="mt-2 text-xs text-[#687870]">
                {reviewsCount} reviews
              </p>
            </div>
          </div>
        </section>

        {/* Bottom 2-column content */}
        <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Listing card */}
          <section className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6">
            <h2 className="text-[16px] font-bold text-[#12211c]">Listing</h2>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <div>
                <dt className="text-xs font-medium text-[#687870]">Niche</dt>
                <dd className="mt-1 text-sm font-semibold text-[#12211c]">
                  {website.websiteNiche}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#687870]">Language</dt>
                <dd className="mt-1 text-sm font-semibold text-[#12211c]">
                  {website.websiteLanguage}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#687870]">
                  Main audience
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#12211c]">
                  {website.targetAudienceCountry}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#687870]">
                  Monthly visits
                </dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-[#12211c]">
                  {website.monthlyTraffic.toLocaleString()}
                </dd>
              </div>
            </dl>

            <p className="mt-5 whitespace-pre-line text-sm leading-6 text-[#344840]">
              {website.websiteDescription}
            </p>
          </section>

          {/* Verification card */}
          <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6">
            <h2 className="text-[16px] font-bold text-[#12211c]">
              Verification
            </h2>

            <div className="mt-3 divide-y divide-[#edf1ef]">
              <div className="flex items-center justify-between gap-3 py-3.5 first:pt-2">
                <span className="text-sm text-[#52645d]">Ownership</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    ownershipVerified
                      ? "bg-[#e3f4eb] text-[#0e6b4f]"
                      : "bg-[#f0f3f1] text-[#52645d]"
                  }`}
                >
                  {ownershipVerified ? "Confirmed" : "Pending"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-3.5">
                <span className="text-sm text-[#52645d]">Traffic</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    googleOwnershipVerified
                      ? "bg-[#e3f4eb] text-[#0e6b4f]"
                      : "bg-[#f0f3f1] text-[#52645d]"
                  }`}
                >
                  {googleOwnershipVerified ? "Verified" : "Publisher reported"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-3.5">
                <span className="text-sm text-[#52645d]">Domain rating</span>
                <span className="rounded-full bg-[#f0f3f1] px-3 py-1 text-xs font-semibold text-[#52645d]">
                  Publisher reported
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-3.5 last:pb-1">
                <span className="text-sm text-[#52645d]">
                  LinkLedger review
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    isApproved
                      ? "bg-[#e3f4eb] text-[#0e6b4f]"
                      : isRejected
                        ? "bg-rose-50 text-rose-700"
                        : "bg-[#fff1d9] text-[#94621b]"
                  }`}
                >
                  {isApproved
                    ? "Approved"
                    : isRejected
                      ? "Rejected"
                      : "In review"}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
