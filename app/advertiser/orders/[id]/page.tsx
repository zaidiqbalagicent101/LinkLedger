import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  FileText,
  Globe2,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AdvertiserFulfillmentControls } from "@/components/orders/AdvertiserFulfillmentControls";
import { FulfillmentHistory } from "@/components/orders/FulfillmentHistory";
import { OrderInfoModal } from "@/components/orders/OrderInfoModal";
import { StripePaymentReturnNotice } from "@/components/orders/StripePaymentReturnNotice";
import { formatServiceLinkType, formatServiceType } from "@/components/publisher/service-options";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type OrderSearchParams = Record<string, string | string[] | undefined>;

export default function AdvertiserOrderDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<OrderSearchParams>;
}) {
  return (
    <Suspense fallback={<OrderDetailsLoading />}>
      <AdvertiserOrderDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AdvertiserOrderDetails({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<OrderSearchParams>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const order = await prisma.order.findFirst({
    where: { id, advertiserId: user.id },
    select: {
      id: true,
      websiteNameSnapshot: true,
      websiteUrlSnapshot: true,
      website: {
        select: {
          publisherProfile: {
            select: { user: { select: { email: true } } },
          },
        },
      },
      websiteNicheSnapshot: true,
      monthlyTrafficSnapshot: true,
      websiteLanguageSnapshot: true,
      targetAudienceCountrySnapshot: true,
      websiteDescriptionSnapshot: true,
      domainRatingSnapshot: true,
      domainAuthoritySnapshot: true,
      serviceNameSnapshot: true,
      serviceTypeSnapshot: true,
      serviceDescriptionSnapshot: true,
      publishingGuidelinesSnapshot: true,
      additionalConditionsSnapshot: true,
      originalPrice: true,
      originalCurrency: true,
      originalDeliveryTimeDays: true,
      originalContentWritingIncluded: true,
      originalLinkType: true,
      originalMaximumLinks: true,
      originalHomepageLinkAvailable: true,
      agreedPrice: true,
      agreedCurrency: true,
      agreedDeliveryTimeDays: true,
      agreedContentWritingIncluded: true,
      agreedLinkType: true,
      agreedNumberOfLinks: true,
      agreedHomepageLinkAvailable: true,
      topic: true,
      targetUrl: true,
      anchorText: true,
      contentRequirements: true,
      additionalInstructions: true,
      status: true,
      paymentStatus: true,
      publicationUrl: true,
      createdAt: true,
      paymentCapturedAt: true,
      fulfillmentEvents: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          type: true,
          contentUrl: true,
          contentText: true,
          feedback: true,
          createdAt: true,
          actor: { select: { fullName: true, role: true } },
        },
      },
    },
  });

  if (!order) notFound();

  const formatPrice = (price: { toNumber(): number }, currency: string) =>
    new Intl.NumberFormat("en", { style: "currency", currency }).format(price.toNumber());
  const valueOrMissing = (value: string | null | undefined) => value?.trim() || "Not provided";

  const agreedPriceLabel = formatPrice(order.agreedPrice, order.agreedCurrency);
  const originalPriceLabel = formatPrice(order.originalPrice, order.originalCurrency);
  const latestSubmission = [...order.fulfillmentEvents]
    .reverse()
    .find((event) => event.type === "CONTENT_SUBMITTED");
  const approvedAt = [...order.fulfillmentEvents]
    .reverse()
    .find((event) => event.type === "CONTENT_APPROVED")?.createdAt;
  const submittedText = latestSubmission?.contentText?.trim() ?? "";
  const extractedLinks = submittedText.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? [];
  const targetFound = Boolean(order.targetUrl && submittedText.includes(order.targetUrl));
  const anchorFound = Boolean(order.anchorText && submittedText.includes(order.anchorText));
  const dueDate = new Date(order.createdAt);
  dueDate.setDate(dueDate.getDate() + order.agreedDeliveryTimeDays);
  const formatDay = (date: Date) => date.toLocaleDateString("en", { day: "numeric", month: "long" });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDateAtMidnight = new Date(dueDate);
  dueDateAtMidnight.setHours(0, 0, 0, 0);
  const dueDateText = dueDateAtMidnight.getTime() === today.getTime()
    ? "Due today"
    : `Due ${formatDay(dueDate)}`;
  const currentStep = order.status === "COMPLETED"
    ? 5
    : order.status === "PUBLISHED" || order.status === "APPROVED"
      ? 3
      : order.status === "CONTENT_SUBMITTED" || order.status === "CANCELLATION_REQUESTED"
        ? 2
        : 1;
  const publisherEmail = order.website?.publisherProfile.user.email;
  const cancelSubject = encodeURIComponent(`Cancellation request for order LL-${order.id.slice(-4).toUpperCase()}`);
  const cancelBody = encodeURIComponent(`Hi, I would like to discuss cancelling order LL-${order.id.slice(-4).toUpperCase()} for ${order.websiteNameSnapshot}.`);
  const linkLimit = order.agreedNumberOfLinks;
  const linkCountValid = submittedText
    ? linkLimit === null || extractedLinks.length <= linkLimit
    : null;
  const briefChecks = [
    {
      label: "Your link is there",
      detail: order.targetUrl
        ? submittedText
          ? targetFound ? order.targetUrl : "Target URL not found in the submitted text"
          : "Open the submitted draft to check the link"
        : "No target URL was specified",
      verified: submittedText && order.targetUrl ? targetFound : null,
    },
    {
      label: "Anchor text matches",
      detail: order.anchorText
        ? submittedText
          ? anchorFound ? `“${order.anchorText}”` : "Anchor text not found in the submitted text"
          : `Expected “${order.anchorText}”`
        : "No anchor text was specified",
      verified: submittedText && order.anchorText ? anchorFound : null,
    },
    {
      label: `${linkLimit ?? "As agreed"} ${formatServiceLinkType(order.agreedLinkType).toLowerCase()} links allowed`,
      detail: submittedText
        ? `The draft includes ${extractedLinks.length} visible URL${extractedLinks.length === 1 ? "" : "s"}`
        : "Open the submitted draft to check its links",
      verified: linkCountValid,
    },
  ];

  return (
    <main className="min-h-full w-full bg-[#f3f6f4] px-4 py-5 text-[#12211c] antialiased sm:px-6 lg:px-8">
      <header className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4">
        <Link href="/advertiser/orders" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#60716a] hover:text-[#0e7a5a]">
          <ArrowLeft size={16} /> Orders
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link href={`/advertiser/messages?orderId=${order.id}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-3.5 text-[12px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">
            <MessageSquare size={15} /> Message publisher
          </Link>
          <Link href="/advertiser/cart" aria-label="Open cart" title="Open cart" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]">
            <ShoppingCart size={17} />
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1600px] py-5">
        {query.payment === "processing" && (
          <StripePaymentReturnNotice orderId={order.id} isPaid={order.paymentStatus === "PAID"} />
        )}

        <div className="mt-1">
          <h1 className="text-[25px] font-bold leading-tight text-[#12211c]">
            {order.status === "CONTENT_SUBMITTED" ? "Review the draft" : order.status === "APPROVED" ? "Draft approved" : order.status === "PUBLISHED" ? "Review the live link" : order.status === "COMPLETED" ? "Order complete" : "Order details"}
          </h1>
          <p className="mt-2 text-[13px] text-[#52645c]">
            {order.topic?.trim() || order.serviceNameSnapshot}, by {order.websiteNameSnapshot}
          </p>
        </div>

        <nav aria-label="Order progress" className="mt-6 overflow-x-auto pb-1">
          <ol className="flex min-w-[560px] items-center">
            {["Paid", "Draft", "Approval", "Live", "Done"].map((label, index) => {
              const isComplete = order.status === "COMPLETED" || (index === 0 && order.paymentStatus === "PAID") || (index > 0 && index < currentStep);
              const isActive = order.status !== "COMPLETED" && index === currentStep;
              return (
                <li key={label} className="flex min-w-0 flex-1 items-center last:flex-none">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${isComplete || isActive ? "bg-[#0e8062] text-white" : "bg-[#e5ece8] text-[#52645c]"}`}>
                      {isComplete ? <Check size={13} strokeWidth={3} /> : index + 1}
                    </span>
                    <span className={`text-[12px] ${isComplete || isActive ? "font-semibold text-[#20372d]" : "text-[#68766f]"}`}>{label}</span>
                  </div>
                  {index < 4 && <span className={`mx-3 h-px min-w-4 flex-1 ${isComplete ? "bg-[#0e8062]" : "bg-[#d0ddd5]"}`} />}
                </li>
              );
            })}
          </ol>
        </nav>

        {order.status === "APPROVED" ? (
          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
            <div className="min-w-0 space-y-5">
              <section className="flex items-start gap-3 rounded-xl bg-[#e4f4eb] px-4 py-4 text-[#146b4a]" aria-label="Order status">
                <CircleCheck size={19} className="mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-[13px] font-bold">Nothing to do right now</h2>
                  <p className="mt-1 text-[12px] leading-5 text-[#315d4a]">
                    {order.websiteNameSnapshot} is publishing the article. We&apos;ll tell you when the live link is ready to check.
                  </p>
                </div>
              </section>

              <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6" aria-labelledby="approved-brief-title">
                <h2 id="approved-brief-title" className="text-[15px] font-bold">Brief</h2>
                <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Detail label="Topic">{valueOrMissing(order.topic)}</Detail>
                  <Detail label="Target URL"><span className="break-all">{valueOrMissing(order.targetUrl)}</span></Detail>
                  <Detail label="Anchor text">{valueOrMissing(order.anchorText)}</Detail>
                  <Detail label="Links">{linkLimit === null ? "As agreed" : `Up to ${linkLimit}, ${formatServiceLinkType(order.agreedLinkType).toLowerCase()}`}</Detail>
                  <div className="sm:col-span-2">
                    <Detail label="Coverage">{valueOrMissing(order.contentRequirements)}</Detail>
                  </div>
                  <div className="sm:col-span-2">
                    <Detail label="Avoid">{order.additionalInstructions.trim() || "None specified"}</Detail>
                  </div>
                </dl>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="rounded-xl border border-[#dfe7e2] bg-white p-5" aria-labelledby="approved-order-summary-title">
                <h2 id="approved-order-summary-title" className="text-[15px] font-bold">Order LL-{order.id.slice(-4).toUpperCase()}</h2>
                <dl className="mt-3 divide-y divide-[#edf1ee] text-[12px]">
                  <div className="flex justify-between gap-4 py-2.5"><dt className="text-[#718078]">Paid</dt><dd className="font-bold tabular-nums">{agreedPriceLabel}</dd></div>
                  <div className="flex justify-between gap-4 py-2.5"><dt className="text-[#718078]">Due live</dt><dd className="font-bold">{formatDay(dueDate)}</dd></div>
                </dl>
              </section>

              {order.paymentStatus === "PAID" && (
                <section className="flex items-center gap-3 rounded-xl border border-[#dfe7e2] bg-white p-4" aria-label="Held payment">
                  <ShieldCheck size={20} className="shrink-0 text-[#14805d]" />
                  <div>
                    <p className="text-[13px] font-bold text-[#20372d]">{agreedPriceLabel} held by LinkLedger</p>
                    <p className="mt-0.5 text-[11px] text-[#718078]">Next step: you confirm the live link.</p>
                  </div>
                </section>
              )}

              <section className="rounded-xl border border-[#dfe7e2] bg-white p-5" aria-labelledby="approved-progress-title">
                <h2 id="approved-progress-title" className="text-[15px] font-bold">Progress</h2>
                <ol className="mt-4 space-y-0">
                  {[
                    { label: "Paid", detail: formatDay(order.paymentCapturedAt ?? order.createdAt), complete: true },
                    { label: "Draft approved", detail: approvedAt ? formatDay(approvedAt) : "Approved", complete: true },
                    { label: "Article goes live", detail: dueDateText, active: true },
                    { label: "You confirm", detail: "Releases the payment" },
                  ].map((step, index, steps) => (
                    <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
                      {index < steps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[9px] top-5 w-px bg-[#d8e4dc]" />}
                      <span className={`relative z-10 grid size-5 shrink-0 place-items-center rounded-full border ${step.complete ? "border-[#0e8062] bg-[#0e8062] !text-white" : step.active ? "border-[#0e8062] bg-white text-[#0e8062]" : "border-[#d8e4dc] bg-white text-[#d8e4dc]"}`}>
                        {step.complete ? <Check size={12} strokeWidth={3} /> : null}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[12px] ${step.complete || step.active ? "font-semibold text-[#20372d]" : "text-[#60716a]"}`}>{step.label}</p>
                        <p className="mt-0.5 text-[11px] text-[#718078]">{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </aside>
          </div>
        ) : (
          <>
        <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0 space-y-5">
            <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6" aria-labelledby="draft-title">
              <h2 id="draft-title" className="text-[15px] font-bold">Draft</h2>
              <div className="mt-4 rounded-xl border border-[#e0e8e3] bg-[#fbfcfb] p-5 sm:p-7">
                {submittedText ? (
                  <>
                    <h3 className="text-[22px] font-bold leading-tight text-[#13251e]">
                      {order.topic?.trim() || order.serviceNameSnapshot}
                    </h3>
                    <div className="mt-3 max-h-[190px] overflow-hidden whitespace-pre-wrap text-[14px] leading-7 text-[#182923] [overflow-wrap:anywhere]">
                      {submittedText}
                    </div>
                  </>
                ) : latestSubmission?.contentUrl ? (
                  <div>
                    <p className="text-sm font-semibold text-[#203d33]">Draft submitted as a link</p>
                    <a href={latestSubmission.contentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex max-w-full break-all text-sm font-medium text-[#286d5d] underline">
                      {latestSubmission.contentUrl}
                    </a>
                  </div>
                ) : null}
                {[order.contentRequirements, order.additionalInstructions]
                  .filter((briefText) => Boolean(briefText?.trim()))
                  .map((briefText, briefIndex) => (
                    <p
                      key={briefIndex}
                      className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-7 text-[#182923]"
                    >
                      {briefText?.trim()}
                    </p>
                  ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {latestSubmission?.contentUrl && (
                  <a href={latestSubmission.contentUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-3.5 text-[12px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">
                    Open full draft <ArrowUpRight size={14} />
                  </a>
                )}
                {submittedText && (
                  <details className="group">
                    <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-[#d8e2dc] bg-white px-3.5 text-[12px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">
                      Open full draft <ArrowUpRight size={14} />
                    </summary>
                    <pre className="mt-3 max-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#dfe7e2] bg-[#fbfcfb] p-4 font-sans text-[13px] leading-6 text-[#203d33]">{submittedText}</pre>
                  </details>
                )}
                {latestSubmission && (
                  <span className="text-[12px] text-[#718078]">
                    Version 1, sent {latestSubmission.createdAt.toLocaleDateString("en", { day: "numeric", month: "long" })}
                  </span>
                )}
              </div>
            </section>

            <AdvertiserFulfillmentControls
              orderId={order.id}
              status={order.status}
              paymentStatus={order.paymentStatus}
              publicationUrl={order.publicationUrl}
            />
          </div>

          <aside className="space-y-4">
            <section className="rounded-xl border border-[#dfe7e2] bg-white p-5" aria-labelledby="brief-checks-title">
              <h2 id="brief-checks-title" className="text-[15px] font-bold">Checked against your brief</h2>
              <ul className="mt-4 space-y-2.5">
                {briefChecks.map((item) => {
                  const Icon = item.verified === null ? CircleHelp : item.verified ? CircleCheck : CircleAlert;
                  return (
                    <li key={item.label} className={`flex gap-2.5 rounded-xl p-3.5 ${item.verified === null ? "bg-[#f3f6f4] text-[#52645c]" : item.verified ? "bg-[#e4f4eb] text-[#146b4a]" : "bg-[#fff1e8] text-[#925527]"}`}>
                      <Icon size={18} className="mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold">{item.label}</p>
                        <p className="mt-0.5 break-words text-[12px] leading-5 text-[#364741]">{item.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="rounded-xl border border-[#dfe7e2] bg-white p-5" aria-labelledby="order-summary-title">
              <h2 id="order-summary-title" className="text-[15px] font-bold">Order LL-{order.id.slice(-4).toUpperCase()}</h2>
              <dl className="mt-3 divide-y divide-[#edf1ee] text-[12px]">
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-[#718078]">Paid</dt><dd className="font-bold tabular-nums">{agreedPriceLabel}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-[#718078]">Due live</dt><dd className="font-bold">{dueDate.toLocaleDateString("en", { day: "numeric", month: "long" })}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-[#718078]">Links</dt><dd className="text-right font-bold">{linkLimit === null ? "As agreed" : `Up to ${linkLimit}, ${formatServiceLinkType(order.agreedLinkType).toLowerCase()}`}</dd></div>
              </dl>
            </section>

            <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
              <h2 className="text-[15px] font-bold">Need help?</h2>
              <p className="mt-2 text-[12px] leading-5 text-[#60716a]">Not what you agreed? If a change request does not solve it, contact the publisher about this order.</p>
              {publisherEmail && (
                <a href={`mailto:${publisherEmail}?subject=${cancelSubject}&body=${cancelBody}`} className="mt-3 inline-flex min-h-9 items-center text-[12px] font-bold text-[#0e7a5a] hover:text-[#096a4d]">
                  Ask to cancel
                </a>
              )}
            </section>
          </aside>
        </div>

        <div className="mt-7 grid gap-x-7 gap-y-2 border-t border-[#e1e9e4] py-4 sm:grid-cols-2 xl:grid-cols-4">
          <OrderInfoModal title="Submission and revision history">
            <FulfillmentHistory events={order.fulfillmentEvents} />
          </OrderInfoModal>

          <OrderInfoModal title="Website snapshot">
            <Card icon={Globe2} title="Website snapshot">
              <div className="grid grid-cols-3 gap-3">
                <Metric label="Monthly traffic" value={order.monthlyTrafficSnapshot.toLocaleString()} />
                <Metric label="Domain Rating" value={order.domainRatingSnapshot ?? "Not provided"} />
                <Metric label="Domain Authority" value={order.domainAuthoritySnapshot ?? "Not provided"} />
              </div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <Detail label="Website">
                  <a href={order.websiteUrlSnapshot} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 break-all font-semibold text-[#286d5d] transition-colors hover:text-[#0a6149]">
                    {order.websiteNameSnapshot}<ArrowUpRight size={13} className="shrink-0" />
                  </a>
                </Detail>
                <Detail label="Website URL"><span className="break-all">{order.websiteUrlSnapshot}</span></Detail>
                <Detail label="Niche">{order.websiteNicheSnapshot}</Detail>
                <Detail label="Language">{order.websiteLanguageSnapshot}</Detail>
                <div className="sm:col-span-2"><Detail label="Target audience">{order.targetAudienceCountrySnapshot}</Detail></div>
                <div className="sm:col-span-2"><Detail label="Website description">{order.websiteDescriptionSnapshot}</Detail></div>
              </dl>
            </Card>
          </OrderInfoModal>

          <OrderInfoModal title="Service snapshot">
            <Card icon={PackageCheck} title="Service snapshot">
              <div className="overflow-hidden rounded-xl border border-[#e5eae8] text-sm">
                <div className="grid grid-cols-[1fr_1fr_1fr] bg-[#f3f8f5] px-4 py-2.5 text-xs font-medium text-[#82918b]">
                  <span /><span>Original</span><span className="text-[#0a6149]">Agreed</span>
                </div>
                <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#eef2f0] px-4 py-3">
                  <span className="text-xs text-[#82918b]">Price</span><span className="tabular-nums text-[#5f6f69]">{originalPriceLabel}</span><span className="font-semibold tabular-nums text-[#203d33]">{agreedPriceLabel}</span>
                </div>
                <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#eef2f0] px-4 py-3">
                  <span className="text-xs text-[#82918b]">Delivery</span><span className="tabular-nums text-[#5f6f69]">{order.originalDeliveryTimeDays} days</span><span className="font-semibold tabular-nums text-[#203d33]">{order.agreedDeliveryTimeDays} days</span>
                </div>
              </div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <Detail label="Service">{order.serviceNameSnapshot}</Detail>
                <Detail label="Service type">{formatServiceType(order.serviceTypeSnapshot)}</Detail>
                <Detail label="Content writing">{order.agreedContentWritingIncluded ? "Included" : "Not included"}</Detail>
                <Detail label="Link type">{formatServiceLinkType(order.agreedLinkType)}</Detail>
                <Detail label="Maximum links">{order.agreedNumberOfLinks ?? "Not specified"}</Detail>
                <Detail label="Homepage placement">{order.agreedHomepageLinkAvailable ? "Available" : "Not included"}</Detail>
                <div className="sm:col-span-2"><Detail label="Service description">{order.serviceDescriptionSnapshot}</Detail></div>
                <div className="sm:col-span-2"><Detail label="Publishing guidelines">{valueOrMissing(order.publishingGuidelinesSnapshot)}</Detail></div>
                <div className="sm:col-span-2"><Detail label="Additional conditions">{valueOrMissing(order.additionalConditionsSnapshot)}</Detail></div>
              </dl>
            </Card>
          </OrderInfoModal>

          <OrderInfoModal title="Article and content instructions">
            <Card icon={FileText} title="Article and content instructions">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Article topic">{valueOrMissing(order.topic)}</Detail>
                <Detail label="Anchor text">{valueOrMissing(order.anchorText)}</Detail>
                <div className="sm:col-span-2"><Detail label="Target URL"><span className="break-all">{valueOrMissing(order.targetUrl)}</span></Detail></div>
                <div className="sm:col-span-2"><Detail label="Content requirements">{valueOrMissing(order.contentRequirements)}</Detail></div>
                <div className="sm:col-span-2"><Detail label="Additional instructions">{valueOrMissing(order.additionalInstructions)}</Detail></div>
              </dl>
            </Card>
          </OrderInfoModal>
        </div>
          </>
        )}
      </section>
    </main>
  );
}

function OrderDetailsLoading() {
  return (
    <main className="min-h-screen bg-[#f6f8f7] px-6 py-10 text-[#12211c]" aria-live="polite" aria-busy="true">
      <div className="mx-auto w-full max-w-[1200px]">
        <p className="text-sm font-medium">Loading order details...</p>
        <div className="mt-5 h-40 animate-pulse rounded-2xl bg-[#e5eae8]" />
      </div>
    </main>
  );
}

function Card({
  icon: Icon,
  title,
  className = "",
  children,
}: {
  icon: LucideIcon;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[#e5eae8] bg-white p-5 sm:p-7 ${className}`}
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#e7f4ed] text-[#0e7a5a]">
          <Icon size={19} />
        </span>
        <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#f3f8f5] px-4 py-3.5">
      <div className="text-xs text-[#82918b]">{label}</div>
      <div className="mt-1 break-words text-lg font-semibold tracking-tight tabular-nums text-[#203d33]">
        {value}
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#82918b]">{label}</dt>
      <dd className="mt-1.5 whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-[#203d33]">
        {children}
      </dd>
    </div>
  );
}