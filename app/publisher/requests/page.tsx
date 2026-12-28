
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bell, Inbox } from "lucide-react";
import { requirePublisherProfile } from "@/lib/auth";
import {
  getCollaborationResponseDeadline,
  isCollaborationRequestExpired,
} from "@/lib/collaboration-request-policy";
import { prisma } from "@/lib/prisma";

type PublisherRequest = {
  id: string;
  advertiser: { fullName: string };
  websiteNameSnapshot: string;
  serviceNameSnapshot: string;
  topic: string;
  originalPrice: unknown;
  originalCurrency: string;
  proposedBudget: unknown;
  proposedCurrency: string;
  status: string;
  createdAt: Date;
  revisedPrice: unknown | null;
  revisedCurrency: string | null;
  revisedAt: Date | null;
  revisedTerms: string | null;
};

type RequestView = "all" | "needs-reply" | "waiting" | "closed";

export default function PublisherRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-full animate-pulse bg-[#f3f7f4]" />}>
      <PublisherRequestsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherRequestsContent({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  await connection();
  const user = await requirePublisherProfile();

  const [query, requests] = await Promise.all([
    searchParams,
    prisma.collaborationRequest.findMany({
      where: { website: { publisherProfile: { userId: user.id } } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        websiteNameSnapshot: true,
        serviceNameSnapshot: true,
        topic: true,
        originalPrice: true,
        originalCurrency: true,
        proposedBudget: true,
        proposedCurrency: true,
        status: true,
        createdAt: true,
        revisedPrice: true,
        revisedCurrency: true,
        revisedAt: true,
        revisedTerms: true,
        advertiser: { select: { fullName: true } },
      },
    }),
  ]);

  const rawView = Array.isArray(query.view) ? query.view[0] : query.view;
  const view: RequestView =
    rawView === "all" || rawView === "waiting" || rawView === "closed" || rawView === "needs-reply"
      ? rawView
      : "all";

  const needsReply = requests.filter(
    (request) =>
      request.status === "PENDING" &&
      !isCollaborationRequestExpired(request.createdAt),
  );

  const waiting = requests.filter(
    (request) => request.status === "NEGOTIATION",
  );

  const closed = requests.filter(
    (request) =>
      ["ACCEPTED", "REJECTED", "CANCELLED"].includes(request.status) ||
      (request.status === "PENDING" &&
        isCollaborationRequestExpired(request.createdAt)),
  );

  const shown = view === "all"
    ? requests
    : view === "needs-reply"
      ? needsReply
      : view === "waiting"
        ? waiting
        : closed;

  const viewTabs: { id: RequestView; label: string; count: number }[] = [
    { id: "all", label: "All", count: requests.length },
    { id: "needs-reply", label: "Needs reply", count: needsReply.length },
    { id: "waiting", label: "Waiting on advertiser", count: waiting.length },
    { id: "closed", label: "Closed", count: closed.length },
  ];

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-5 text-[#17251f] antialiased sm:px-6 lg:px-8">

      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.6px]">
            Requests
          </h1>
          <p className="mt-1 text-[14px] text-[#718078]">
            Offers from advertisers. Reply within 5 days or they expire.
          </p>
        </div>

        <Link
          href="/publisher/notifications"
          aria-label="Notifications"
          className="grid size-11 shrink-0 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] transition-colors hover:text-[#0e7a5a]"
        >
          <Bell size={19} />
        </Link>
      </header>

      {/* Navigation tabs */}
      <nav
        aria-label="Request status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {viewTabs.map((tab) => (
          <Link
            key={tab.id}
            href={
              tab.id === "all"
                ? "/publisher/requests"
                : `/publisher/requests?view=${tab.id}`
            }
            aria-current={view === tab.id ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-[13px] font-semibold transition-colors ${
              view === tab.id
                ? "border-[#0b3025] bg-[#0b3025] !text-white"
                : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"
            }`}
          >
            {tab.label} ({tab.count})
          </Link>
        ))}
      </nav>

      {/* Requests table */}
      {shown.length ? (
        <RequestTable requests={shown} view={view} />
      ) : (
        <section className="mt-6 rounded-xl border border-dashed border-[#cbdcd1] bg-white px-5 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]">
            <Inbox size={23} />
          </div>

          <h2 className="mt-4 text-[16px] font-semibold">
            {view === "all"
              ? "No advertiser requests yet"
              : view === "needs-reply"
                ? "No requests need a reply"
              : view === "waiting"
                ? "No offers are waiting"
                : "No closed requests"}
          </h2>

          <p className="mt-1.5 text-[13px] text-[#718078]">
            New activity for your publisher profile will appear here.
          </p>
        </section>
      )}

      {/* Waiting on advertiser */}
      {view === "needs-reply" && waiting.length > 0 && (
        <section className="mt-6 space-y-3">
          {waiting.map((request) => (
            <Link
              key={request.id}
              href={`/publisher/requests/${request.id}`}
              className="flex min-h-[82px] items-center gap-3 rounded-xl border border-[#dfe7e2] bg-white px-4 py-3 transition-colors hover:border-[#b8d5c6]"
            >
              <AdvertiserMark name={request.advertiser.fullName} />

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">
                  {request.advertiser.fullName}
                </span>

                <span className="mt-1 block truncate text-[12px] text-[#718078]">
                  You countered with{" "}
                  {formatPrice(
                    Number(request.revisedPrice),
                    request.revisedCurrency ?? request.proposedCurrency,
                  )}
                  {request.revisedAt
                    ? ` on ${request.revisedAt.toLocaleDateString("en", {
                        day: "numeric",
                        month: "long",
                      })}`
                    : ""}
                  . Waiting for their answer.
                </span>
              </span>

              <span className="hidden text-[12px] font-semibold text-[#52645d] sm:inline">
                {request.topic}
              </span>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}

function RequestTable({
  requests,
  view,
}: {
  requests: PublisherRequest[];
  view: RequestView;
}) {
  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead className="bg-[#f2f7f4] text-[12px] font-semibold text-[#718078]">
            <tr>
              <th className="px-5 py-4">Advertiser</th>
              <th className="px-5 py-4">Topic</th>
              <th className="px-5 py-4">Service</th>
              <th className="px-5 py-4 text-right">Offer</th>
              <th className="px-5 py-4 text-right">Listed</th>
              <th className="px-5 py-4">
                <span className="sr-only">Request action</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#edf1ee]">
            {requests.map((request) => {
              const deadline = getCollaborationResponseDeadline(
                request.createdAt,
              );

              const requestExpired = isCollaborationRequestExpired(
                request.createdAt,
              );

              const showReply =
                (view === "needs-reply" || view === "all") &&
                request.status === "PENDING" &&
                !requestExpired;

              const statusLabel =
                requestExpired && request.status === "PENDING"
                  ? `Expired ${deadline.toLocaleDateString("en", {
                      day: "numeric",
                      month: "long",
                    })}`
                  : request.status === "NEGOTIATION"
                    ? "Waiting on advertiser"
                    : request.status.charAt(0) +
                      request.status.slice(1).toLowerCase();

              return (
                <tr key={request.id} className="text-[13px]">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <AdvertiserMark name={request.advertiser.fullName} />

                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold">
                          {request.advertiser.fullName}
                        </p>

                        {showReply && (
                          <p className="mt-1 text-[12px] text-[#718078]">
                            Expires{" "}
                            {deadline.toLocaleDateString("en", {
                              day: "numeric",
                              month: "long",
                            })}
                          </p>
                        )}

                        {!showReply && (
                          <p className="mt-1 text-[12px] text-[#718078]">
                            {statusLabel}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="max-w-[260px] truncate px-5 py-4">
                    {request.topic}
                  </td>

                  <td className="px-5 py-4">
                    {request.serviceNameSnapshot}
                  </td>

                  <td className="px-5 py-4 text-right font-bold tabular-nums">
                    {formatPrice(
                      Number(request.proposedBudget),
                      request.proposedCurrency,
                    )}
                  </td>

                  <td className="px-5 py-4 text-right tabular-nums">
                    {formatPrice(
                      Number(request.originalPrice),
                      request.originalCurrency,
                    )}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/publisher/requests/${request.id}`}
                      className={`inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-[12px] font-semibold transition-colors ${
                        showReply
                          ? "bg-[#0e8061] !text-white hover:bg-[#096a50]"
                          : "border border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f6f8f7]"
                      }`}
                    >
                      {showReply ? "Reply" : "View"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AdvertiserMark({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[12px] font-bold text-[#0e7a5a]">
      {initials || "A"}
    </span>
  );
}

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
