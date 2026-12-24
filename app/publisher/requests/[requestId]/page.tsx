import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bell, ArrowLeft, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { PublisherRequestResponseForm } from "@/components/CollaborationForms";
import { isCollaborationRequestExpired, getCollaborationResponseDeadline } from "@/lib/collaboration-request-policy";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const currencyFormat = (amount: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);

export default function PublisherRequestDetailsPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-full animate-pulse bg-[#f3f7f4]" />}>
      <PublisherRequestDetails params={params} />
    </Suspense>
  );
}

async function PublisherRequestDetails({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  await connection();
  const user = await requirePublisherProfile();
  const { requestId } = await params;
  const request = await prisma.collaborationRequest.findFirst({
    where: { id: requestId, website: { publisherProfile: { userId: user.id } } },
    select: {
      id: true,
      advertiserId: true,
      websiteNameSnapshot: true,
      websiteUrlSnapshot: true,
      serviceNameSnapshot: true,
      serviceTypeSnapshot: true,
      originalPrice: true,
      originalCurrency: true,
      topic: true,
      targetUrl: true,
      anchorText: true,
      proposedBudget: true,
      proposedCurrency: true,
      contentRequirements: true,
      additionalInstructions: true,
      status: true,
      publisherResponse: true,
      revisedPrice: true,
      revisedCurrency: true,
      revisedTerms: true,
      revisedAt: true,
      acceptedAt: true,
      createdAt: true,
      advertiser: { select: { fullName: true, country: true, createdAt: true } },
      service: { select: { deliveryTimeDays: true } },
    },
  });

  if (!request) notFound();

  const [ordersCompleted, ordersWithYou, ordersCancelled] = await Promise.all([
    prisma.order.count({ where: { advertiserId: request.advertiserId, status: "COMPLETED" } }),
    prisma.order.count({ where: { advertiserId: request.advertiserId, website: { publisherProfile: { userId: user.id } } } }),
    prisma.order.count({ where: { advertiserId: request.advertiserId, status: "CANCELLED" } }),
  ]);

  const listedPrice = Number(request.originalPrice);
  const offeredPrice = Number(request.proposedBudget);
  const requestedDeliveryDays = Number(request.additionalInstructions.match(/Requested delivery:\s*(\d{1,3})\s*days/i)?.[1]) || request.service?.deliveryTimeDays || 1;
  const rationale = request.additionalInstructions.match(/Offer rationale:\s*([\s\S]*?)(?:\n\n|$)/i)?.[1]?.trim() ?? "";
  const deadline = getCollaborationResponseDeadline(request.createdAt);
  const expired = isCollaborationRequestExpired(request.createdAt);
  const openForReply = request.status === "PENDING" && !expired;
  const counterOffer = request.status === "NEGOTIATION" && request.revisedPrice !== null;
  const requestSummary = (
    <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
      <h2 className="text-[15px] font-semibold">The request</h2>
      <dl className="mt-4 grid gap-x-5 gap-y-4 text-[12px] sm:grid-cols-2 xl:grid-cols-4">
        <RequestDetail label="Topic" value={request.topic} />
        <RequestDetail label="Delivery" value={`${requestedDeliveryDays} days, you list ${request.service?.deliveryTimeDays ?? "—"}`} />
        <div className="min-w-0">
          <dt className="text-[11px] text-[#718078]">Target URL</dt>
          <dd className="mt-1 break-all text-[12px] font-semibold text-[#20372d]">
            <a href={request.targetUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[#0e7a5a]">
              {request.targetUrl.replace(/^https?:\/\//, "")}
              <ArrowUpRight size={11} className="shrink-0" />
            </a>
          </dd>
        </div>
        <RequestDetail label="Anchor text" value={request.anchorText} />
        <RequestDetail label="Coverage" value={request.contentRequirements || "No content requirements provided."} wide />
        {rationale && <RequestDetail label="Message" value={rationale} wide />}
        {request.publisherResponse && <RequestDetail label="Your previous message" value={request.publisherResponse} wide />}
      </dl>
    </section>
  );

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-4 text-[#17251f] antialiased sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <Link href="/publisher/requests" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#718078] hover:text-[#0e7a5a]">
          <ArrowLeft size={16} /> Requests
        </Link>
        <Link href="/publisher/notifications" aria-label="Notifications" className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]">
          <Bell size={16} />
        </Link>
      </header>

      <section className="mt-3">
        <h1 className="text-[28px] font-bold tracking-[-0.5px] sm:text-[30px]">
          {request.advertiser.fullName} offers {currencyFormat(offeredPrice, request.proposedCurrency)}
        </h1>
        <p className="mt-1 text-[14px] text-[#718078]">
          For your {request.serviceNameSnapshot}. {openForReply ? `Expires on ${deadline.toLocaleDateString("en", { day: "numeric", month: "long" })}.` : request.status === "PENDING" ? "This offer has expired." : `Request status: ${request.status.toLowerCase()}.`}
        </p>
      </section>

      <div className="mt-5">
        {openForReply ? (
          <PublisherRequestResponseForm
            requestId={request.id}
            currency={request.originalCurrency}
            listedPrice={listedPrice}
            offeredPrice={offeredPrice}
            offeredCurrency={request.proposedCurrency}
            requestedDeliveryDays={requestedDeliveryDays}
            advertiserName={request.advertiser.fullName}
            advertiserCountry={request.advertiser.country}
            advertiserSinceYear={request.advertiser.createdAt.getFullYear()}
            ordersCompleted={ordersCompleted}
            ordersWithYou={ordersWithYou}
            ordersCancelled={ordersCancelled}
          >
            {requestSummary}
          </PublisherRequestResponseForm>
        ) : (
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-3">
              {requestSummary}
              <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 text-[14px] text-[#65726d]">
                {expired
                  ? "This offer has expired. It can no longer be changed from the publisher side."
                  : counterOffer
                    ? `You countered at ${currencyFormat(Number(request.revisedPrice), request.revisedCurrency ?? request.originalCurrency)}. Waiting for the advertiser's response.`
                    : `This request is ${request.status.toLowerCase()}; it can no longer be changed from the publisher side.`}
                {request.revisedTerms && <p className="mt-2 whitespace-pre-wrap text-[13px]">{request.revisedTerms}</p>}
                {request.acceptedAt && <p className="mt-2 text-[12px]">Accepted {request.acceptedAt.toLocaleDateString()}</p>}
              </section>
            </div>
            <aside className="space-y-3">
            <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
              <h2 className="text-[18px] font-semibold">Price</h2>
              <dl className="mt-3 divide-y divide-[#edf1ee] text-[13px]">
                <SummaryLine label="Listed price" value={currencyFormat(listedPrice, request.originalCurrency)} />
                <SummaryLine label="Their offer" value={currencyFormat(offeredPrice, request.proposedCurrency)} />
                {request.revisedPrice !== null && <SummaryLine label="Your counter" value={currencyFormat(Number(request.revisedPrice), request.revisedCurrency ?? request.originalCurrency)} strong />}
              </dl>
            </section>
            <AdvertiserSummary
              name={request.advertiser.fullName}
              country={request.advertiser.country}
              sinceYear={request.advertiser.createdAt.getFullYear()}
              ordersCompleted={ordersCompleted}
              ordersWithYou={ordersWithYou}
              ordersCancelled={ordersCancelled}
            />
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function RequestDetail({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={`min-w-0 ${wide ? "sm:col-span-2 xl:col-span-2" : ""}`}><dt className="text-[12px] text-[#718078]">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-[14px] font-semibold leading-5 text-[#20372d]">{value}</dd></div>;
}

function SummaryLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[#68776f]">{label}</dt><dd className={strong ? "font-bold tabular-nums" : "font-semibold tabular-nums"}>{value}</dd></div>;
}

function AdvertiserSummary({
  name,
  country,
  sinceYear,
  ordersCompleted,
  ordersWithYou,
  ordersCancelled,
}: {
  name: string;
  country: string;
  sinceYear: number;
  ordersCompleted: number;
  ordersWithYou: number;
  ordersCancelled: number;
}) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return (
    <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
      <h2 className="text-[18px] font-semibold">Advertiser</h2>
      <div className="mt-3 flex items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[11px] font-bold text-[#0e7a5a]">{initials || "A"}</span>
        <div className="min-w-0"><p className="truncate text-[14px] font-semibold">{name}</p><p className="mt-0.5 text-[12px] text-[#718078]">{country}, member since {sinceYear}</p></div>
      </div>
      <dl className="mt-3 divide-y divide-[#edf1ee] text-[13px]">
        <SummaryLine label="Orders completed" value={String(ordersCompleted)} />
        <SummaryLine label="Orders with you" value={String(ordersWithYou)} />
        <SummaryLine label="Orders cancelled" value={String(ordersCancelled)} />
      </dl>
    </section>
  );
}
