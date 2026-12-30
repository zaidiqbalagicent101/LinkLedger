import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowUpRight, Bell } from "lucide-react";
import { notFound } from "next/navigation";
import { AdminReviewForm } from "@/components/admin/AdminReviewForm";
import { prisma } from "@/lib/prisma";

function trafficResult(claimed: number, evidence: number | null) {
  if (evidence === null || evidence === 0 || claimed === 0) return "Check by hand";
  return Math.abs(claimed - evidence) / claimed <= 0.15 ? "Close enough" : "Check by hand";
}

type SearchConsoleDimension = {
  name: string;
  clicks: number;
  impressions: number;
};

function searchConsoleDimensions(value: unknown): SearchConsoleDimension[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (typeof row !== "object" || row === null || !("name" in row) || typeof row.name !== "string") {
      return [];
    }
    return [{
      name: row.name,
      clicks: "clicks" in row && typeof row.clicks === "number" ? row.clicks : 0,
      impressions: "impressions" in row && typeof row.impressions === "number" ? row.impressions : 0,
    }];
  });
}

export default async function AdminWebsiteDetailsPage({
  params,
}: {
  params: Promise<{ websiteId: string }>;
}) {
  await connection();
  const { websiteId } = await params;
  const website = await prisma.publisherWebsite.findUnique({
    where: { id: websiteId },
    include: {
      publisherProfile: {
        include: { user: { select: { id: true, fullName: true, email: true, createdAt: true } } },
      },
      reviewedBy: { select: { fullName: true, email: true } },
      reviews: {
        orderBy: { reviewedAt: "desc" },
        include: { admin: { select: { fullName: true, email: true } } },
      },
      searchConsoleMetric: {
        select: {
          clicks: true,
          impressions: true,
          clickThroughRate: true,
          averagePosition: true,
          topQueries: true,
          topPages: true,
          propertyUrl: true,
          lastSyncedAt: true,
        },
      },
      bingWebmasterMetric: { select: { clicks: true, impressions: true, propertyUrl: true } },
      services: { where: { archivedAt: null }, select: { id: true, isActive: true } },
    },
  });

  if (!website) notFound();

  const waitingCount = await prisma.publisherWebsite.count({ where: { approvalStatus: "PENDING" } });
  const ownershipProof = Boolean(website.searchConsoleMetric || website.bingWebmasterMetric || website.metricsVerified);
  const source = website.searchConsoleMetric
    ? { label: "Search Console", clicks: website.searchConsoleMetric.clicks, propertyUrl: website.searchConsoleMetric.propertyUrl }
    : website.bingWebmasterMetric
      ? { label: "Bing Webmaster", clicks: website.bingWebmasterMetric.clicks, propertyUrl: website.bingWebmasterMetric.propertyUrl }
      : null;
  const activeServices = website.services.filter((service) => service.isActive).length;
  const topQueries = searchConsoleDimensions(website.searchConsoleMetric?.topQueries).slice(0, 3);
  const topPages = searchConsoleDimensions(website.searchConsoleMetric?.topPages).slice(0, 3);

  return (
    <section className="w-full px-5 py-5 sm:px-7 lg:px-9">
      <header className="flex items-center justify-between gap-4">
        <Link href="/admin/websites/pending" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#718078] hover:text-[#0e7a5a]"><ArrowLeft size={14} /> Website reviews</Link>
        <Link href="/admin/dashboard" aria-label="Admin dashboard" className="grid size-10 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#52645d] hover:text-[#0e7a5a]"><Bell size={16} /></Link>
      </header>

      <div className="mt-3">
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">{website.websiteName}</h1>
        <p className="mt-1 text-[12px] text-[#718078]">
          {website.approvalStatus === "PENDING" ? `${waitingCount ? `1 of ${waitingCount} waiting` : "Waiting"}. ` : ""}
          Submitted on {website.createdAt.toLocaleDateString("en", { day: "numeric", month: "long" })} by {website.publisherProfile.user.fullName}.
        </p>
      </div>

      <div className="mt-5 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-3">
          <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[15px] font-semibold">Claims and evidence</h2>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#dfe7e2]">
              <div className="grid grid-cols-[minmax(140px,1.3fr)_repeat(3,minmax(100px,1fr))] gap-3 bg-[#f2f7f4] px-3 py-2.5 text-[10px] font-semibold text-[#718078] sm:px-4">
                <span />
                <span className="text-right">Publisher entered</span>
                <span className="text-right">{source?.label ?? "Evidence"}</span>
                <span className="text-right">Result</span>
              </div>
              <EvidenceRow
                label="Monthly visits"
                claim={website.monthlyTraffic.toLocaleString()}
                evidence={source?.clicks.toLocaleString() ?? "Not available"}
                result={trafficResult(website.monthlyTraffic, source?.clicks ?? null)}
              />
              <EvidenceRow
                label="Owns the site"
                claim="Yes"
                evidence={ownershipProof ? "Verified property" : "No proof connected"}
                result={ownershipProof ? "Confirmed" : "Not proven"}
                warning={!ownershipProof}
              />
              <EvidenceRow
                label="Main country"
                claim={website.targetAudienceCountry}
                evidence={website.searchConsoleMetric ? "Search Console connected" : website.bingWebmasterMetric ? "Bing data connected" : "Not available"}
                result={source ? "Check by hand" : "No evidence"}
              />
              <EvidenceRow
                label="Domain rating"
                claim={website.domainRating?.toString() ?? "Not provided"}
                evidence="Not available"
                result="Check by hand"
                last
              />
            </div>
          </section>

          {website.searchConsoleMetric && (
            <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-semibold">Google Search Console · last 28 days</h2>
                <p className="text-[11px] text-[#718078]">
                  Synced {website.searchConsoleMetric.lastSyncedAt.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <ListingValue label="Clicks" value={website.searchConsoleMetric.clicks.toLocaleString()} />
                <ListingValue label="Impressions" value={website.searchConsoleMetric.impressions.toLocaleString()} />
                <ListingValue label="CTR" value={new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(website.searchConsoleMetric.clickThroughRate)} />
                <ListingValue label="Average position" value={website.searchConsoleMetric.impressions ? website.searchConsoleMetric.averagePosition.toFixed(1) : "—"} />
              </dl>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#52645d]">Top queries</h3>
                  {topQueries.length ? (
                    <ul className="mt-2 divide-y divide-[#edf1ee]">
                      {topQueries.map((query) => (
                        <li key={query.name} className="flex items-baseline justify-between gap-3 py-2 text-xs">
                          <span className="min-w-0 truncate text-[#20372d]">{query.name}</span>
                          <span className="shrink-0 tabular-nums text-[#718078]">{query.clicks.toLocaleString()} clicks · {query.impressions.toLocaleString()} impressions</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-2 text-xs text-[#82918b]">No query data returned.</p>}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#52645d]">Top pages</h3>
                  {topPages.length ? (
                    <ul className="mt-2 divide-y divide-[#edf1ee]">
                      {topPages.map((page) => (
                        <li key={page.name} className="flex items-baseline justify-between gap-3 py-2 text-xs">
                          <span className="min-w-0 truncate text-[#20372d]">{page.name}</span>
                          <span className="shrink-0 tabular-nums text-[#718078]">{page.clicks.toLocaleString()} clicks · {page.impressions.toLocaleString()} impressions</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-2 text-xs text-[#82918b]">No page data returned.</p>}
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[15px] font-semibold">Listing</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ListingValue label="Niche" value={website.websiteNiche} />
              <ListingValue label="Language" value={website.websiteLanguage} />
              <ListingValue label="Services" value={`${activeServices} prepared`} />
              <ListingValue label="Connected data" value={source?.label ?? "No connected data"} />
            </dl>
            <p className="mt-4 text-[12px] leading-5 text-[#34443d]">{website.websiteDescription}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px]">
              <a href={website.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0e7a5a] hover:underline">Open website <ArrowUpRight size={12} /></a>
              {source && <a href={source.propertyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0e7a5a] hover:underline">Open verified property <ArrowUpRight size={12} /></a>}
            </div>
          </section>
        </div>

        <aside className="space-y-3">
          <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
            <h2 className="text-[15px] font-semibold">Checklist</h2>
            <p className="mt-1 text-[11px] text-[#718078]">Mark each item reviewed before approval.</p>
          </section>
          <AdminReviewForm websiteId={website.id} ownershipVerified={ownershipProof} />
        </aside>
      </div>

      {website.reviews.length > 0 && (
        <section className="mt-5 rounded-xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[15px] font-semibold">Review history</h2>
          <ol className="mt-3 divide-y divide-[#edf1ee]">
            {website.reviews.map((review) => (
              <li key={review.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-3 text-[11px]">
                <span className="font-semibold">{review.admin.fullName}</span>
                <span className="text-[#718078]">{review.status === "PENDING" && review.rejectionReason ? "Asked for changes" : review.status.toLowerCase()}</span>
                <time className="text-[#89958e]">{review.reviewedAt.toLocaleDateString()}</time>
                {review.rejectionReason && <p className="w-full text-[#53635b]">{review.rejectionReason}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}

function EvidenceRow({
  label,
  claim,
  evidence,
  result,
  warning = false,
  last = false,
}: {
  label: string;
  claim: string;
  evidence: string;
  result: string;
  warning?: boolean;
  last?: boolean;
}) {
  const resultClass = result === "Confirmed" || result === "Close enough" || result === "Matches"
    ? "bg-[#e2f2e9] text-[#16734e]"
    : warning || result === "No evidence"
      ? "bg-[#fde9e7] text-[#b42318]"
      : "bg-[#fff2d8] text-[#98620d]";
  return (
    <div className={`grid grid-cols-[minmax(140px,1.3fr)_repeat(3,minmax(100px,1fr))] items-center gap-3 px-3 py-3 text-[11px] sm:px-4 ${last ? "" : "border-b border-[#edf1ee]"}`}>
      <span className="font-medium text-[#34443d]">{label}</span>
      <span className="text-right tabular-nums">{claim}</span>
      <span className="text-right text-[#68776f]">{evidence}</span>
      <span className={`justify-self-end rounded-full px-2.5 py-1 text-[10px] font-semibold ${resultClass}`}>{result}</span>
    </div>
  );
}

function ListingValue({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-[11px] text-[#718078]">{label}</dt><dd className="mt-1 text-[12px] font-semibold text-[#20372d]">{value}</dd></div>;
}
