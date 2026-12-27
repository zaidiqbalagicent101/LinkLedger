import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft, Bell, Check, Circle, MessageSquare } from "lucide-react";
import type { OrderStatus } from "@/generated/prisma/enums";
import { FulfillmentHistory } from "@/components/orders/FulfillmentHistory";
import {
  PublisherCancellationRequest,
  PublisherDraftSubmission,
  PublisherLiveUrlForm,
  PublisherStartOrderButton,
} from "@/components/orders/PublisherOrderWorkflow";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const progressLabels = ["Paid", "Draft", "Approval", "Live", "Done"] as const;

function formatDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

function formatPrice(amount: number | string | { toString(): string }, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount.toString()));
}

function dueDate(order: { paymentCapturedAt: Date | null; createdAt: Date; agreedDeliveryTimeDays: number }) {
  const due = new Date(order.paymentCapturedAt ?? order.createdAt);
  due.setUTCDate(due.getUTCDate() + order.agreedDeliveryTimeDays);
  return due;
}

function progressIndex(status: OrderStatus) {
  if (status === "COMPLETED" || status === "CANCELLED") return 4;
  if (status === "CONFIRMED") return 1;
  if (status === "IN_PROGRESS" || status === "REVISION_REQUESTED") return 1;
  if (status === "CONTENT_SUBMITTED" || status === "CANCELLATION_REQUESTED") return 2;
  if (status === "APPROVED") return 3;
  if (status === "PUBLISHED") return 4;
  return 5;
}

function Timeline({
  status,
  createdAt,
  due,
  events,
  advertiserName,
}: {
  status: OrderStatus;
  createdAt: Date;
  due: Date;
  events: Array<{ type: string; createdAt: Date }>;
  advertiserName: string;
}) {
  const latestEvent = (type: string) => [...events].reverse().find((event) => event.type === type)?.createdAt;
  const started = latestEvent("STARTED");
  const draftSent = latestEvent("CONTENT_SUBMITTED");
  const approved = latestEvent("CONTENT_APPROVED");
  const published = latestEvent("FINAL_URL_SUBMITTED");
  const complete = latestEvent("COMPLETED");
  const activeIndex = progressIndex(status);
  const steps = [
    { label: `Paid by ${advertiserName.split(" ")[0]}`, date: formatDate(createdAt), complete: true },
    { label: status === "REVISION_REQUESTED" ? "Revise and resend draft" : "Send draft", date: started ? formatDate(started) : `Due ${formatDate(due)}`, complete: status !== "REVISION_REQUESTED" && Boolean(draftSent || approved || published || complete), active: status === "CONFIRMED" || status === "IN_PROGRESS" || status === "REVISION_REQUESTED" },
    { label: "Advertiser approves", date: approved ? formatDate(approved) : "", complete: Boolean(approved || published || complete), active: status === "CONTENT_SUBMITTED" },
    { label: "Publish and share the link", date: published ? formatDate(published) : "", complete: Boolean(published || complete), active: status === "APPROVED" },
    { label: "Done", date: complete ? formatDate(complete) : "", complete: Boolean(complete), active: status === "PUBLISHED" },
  ];
  if (status === "COMPLETED") steps.forEach((step) => { step.complete = true; step.active = false; });

  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5" aria-labelledby="progress-heading">
      <h2 id="progress-heading" className="text-[15px] font-bold text-[#12211c]">Progress</h2>
      {status === "CANCELLATION_REQUESTED" && <p className="mt-3 rounded-lg bg-[#fff7e8] px-3 py-2 text-[12px] leading-5 text-[#805d1c]">Your cancellation request is awaiting review.</p>}
      <ol className="mt-4 space-y-0">
        {steps.map((step, index) => (
          <li key={step.label} className="relative flex min-h-[60px] gap-3">
            {index < steps.length - 1 && <span aria-hidden="true" className="absolute left-[10px] top-6 h-[calc(100%-12px)] w-px bg-[#dce5df]" />}
            <span className={`relative z-10 grid size-[22px] shrink-0 place-items-center rounded-full ${step.complete ? "bg-[#0e8062] text-white" : step.active ? "border-2 border-[#0e8062] bg-white text-[#0e8062]" : "border-2 border-[#d0ddd5] bg-white text-transparent"}`}>
              {step.complete ? <Check size={13} strokeWidth={3} /> : step.active ? <Circle size={8} fill="currentColor" /> : null}
            </span>
            <div className="min-w-0 pb-3">
              <p className={`text-[13px] ${step.active || step.complete ? "font-bold text-[#12211c]" : "font-medium text-[#52645c]"}`}>{step.label}</p>
              {step.date && <p className="mt-0.5 text-[12px] text-[#718078]">{step.date}</p>}
            </div>
          </li>
        ))}
      </ol>
      <span className="sr-only">Progress stage {activeIndex + 1} of 5</span>
    </section>
  );
}

export default function PublisherOrderDetailsPage({ params }: { params: Promise<{ orderId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-full animate-pulse bg-[#f2f7f4]" aria-busy="true" />}>
      <PublisherOrderDetails params={params} />
    </Suspense>
  );
}

async function PublisherOrderDetails({ params }: { params: Promise<{ orderId: string }> }) {
  await connection();
  const [publisher, { orderId }] = await Promise.all([requirePublisherProfile(), params]);

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      paymentStatus: "PAID",
      website: { publisherProfile: { userId: publisher.id } },
    },
    select: {
      id: true,
      websiteNameSnapshot: true,
      websiteUrlSnapshot: true,
      serviceNameSnapshot: true,
      serviceDescriptionSnapshot: true,
      publishingGuidelinesSnapshot: true,
      additionalConditionsSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      agreedDeliveryTimeDays: true,
      agreedContentWritingIncluded: true,
      agreedLinkType: true,
      agreedNumberOfLinks: true,
      topic: true,
      targetUrl: true,
      anchorText: true,
      contentRequirements: true,
      additionalInstructions: true,
      status: true,
      publicationUrl: true,
      createdAt: true,
      paymentCapturedAt: true,
      walletTransactions: {
        where: { type: { in: ["ORDER_EARNING", "REFUND_DEDUCTION"] } },
        select: { type: true, status: true, amount: true, currency: true },
      },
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
      advertiser: { select: { fullName: true, email: true } },
    },
  });
  if (!order) notFound();

  const earningRows = order.walletTransactions.filter((transaction) => transaction.type === "ORDER_EARNING");
  const refundTotal = order.walletTransactions
    .filter((transaction) => transaction.type === "REFUND_DEDUCTION" && transaction.status === "COMPLETED")
    .reduce((total, transaction) => total + Number(transaction.amount), 0);
  const earningTotal = earningRows.length
    ? Math.max(0, earningRows.reduce((total, transaction) => total + Number(transaction.amount), 0) - refundTotal)
    : Number(order.agreedPrice);
  const currency = earningRows[0]?.currency ?? order.agreedCurrency;
  const due = dueDate(order);
  const revisionCount = order.fulfillmentEvents.filter((event) => event.type === "REVISION_REQUESTED").length;
  const latestContent = [...order.fulfillmentEvents].reverse().find((event) => event.type === "CONTENT_SUBMITTED");
  const activeIndex = progressIndex(order.status);
  const isDraftStage = order.status === "CONFIRMED" || order.status === "IN_PROGRESS" || order.status === "REVISION_REQUESTED";
  const isTerminal = order.status === "COMPLETED" || order.status === "CANCELLED" || order.status === "CANCELLATION_REQUESTED";
  const subject = encodeURIComponent(`Order ${shortOrderId(order.id)} · ${order.topic?.trim() || order.websiteNameSnapshot}`);
  const body = encodeURIComponent(`Hi ${order.advertiser.fullName},\n\nI'm contacting you about order ${shortOrderId(order.id)} for ${order.websiteNameSnapshot}.\n\n`);

  return (
    <main className="min-h-full w-full bg-[#f2f7f4] px-4 py-5 text-[#12211c] antialiased sm:px-6 lg:px-8">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href="/publisher/orders" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52645c] hover:text-[#0e7a5a]"><ArrowLeft size={15} /> Orders</Link>
          <h1 className="mt-2 break-words text-[26px] font-bold leading-tight tracking-[-0.7px]">{order.topic?.trim() || order.websiteNameSnapshot}</h1>
          <p className="mt-2 text-[13px] text-[#52645c]">For {order.advertiser.fullName}, due {formatDate(due)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a href={`mailto:${order.advertiser.email}?subject=${subject}&body=${body}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d0ddd5] bg-white px-3.5 text-[12px] font-bold text-[#20372d] hover:bg-[#f8fbf9] sm:px-4 sm:text-[13px]"><MessageSquare size={15} /> <span className="hidden sm:inline">Message advertiser</span><span className="sm:hidden">Message</span></a>
          <Link href="/publisher/requests" aria-label="Requests and notifications" title="Requests and notifications" className="grid size-11 place-items-center rounded-xl border border-[#d0ddd5] bg-white text-[#19382d] hover:bg-[#f8fbf9]"><Bell size={18} /></Link>
        </div>
      </header>

      <nav aria-label="Order progress" className="mt-6 overflow-x-auto pb-1">
        <ol className="flex min-w-[600px] items-center">
          {progressLabels.map((label, index) => {
            const complete = order.status === "COMPLETED" || index < activeIndex;
            const active = order.status !== "COMPLETED" && index === activeIndex;
            return (
              <li key={label} className="flex min-w-0 flex-1 items-center last:flex-none">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${complete ? "bg-[#0e8062] text-white" : active ? "bg-[#0e8062] text-white" : "bg-[#e5ece8] text-[#52645c]"}`}>
                    {complete ? <Check size={13} strokeWidth={3} /> : index + 1}
                  </span>
                  <span className={`text-[13px] ${active || complete ? "font-semibold text-[#20372d]" : "text-[#52645c]"}`}>{label}</span>
                </div>
                {index < progressLabels.length - 1 && <span className={`mx-3 h-px min-w-4 flex-1 ${complete ? "bg-[#0e8062]" : "bg-[#d0ddd5]"}`} />}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {order.status === "CONFIRMED" ? (
            <PublisherStartOrderButton orderId={order.id} />
          ) : isDraftStage ? (
            <PublisherDraftSubmission
              orderId={order.id}
              initialContent={latestContent ? { contentUrl: latestContent.contentUrl, contentText: latestContent.contentText, feedback: latestContent.feedback } : undefined}
            />
          ) : order.status === "APPROVED" ? (
            <PublisherLiveUrlForm orderId={order.id} />
          ) : order.status === "CONTENT_SUBMITTED" || order.status === "PUBLISHED" ? (
            <section className="rounded-2xl border border-[#dce5df] bg-white p-5 sm:p-6">
              <h2 className="text-[16px] font-bold text-[#12211c]">{order.status === "PUBLISHED" ? "Live link submitted" : "Draft sent to advertiser"}</h2>
              <p className="mt-2 text-[13px] leading-5 text-[#52645c]">{order.status === "PUBLISHED" ? "The advertiser is reviewing the live placement." : "The advertiser will review your draft and either approve it or request changes."}</p>
              {order.publicationUrl && <a href={order.publicationUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-[13px] font-semibold text-[#0e7a5a]">{order.publicationUrl}</a>}
              {latestContent?.contentUrl && order.status === "CONTENT_SUBMITTED" && <a href={latestContent.contentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-[13px] font-semibold text-[#0e7a5a]">View submitted draft</a>}
            </section>
          ) : order.status === "CANCELLATION_REQUESTED" ? (
            <section className="rounded-2xl border border-[#ead8ad] bg-[#fffaf0] p-5"><h2 className="text-[15px] font-bold text-[#805d1c]">Cancellation request under review</h2><p className="mt-1 text-[13px] text-[#6f5a32]">The advertiser or support team will review the request.</p></section>
          ) : (
            <section className="rounded-2xl border border-[#dce5df] bg-white p-5"><h2 className="text-[15px] font-bold">Order complete</h2><p className="mt-1 text-[13px] text-[#52645c]">This order has been completed.</p></section>
          )}

          <section className="rounded-2xl border border-[#dce5df] bg-white p-5 sm:p-6" aria-labelledby="brief-heading">
            <h2 id="brief-heading" className="text-[16px] font-bold text-[#12211c]">Brief</h2>
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
              <BriefDetail label="Topic">{order.topic?.trim() || "Not provided"}</BriefDetail>
              <BriefDetail label="Target URL">{order.targetUrl?.replace(/^https?:\/\//, "") || "Not provided"}</BriefDetail>
              <BriefDetail label="Anchor text">{order.anchorText?.trim() || "Not provided"}</BriefDetail>
              <BriefDetail label="Links">{order.agreedNumberOfLinks ? `Up to ${order.agreedNumberOfLinks}, ${order.agreedLinkType.toLowerCase()}` : order.agreedLinkType.toLowerCase()}</BriefDetail>
              <div className="sm:col-span-2 xl:col-span-2"><BriefDetail label="Coverage">{order.contentRequirements || order.serviceDescriptionSnapshot}</BriefDetail></div>
              <div className="sm:col-span-2 xl:col-span-2"><BriefDetail label="Avoid">{order.additionalInstructions || order.additionalConditionsSnapshot || "No additional restrictions"}</BriefDetail></div>
              {order.publishingGuidelinesSnapshot && <div className="sm:col-span-2 xl:col-span-4"><BriefDetail label="Publishing guidelines">{order.publishingGuidelinesSnapshot}</BriefDetail></div>}
            </dl>
          </section>

          {order.fulfillmentEvents.length > 0 && <FulfillmentHistory events={order.fulfillmentEvents} />}
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-[#dce5df] bg-white p-5" aria-labelledby="order-summary-heading">
            <h2 id="order-summary-heading" className="text-[15px] font-bold text-[#12211c]">Order {shortOrderId(order.id)}</h2>
            <dl className="mt-3 divide-y divide-[#e8eeea] text-[13px]">
              <SummaryLine label="You earn" value={formatPrice(earningTotal, currency)} />
              <SummaryLine label="Due" value={formatDate(due)} />
              <SummaryLine label="Writing" value={order.agreedContentWritingIncluded ? "Included" : "Not included"} />
              <SummaryLine label="Changes used" value={String(revisionCount)} />
            </dl>
          </section>
          <Timeline status={order.status} createdAt={order.paymentCapturedAt ?? order.createdAt} due={due} events={order.fulfillmentEvents} advertiserName={order.advertiser.fullName} />
          {!isTerminal && <PublisherCancellationRequest orderId={order.id} />}
        </aside>
      </div>
    </main>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"><dt className="text-[#52645c]">{label}</dt><dd className="text-right font-bold tabular-nums text-[#12211c]">{value}</dd></div>;
}

function BriefDetail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0"><dt className="text-[12px] text-[#52645c]">{label}</dt><dd className="mt-1 break-words [overflow-wrap:anywhere] text-[13px] font-semibold leading-5 text-[#12211c]">{children}</dd></div>;
}
