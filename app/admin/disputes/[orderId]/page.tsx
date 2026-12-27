import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminDisputeDecisionForm } from "@/components/admin/AdminDisputeDecisionForm";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

export default async function AdminDisputeDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  await connection();
  await requireRole("ADMIN");
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      websiteNameSnapshot: true,
      targetUrl: true,
      anchorText: true,
      agreedLinkType: true,
      publicationUrl: true,
      paymentAmount: true,
      paymentCurrency: true,
      cancellationReason: true,
      cancellationRequestedAt: true,
      createdAt: true,
      advertiser: { select: { id: true, fullName: true, email: true } },
      website: {
        select: {
          publisherProfile: {
            select: {
              publisherName: true,
              user: { select: { fullName: true } },
            },
          },
        },
      },
      service: {
        select: {
          website: {
            select: {
              publisherProfile: {
                select: {
                  publisherName: true,
                  user: { select: { fullName: true } },
                },
              },
            },
          },
        },
      },
      fulfillmentEvents: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          type: true,
          contentText: true,
          contentUrl: true,
          createdAt: true,
          actor: { select: { fullName: true, role: true } },
        },
      },
    },
  });
  if (!order) notFound();

  const publisher = order.website?.publisherProfile?.publisherName
    ?? order.service?.website?.publisherProfile?.publisherName
    ?? order.website?.publisherProfile?.user.fullName
    ?? order.service?.website?.publisherProfile?.user.fullName
    ?? "Publisher";
  const amountMinor = order.paymentAmount ?? 0;
  const currency = order.paymentCurrency ?? "USD";
  const revisionEvents = order.fulfillmentEvents.filter((event) => event.type === "REVISION_REQUESTED");
  const advertiserStatements = revisionEvents.filter((event) => event.actor.role === "ADVERTISER");
  const publisherStatements = revisionEvents.filter((event) => event.actor.role === "PUBLISHER");
  const finalUrlEvent = [...order.fulfillmentEvents].reverse().find((event) => event.type === "FINAL_URL_SUBMITTED" || event.type === "FINAL_URL_APPROVED");
  const foundUrl = order.publicationUrl ?? finalUrlEvent?.contentUrl ?? null;

  const combinedFeedback = revisionEvents.map((event) => event.contentText ?? "").join(" ").toLowerCase();
  const foundLinkType = combinedFeedback.includes("nofollow")
    ? "Nofollow"
    : combinedFeedback.includes("dofollow")
      ? "Dofollow"
      : "Not checked";

  const pageLoads = combinedFeedback.includes("page load") || combinedFeedback.includes("live")
    ? "Yes"
    : foundUrl
      ? "Yes"
      : "No";

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <header>
        <Link href="/admin/disputes" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#34443d] hover:text-[#0e7a5a]">
          <ArrowLeft size={15} /> Disputes
        </Link>
        <div className="mt-4">
          <h1 className="text-[30px] font-bold tracking-[-0.8px] text-[#12211c]">
            {shortOrderId(order.id)}: {order.status === "REVISION_REQUESTED" ? "wrong link type" : "cancellation dispute"}
          </h1>
          <p className="mt-2 text-[13px] text-[#718078]">{order.websiteNameSnapshot}, opened {order.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[16px] font-bold text-[#12211c]">Agreed and delivered</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#dfe5e1]">
              <div className="grid grid-cols-[1fr_1fr_1fr] bg-[#f2f7f4] px-5 py-3 text-[11px] font-bold text-[#718078]">
                <span></span><span>Agreed in the order</span><span>Found on the page</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                <span className="font-medium text-[#34443d]">Link type</span>
                <span>{order.agreedLinkType === "NOT_APPLICABLE" ? "Not applicable" : order.agreedLinkType.toLowerCase().replace(/(^| )\w/g, (value) => value.toUpperCase())}</span>
                <span className="font-bold text-[#b42318]">{foundLinkType}</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                <span className="font-medium text-[#34443d]">Target URL</span>
                <span className="truncate">{order.targetUrl ?? "Not specified"}</span>
                <span className="truncate">{foundUrl ?? "Same"}</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                <span className="font-medium text-[#34443d]">Anchor text</span>
                <span>{order.anchorText ?? "Not specified"}</span>
                <span>Same</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-[#edf1ee] px-5 py-4 text-[13px]">
                <span className="font-medium text-[#34443d]">Page loads</span>
                <span>Yes</span>
                <span>{pageLoads}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[16px] font-bold text-[#12211c]">What each side says</h2>
            <div className="mt-4 space-y-4">
              {(advertiserStatements.length ? advertiserStatements : [{ contentText: "The advertiser has not added a statement yet.", createdAt: order.createdAt, actor: { fullName: order.advertiser.fullName } }]).map((statement, index) => (
                <article key={index}>
                  <p className="rounded-lg bg-[#f4f7f5] px-4 py-3 text-[13px] leading-5 text-[#34443d]">{statement.contentText}</p>
                  <p className="mt-1 text-[11px] text-[#718078]">{statement.actor.fullName}, advertiser, {statement.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>
                </article>
              ))}
              {(publisherStatements.length ? publisherStatements : [{ contentText: "The publisher has not added a statement yet.", createdAt: order.createdAt, actor: { fullName: publisher } }]).map((statement, index) => (
                <article key={`publisher-${index}`}>
                  <p className="rounded-lg bg-[#f4f7f5] px-4 py-3 text-[13px] leading-5 text-[#34443d]">{statement.contentText}</p>
                  <p className="mt-1 text-[11px] text-[#718078]">{statement.actor.fullName}, publisher, {statement.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
          <AdminDisputeDecisionForm orderId={order.id} amountMinor={amountMinor} currency={currency} />
        </aside>
      </div>
    </section>
  );
}
