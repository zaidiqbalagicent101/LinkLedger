import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Bell,
  MessageSquareText,
  ShoppingCart,
} from "lucide-react";
import {
  AdvertiserCancelRequestForm,
  AdvertiserProposalResponseForm,
} from "@/components/CollaborationForms";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const COUNTER_OFFER_WINDOW_MS = 5 * 24 * 60 * 60 * 1000;

export default function AdvertiserRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ requestId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-full animate-pulse bg-[#f3f7f4]" />}>
      <AdvertiserRequestsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdvertiserRequestsContent({
  searchParams,
}: {
  searchParams: Promise<{ requestId?: string | string[] }>;
}) {
  await connection();
  const user = await requireRole("ADVERTISER");
  const [query, requests] = await Promise.all([
    searchParams,
    prisma.collaborationRequest.findMany({
      where: { advertiserId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        publisherWebsiteId: true,
        publisherServiceId: true,
        websiteNameSnapshot: true,
        websiteUrlSnapshot: true,
        serviceNameSnapshot: true,
        originalPrice: true,
        originalCurrency: true,
        topic: true,
        proposedBudget: true,
        proposedCurrency: true,
        additionalInstructions: true,
        status: true,
        publisherResponse: true,
        revisedPrice: true,
        revisedCurrency: true,
        revisedTerms: true,
        revisedAt: true,
        createdAt: true,
        website: {
          select: { publisherProfile: { select: { publisherName: true } } },
        },
        service: {
          select: {
            deliveryTimeDays: true,
            isActive: true,
            archivedAt: true,
          },
        },
      },
    }),
  ]);

  const requestedId = Array.isArray(query.requestId) ? query.requestId[0] : query.requestId;
  const canRespond = (request: (typeof requests)[number]) =>
    request.status === "NEGOTIATION" &&
    request.revisedPrice !== null;
  const featuredRequest =
    requests.find((request) => request.id === requestedId && canRespond(request)) ??
    requests.find(canRespond);
  const otherRequests = featuredRequest
    ? requests.filter((request) => request.id !== featuredRequest.id)
    : requests;

  const statusLabel: Record<string, string> = {
    PENDING: "Waiting for publisher",
    ACCEPTED: "Accepted",
    REJECTED: "Declined",
    NEGOTIATION: "Counter-offer",
    CANCELLED: "Cancelled",
  };
  const statusClass: Record<string, string> = {
    PENDING: "bg-[#edf1f2] text-[#52636b]",
    ACCEPTED: "bg-[#e6f4eb] text-[#16734e]",
    REJECTED: "bg-[#fde9e7] text-[#b42318]",
    NEGOTIATION: "bg-[#fff2d8] text-[#98620d]",
    CANCELLED: "bg-[#edf1ee] text-[#68776f]",
  };

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-5 text-[#17251f] antialiased sm:px-6 lg:px-8">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-[25px] font-bold tracking-[-0.5px]">Requests</h1>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/advertiser/marketplace" className="inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-3 text-[11px] font-semibold text-[#34443d] hover:bg-[#f8faf8] sm:px-4 sm:text-[12px]">
            Find websites
          </Link>
          <Link href="/advertiser/cart" aria-label="Shopping cart" className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]">
            <ShoppingCart size={16} />
          </Link>
          <Link href="/advertiser/notifications" aria-label="Notifications" className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]">
            <Bell size={16} />
          </Link>
        </div>
      </header>

      {featuredRequest && (
        <FeaturedCounterOffer
          request={featuredRequest}
          formatPrice={formatPrice}
          offerHref={getOfferHref(featuredRequest)}
        />
      )}

      {otherRequests.length > 0 ? (
        <section className="mt-5 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
          <div className="grid min-w-[660px] grid-cols-[minmax(0,1.7fr)_140px_190px_120px] items-center gap-4 border-b border-[#e7ede9] bg-[#f2f7f4] px-4 py-3 text-[10px] font-semibold text-[#718078] sm:px-5">
            <h2>Other requests</h2>
            <span className="text-right">Your offer</span>
            <span>Status</span>
            <span />
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[660px] divide-y divide-[#edf1ee]">
              {otherRequests.map((request) => {
                const serviceAvailable = Boolean(
                  request.publisherWebsiteId &&
                    request.publisherServiceId &&
                    request.service?.isActive &&
                    !request.service.archivedAt,
                );
                const offerHref = getOfferHref(request);

                return (
                  <div key={request.id} className="grid min-w-[660px] grid-cols-[minmax(0,1.7fr)_140px_190px_120px] items-center gap-4 px-4 py-3 sm:px-5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <WebsiteMark name={request.websiteNameSnapshot} />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold">{request.topic}</p>
                        <p className="truncate text-[10px] text-[#718078]">{request.websiteNameSnapshot}, {request.serviceNameSnapshot}</p>
                      </div>
                    </div>
                    <p className="text-right text-[11px] font-semibold tabular-nums">{formatPrice(Number(request.proposedBudget), request.proposedCurrency)}</p>
                    <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass[request.status] ?? "bg-[#edf1ee] text-[#68776f]"}`}>
                      {statusLabel[request.status] ?? request.status}
                    </span>
                    <div className="flex justify-end">
                      {request.status === "PENDING" ? (
                        <AdvertiserCancelRequestForm requestId={request.id} />
                      ) : serviceAvailable && (request.status === "REJECTED" || request.status === "CANCELLED") ? (
                        <Link href={offerHref} className="text-[10px] font-semibold text-[#0e7a5a] hover:underline">Send a new offer</Link>
                      ) : request.status === "NEGOTIATION" && canRespond(request) ? (
                        <Link href={`/advertiser/requests?requestId=${request.id}#counter-offer`} className="inline-flex min-h-9 items-center rounded-lg border border-[#dce7e0] px-3 text-[10px] font-semibold hover:bg-[#f6f8f7]">Review</Link>
                      ) : null}
                    </div>
                    {request.status === "NEGOTIATION" && request.revisedTerms && (
                      <div className="col-span-4 -mt-2 pl-12 text-[10px] leading-5 text-[#718078]">{request.revisedTerms}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : !featuredRequest ? (
        <section className="rounded-xl border border-dashed border-[#cbdcd1] bg-white px-6 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]"><MessageSquareText size={22} /></div>
          <h2 className="mt-4 text-[15px] font-semibold">No requests yet</h2>
          <p className="mt-1 text-[12px] text-[#718078]">Offers and publisher replies will appear here.</p>
          <Link href="/advertiser/marketplace" className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0e7a5a] px-3 text-[11px] font-semibold text-white hover:bg-[#0a6149]">Find websites <ArrowUpRight size={13} /></Link>
        </section>
      ) : null}
    </main>
  );
}

function FeaturedCounterOffer({
  request,
  formatPrice,
  offerHref,
}: {
  request: {
    id: string;
    publisherWebsiteId: string | null;
    publisherServiceId: string | null;
    websiteNameSnapshot: string;
    serviceNameSnapshot: string;
    originalPrice: unknown;
    originalCurrency: string;
    topic: string;
    proposedBudget: unknown;
    proposedCurrency: string;
    additionalInstructions: string;
    publisherResponse: string | null;
    revisedPrice: unknown;
    revisedCurrency: string | null;
    revisedTerms: string | null;
    revisedAt: Date | null;
    service: { deliveryTimeDays: number } | null;
    website: { publisherProfile: { publisherName: string } } | null;
  };
  formatPrice: (amount: number, currency: string) => string;
  offerHref: string;
}) {
  const requestedDelivery = request.additionalInstructions.match(/Requested delivery:\s*(\d{1,3})\s*days/i)?.[1];
  const revisedDelivery = request.revisedTerms?.match(/(\d{1,3})\s*days?/i)?.[1] ?? requestedDelivery;
  const revisedCurrency = request.revisedCurrency ?? request.originalCurrency;
  const expiry = request.revisedAt
    ? new Date(request.revisedAt.getTime() + COUNTER_OFFER_WINDOW_MS)
    : null;

  return (
    <article id="counter-offer" className="rounded-xl border border-[#dfe7e2] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <WebsiteMark name={request.websiteNameSnapshot} />
          <div className="min-w-0">
            <h2 className="truncate text-[12px] font-semibold">{request.topic}</h2>
            <p className="truncate text-[10px] text-[#718078]">{request.websiteNameSnapshot}, {request.serviceNameSnapshot}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#fff2d8] px-2.5 py-1 text-[10px] font-semibold text-[#98620d]">Counter-offer</span>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-[#dfe7e2]">
        <div className="grid grid-cols-4 items-center gap-2 bg-[#f2f7f4] px-3 py-2 text-[9px] font-semibold text-[#718078] sm:px-4 sm:text-[10px]">
          <span />
          <span className="text-right">Listed</span>
          <span className="text-right">You offered</span>
          <span className="text-right">They propose</span>
        </div>
        <ComparisonRow
          label="Price"
          listed={formatPrice(Number(request.originalPrice), request.originalCurrency)}
          offered={formatPrice(Number(request.proposedBudget), request.proposedCurrency)}
          proposed={formatPrice(Number(request.revisedPrice), revisedCurrency)}
        />
        <ComparisonRow
          label="Delivery"
          listed={request.service ? `${request.service.deliveryTimeDays} days` : "—"}
          offered={requestedDelivery ? `${requestedDelivery} days` : "—"}
          proposed={revisedDelivery ? `${revisedDelivery} days` : "—"}
          last
        />
      </div>

      {request.publisherResponse && (
        <div className="mt-3 max-w-[560px] rounded-xl bg-[#edf5f0] px-3.5 py-2.5 text-[11px] leading-5 text-[#34443d]">
          <p className="whitespace-pre-wrap">{request.publisherResponse}</p>
        </div>
      )}
      <p className="mt-1.5 text-[10px] text-[#718078]">
        {request.website?.publisherProfile.publisherName ?? "Publisher"}{request.revisedAt ? `, ${request.revisedAt.toLocaleDateString("en", { day: "numeric", month: "long" })}` : ""}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <AdvertiserProposalResponseForm
          requestId={request.id}
          acceptLabel={`Accept ${formatPrice(Number(request.revisedPrice), revisedCurrency)}`}
          rejectLabel="Decline"
        />
        {request.publisherWebsiteId && request.publisherServiceId && (
          <Link href={offerHref} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#dce7e0] px-3 text-[11px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">Send another offer</Link>
        )}
      </div>
      {expiry && <p className="mt-3 text-[10px] text-[#718078]">This offer expires on {expiry.toLocaleDateString("en", { day: "numeric", month: "long" })}.</p>}
    </article>
  );
}

function ComparisonRow({
  label,
  listed,
  offered,
  proposed,
  last = false,
}: {
  label: string;
  listed: string;
  offered: string;
  proposed: string;
  last?: boolean;
}) {
  return (
    <div className={`grid grid-cols-4 items-center gap-2 px-3 py-2.5 text-[10px] sm:px-4 sm:text-[11px] ${last ? "" : "border-b border-[#edf1ee]"}`}>
      <span className="font-medium text-[#34443d]">{label}</span>
      <span className="text-right tabular-nums">{listed}</span>
      <span className="text-right tabular-nums">{offered}</span>
      <span className="text-right font-bold tabular-nums">{proposed}</span>
    </div>
  );
}

function WebsiteMark({ name }: { name: string }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[10px] font-bold text-[#0e7a5a]">{name.trim().slice(0, 2).toUpperCase()}</span>;
}

function getOfferHref(request: {
  publisherWebsiteId: string | null;
  publisherServiceId: string | null;
}) {
  return request.publisherWebsiteId && request.publisherServiceId
    ? `/advertiser/marketplace/${request.publisherWebsiteId}/offer/${request.publisherServiceId}`
    : "/advertiser/marketplace";
}

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
