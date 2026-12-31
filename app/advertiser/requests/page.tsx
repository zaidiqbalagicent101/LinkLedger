import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowUpRight,
  ArrowLeft,
  Bell,
  CheckCircle2,
  LockKeyhole,
  MessageSquareText,
  ShoppingCart,
} from "lucide-react";
import {
  AdvertiserCancelRequestForm,
  AdvertiserProposalResponseForm,
} from "@/components/CollaborationForms";
import { BuyNowButton } from "@/components/advertiser/BuyNowButton";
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
        targetUrl: true,
        anchorText: true,
        status: true,
        publisherResponse: true,
        revisedPrice: true,
        revisedCurrency: true,
        revisedTerms: true,
        revisedAt: true,
        createdAt: true,
        website: {
          select: {
            publisherProfile: {
              select: { publisherName: true },
            },
          },
        },
        service: {
          select: {
            deliveryTimeDays: true,
            isActive: true,
            archivedAt: true,
          },
        },
        order: {
          select: {
            id: true,
            originalPrice: true,
            originalCurrency: true,
            originalDeliveryTimeDays: true,
            originalLinkType: true,
            originalMaximumLinks: true,
            agreedPrice: true,
            agreedCurrency: true,
            agreedDeliveryTimeDays: true,
            agreedLinkType: true,
            agreedNumberOfLinks: true,
            paymentStatus: true,
          },
        },
      },
    }),
  ]);

  const requestedId = Array.isArray(query.requestId)
    ? query.requestId[0]
    : query.requestId;

  const canRespond = (request: (typeof requests)[number]) =>
    request.status === "NEGOTIATION" &&
    request.revisedPrice !== null;

  const featuredAcceptedRequest = requests.find(
    (request) =>
      request.id === requestedId &&
      request.status === "ACCEPTED" &&
      request.order !== null
  );
  const acceptedRequest = featuredAcceptedRequest?.order
    ? { ...featuredAcceptedRequest, order: featuredAcceptedRequest.order }
    : null;

  const featuredRequest = acceptedRequest ? undefined :
    requests.find(
      (request) => request.id === requestedId && canRespond(request)
    ) ?? requests.find(canRespond);

  const featuredId = acceptedRequest?.id ?? featuredRequest?.id;
  const otherRequests = featuredId
    ? requests.filter((request) => request.id !== featuredId)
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
        {acceptedRequest ? (
          <Link href="/advertiser/requests" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] hover:text-[#0e7a5a]">
            <ArrowLeft size={16} /> Requests
          </Link>
        ) : (
          <h1 className="text-[28px] font-bold tracking-[-0.5px]">Requests</h1>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {!acceptedRequest && (
            <Link
              href="/advertiser/marketplace"
              className="inline-flex min-h-11 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[13px] font-semibold text-[#34443d] hover:bg-[#f8faf8]"
            >
              Find websites
            </Link>
          )}

          <Link
            href="/advertiser/cart"
            aria-label="Shopping cart"
            className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]"
          >
            <ShoppingCart size={16} />
          </Link>

          <Link
            href="/advertiser/notifications"
            aria-label="Notifications"
            className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]"
          >
            <Bell size={16} />
          </Link>
        </div>
      </header>

      {acceptedRequest && (
        <FeaturedAcceptedDeal
          request={acceptedRequest}
          formatPrice={formatPrice}
        />
      )}

      {featuredRequest && (
        <FeaturedCounterOffer
          request={featuredRequest}
          formatPrice={formatPrice}
          offerHref={getOfferHref(featuredRequest)}
        />
      )}

      {otherRequests.length > 0 ? (
        <section className="mt-5 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
          <div className="grid min-w-[660px] grid-cols-[minmax(0,1.7fr)_140px_190px_120px] items-center gap-4 border-b border-[#e7ede9] bg-[#f2f7f4] px-4 py-3 text-[12px] font-semibold text-[#718078] sm:px-5">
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
                    !request.service.archivedAt
                );

                const offerHref = getOfferHref(request);

                return (
                  <div
                    key={request.id}
                    className="grid min-w-[660px] grid-cols-[minmax(0,1.7fr)_140px_190px_120px] items-center gap-4 px-4 py-4 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <WebsiteMark name={request.websiteNameSnapshot} />

                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold">
                          {request.topic}
                        </p>
                        <p className="truncate text-[12px] text-[#718078]">
                          {request.websiteNameSnapshot},{" "}
                          {request.serviceNameSnapshot}
                        </p>
                      </div>
                    </div>

                    <p className="text-right text-[14px] font-semibold tabular-nums">
                      {formatPrice(
                        Number(request.proposedBudget),
                        request.proposedCurrency
                      )}
                    </p>

                    <span
                      className={`w-fit rounded-full px-3 py-1.5 text-[12px] font-semibold ${
                        statusClass[request.status] ??
                        "bg-[#edf1ee] text-[#68776f]"
                      }`}
                    >
                      {statusLabel[request.status] ?? request.status}
                    </span>

                    <div className="flex justify-end">
                      {request.status === "PENDING" ? (
                        <AdvertiserCancelRequestForm requestId={request.id} />
                      ) : serviceAvailable &&
                        (request.status === "REJECTED" ||
                          request.status === "CANCELLED") ? (
                        <Link
                          href={offerHref}
                          className="text-[12px] font-semibold text-[#0e7a5a] hover:underline"
                        >
                          Send a new offer
                        </Link>
                      ) : request.status === "NEGOTIATION" &&
                        canRespond(request) ? (
                        <Link
                          href={`/advertiser/requests?requestId=${request.id}#counter-offer`}
                          className="inline-flex min-h-10 items-center rounded-lg border border-[#dce7e0] px-3.5 text-[12px] font-semibold hover:bg-[#f6f8f7]"
                        >
                          Review
                        </Link>
                      ) : null}
                    </div>

                    {request.status === "NEGOTIATION" &&
                      request.revisedTerms && (
                        <div className="col-span-4 -mt-2 pl-12 text-[12px] leading-5 text-[#718078]">
                          {request.revisedTerms}
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : !featuredRequest ? (
        <section className="rounded-xl border border-dashed border-[#cbdcd1] bg-white px-6 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]">
            <MessageSquareText size={22} />
          </div>

          <h2 className="mt-4 text-[17px] font-semibold">
            No requests yet
          </h2>

          <p className="mt-1 text-[14px] text-[#718078]">
            Offers and publisher replies will appear here.
          </p>

          <Link
            href="/advertiser/marketplace"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#0e7a5a] px-4 text-[13px] font-semibold !text-white hover:bg-[#0a6090]"
          >
            Find websites
            <ArrowUpRight size={14} />
          </Link>
        </section>
      ) : null}
    </main>
  );
}

function FeaturedAcceptedDeal({
  request,
  formatPrice,
}: {
  request: {
    id: string;
    topic: string;
    websiteNameSnapshot: string;
    serviceNameSnapshot: string;
    targetUrl: string;
    anchorText: string;
    order: {
      id: string;
      originalPrice: unknown;
      originalCurrency: string;
      originalDeliveryTimeDays: number;
      originalLinkType: string;
      originalMaximumLinks: number | null;
      agreedPrice: unknown;
      agreedCurrency: string;
      agreedDeliveryTimeDays: number;
      agreedLinkType: string;
      agreedNumberOfLinks: number | null;
      paymentStatus: string;
    };
  };
  formatPrice: (amount: number, currency: string) => string;
}) {
  const agreedPrice = formatPrice(
    Number(request.order.agreedPrice),
    request.order.agreedCurrency
  );
  const linkLabel = (count: number | null, type: string) =>
    `${count ?? "—"} ${type === "NOT_APPLICABLE" ? "" : type.toLowerCase()}`.trim();

  return (
    <>
      <div className="mb-5 flex items-start gap-3 rounded-xl bg-[#e2f4e9] px-4 py-4 text-[#176b4c] sm:px-5">
        <CheckCircle2 className="mt-0.5 shrink-0" size={19} />
        <div>
          <p className="text-[13px] font-semibold">Both sides accepted</p>
          <p className="mt-0.5 text-[13px] text-[#34443d]">
            Pay to start the order. The publisher will begin once payment is confirmed.
          </p>
        </div>
      </div>

      <h1 className="mb-1 text-[25px] font-bold leading-tight text-[#17251f] sm:text-[28px]">
        You agreed on {agreedPrice}
      </h1>
      <p className="mb-5 text-[14px] text-[#52645d]">
        {request.topic}, by {request.websiteNameSnapshot}
      </p>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold">Agreed terms</h2>
            <p className="mt-1 text-[13px] text-[#718078]">
              These replace the listed terms for this order only.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#dfe7e2]">
              <div className="grid grid-cols-[minmax(70px,1fr)_1fr_1fr] bg-[#f2f7f4] px-4 py-3 text-[12px] font-semibold text-[#718078]">
                <span />
                <span className="text-right">Listed</span>
                <span className="text-right">Agreed</span>
              </div>
              <AcceptedTermRow
                label="Price"
                listed={formatPrice(Number(request.order.originalPrice), request.order.originalCurrency)}
                agreed={agreedPrice}
              />
              <AcceptedTermRow
                label="Delivery"
                listed={`${request.order.originalDeliveryTimeDays} days`}
                agreed={`${request.order.agreedDeliveryTimeDays} days`}
              />
              <AcceptedTermRow
                label="Links"
                listed={linkLabel(request.order.originalMaximumLinks, request.order.originalLinkType)}
                agreed={linkLabel(request.order.agreedNumberOfLinks, request.order.agreedLinkType)}
                last
              />
            </div>
          </section>

          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold">Brief</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <AcceptedBrief label="Topic" value={request.topic} />
              <AcceptedBrief label="Target URL" value={request.targetUrl} />
              <AcceptedBrief label="Anchor text" value={request.anchorText} />
            </dl>
            <p className="mt-4 text-[12px] text-[#718078]">{request.serviceNameSnapshot}</p>
          </section>
        </div>

        <aside className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
          <h2 className="text-[16px] font-semibold">Start the order</h2>
          <dl className="mt-4 divide-y divide-[#edf1ee] text-[13px]">
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#718078]">Agreed price</dt>
              <dd className="font-semibold tabular-nums">{agreedPrice}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#718078]">Total</dt>
              <dd className="font-semibold tabular-nums">{agreedPrice}</dd>
            </div>
          </dl>
          <div className="mt-4">
            <BuyNowButton
              orderId={request.order.id}
              alreadyPurchased={request.order.paymentStatus === "PAID"}
              payLabel={`Pay ${agreedPrice}`}
            />
          </div>
          <p className="mt-4 text-[13px] leading-5 text-[#52645d]">
            LinkLedger holds the payment until you confirm the live article.
          </p>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#718078]">
            <LockKeyhole size={13} /> Secure checkout
          </p>
        </aside>
      </div>
    </>
  );
}

function AcceptedTermRow({
  label,
  listed,
  agreed,
  last = false,
}: {
  label: string;
  listed: string;
  agreed: string;
  last?: boolean;
}) {
  return (
    <div className={`grid grid-cols-[minmax(70px,1fr)_1fr_1fr] items-center gap-2 px-4 py-3 text-[13px] ${last ? "" : "border-b border-[#edf1ee]"}`}>
      <span>{label}</span>
      <span className="text-right tabular-nums">{listed}</span>
      <span className="text-right font-semibold tabular-nums">{agreed}</span>
    </div>
  );
}

function AcceptedBrief({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-[#718078]">{label}</dt>
      <dd className="mt-1 break-all text-[13px] font-medium text-[#20372d]">{value}</dd>
    </div>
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
    website: {
      publisherProfile: { publisherName: string };
    } | null;
  };
  formatPrice: (amount: number, currency: string) => string;
  offerHref: string;
}) {
  const requestedDelivery =
    request.additionalInstructions.match(
      /Requested delivery:\s*(\d{1,3})\s*days/i
    )?.[1];

  const revisedDelivery =
    request.revisedTerms?.match(/(\d{1,3})\s*days?/i)?.[1] ??
    requestedDelivery;

  const revisedCurrency =
    request.revisedCurrency ?? request.originalCurrency;

  const expiry = request.revisedAt
    ? new Date(
        request.revisedAt.getTime() + COUNTER_OFFER_WINDOW_MS
      )
    : null;

  return (
    <article
      id="counter-offer"
      className="rounded-xl border border-[#dfe7e2] bg-white p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <WebsiteMark name={request.websiteNameSnapshot} />

          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold">
              {request.topic}
            </h2>
            <p className="truncate text-[12px] text-[#718078]">
              {request.websiteNameSnapshot},{" "}
              {request.serviceNameSnapshot}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-[#fff2d8] px-3 py-1.5 text-[12px] font-semibold text-[#98620d]">
          Counter-offer
        </span>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-[#dfe7e2]">
        <div className="grid grid-cols-4 items-center gap-2 bg-[#f2f7f4] px-3 py-2.5 text-[12px] font-semibold text-[#718078] sm:px-4">
          <span />
          <span className="text-right">Listed</span>
          <span className="text-right">You offered</span>
          <span className="text-right">They propose</span>
        </div>

        <ComparisonRow
          label="Price"
          listed={formatPrice(
            Number(request.originalPrice),
            request.originalCurrency
          )}
          offered={formatPrice(
            Number(request.proposedBudget),
            request.proposedCurrency
          )}
          proposed={formatPrice(
            Number(request.revisedPrice),
            revisedCurrency
          )}
        />

        <ComparisonRow
          label="Delivery"
          listed={
            request.service
              ? `${request.service.deliveryTimeDays} days`
              : "—"
          }
          offered={
            requestedDelivery ? `${requestedDelivery} days` : "—"
          }
          proposed={
            revisedDelivery ? `${revisedDelivery} days` : "—"
          }
          last
        />
      </div>

      {request.publisherResponse && (
        <div className="mt-3 max-w-[560px] rounded-xl bg-[#edf5f0] px-3.5 py-3 text-[13px] leading-6 text-[#34443d]">
          <p className="whitespace-pre-wrap">
            {request.publisherResponse}
          </p>
        </div>
      )}

      <p className="mt-2 text-[12px] text-[#718078]">
        {request.website?.publisherProfile.publisherName ?? "Publisher"}
        {request.revisedAt
          ? `, ${request.revisedAt.toLocaleDateString("en", {
              day: "numeric",
              month: "long",
            })}`
          : ""}
      </p>

      {/* Counter-offer action buttons */}
      <div className="mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
        <AdvertiserProposalResponseForm
          requestId={request.id}
          acceptLabel={`Accept ${formatPrice(
            Number(request.revisedPrice),
            revisedCurrency
          )}`}
          rejectLabel="Decline"
        />

        {request.publisherWebsiteId &&
          request.publisherServiceId && (
            <Link
              href={offerHref}
               className="inline-flex min-h-11 shrink-0 items-center justify-center self-center rounded-full border border-[#163f7a] bg-[#163f7a] px-4 text-[13px] font-semibold !text-white transition-colors hover:border-[#0f2f5c] hover:bg-[#0f2f5c]"
            >
              Send another offer
            </Link>
          )}
      </div>

      {expiry && (
        <p className="mt-3 text-[12px] text-[#718078]"> 
          This offer expires on{" "}
          {expiry.toLocaleDateString("en", {
            day: "numeric",
            month: "long",
          })}
          .
        </p>
      )}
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
    <div
      className={`grid grid-cols-4 items-center gap-2 px-3 py-3 text-[12px] sm:px-4 sm:text-[13px] ${
        last ? "" : "border-b border-[#edf1ee]"
      }`}
    >
      <span className="font-medium text-[#34443d]">{label}</span>
      <span className="text-right tabular-nums">{listed}</span>
      <span className="text-right tabular-nums">{offered}</span>
      <span className="text-right font-bold tabular-nums">
        {proposed}
      </span>
    </div>
  );
}

function WebsiteMark({ name }: { name: string }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[12px] font-bold text-[#0e7a5a]">
      {name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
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
