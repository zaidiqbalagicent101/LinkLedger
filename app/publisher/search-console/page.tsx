import Link from "next/link";
import { connection } from "next/server";
import { CheckCircle2, Link2, ShieldCheck } from "lucide-react";

import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGoogleSearchConsolePropertyPreviews } from "@/lib/google-search-console";
import { saveGoogleSearchConsoleConsentAction } from "@/lib/publisher-actions";

type Property = {
  siteUrl: string;
  permissionLevel?: string;
};

function hostOf(value: string) {
  if (value.startsWith("sc-domain:")) {
    return value.slice("sc-domain:".length).toLowerCase().replace(/^www\./, "");
  }
  try {
    return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return value.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

export default async function PublisherSearchConsoleReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await connection();
  const user = await requirePublisherProfile();
  const params = await searchParams;

  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      country: true,
      googleSearchConsoleIntegration: {
        select: {
          googleAccountEmail: true,
          googleAccountName: true,
          discoveredProperties: true,
          lastSyncedAt: true,
        },
      },
      websites: {
        orderBy: { websiteName: "asc" },
        select: {
          id: true,
          websiteName: true,
          websiteUrl: true,
          websiteNiche: true,
          monthlyTraffic: true,
          websiteLanguage: true,
          targetAudienceCountry: true,
          websiteDescription: true,
          approvalStatus: true,
          shareSearchConsoleDetails: true,
        },
      },
    },
  });

  if (!profile?.googleSearchConsoleIntegration) {
    return (
      <main className="min-h-screen bg-[#f3f6f4] px-5 py-10 text-[#12211c]">
        <div className="mx-auto max-w-2xl rounded-2xl border border-[#dfe7e2] bg-white p-8">
          <h1 className="text-2xl font-bold">Connect Google Search Console</h1>
          <p className="mt-3 text-sm text-[#718078]">No Google Search Console connection is available yet.</p>
          <Link href="/publisher/dashboard" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white">
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  const integration = profile.googleSearchConsoleIntegration;
  const properties = (Array.isArray(integration.discoveredProperties)
    ? integration.discoveredProperties
    : []) as Property[];
  const metricPreviews = await getGoogleSearchConsolePropertyPreviews(
    profile.id,
    properties.map((property) => property.siteUrl),
  );

  const statusMessage = params.status === "connected"
    ? "Your Google account and matching Search Console properties are ready for review."
    : params.status === "no-properties"
      ? "This Google account does not currently have any verified Search Console properties."
      : params.status === "no-matches"
        ? "No listed website matched a verified Search Console property."
        : params.status === "sync-failed"
          ? "Google was connected, but the initial sync could not be completed."
          : null;

  return (
    <main className="min-h-screen bg-[#f3f6f4] px-4 py-8 text-[#12211c] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/publisher/dashboard" className="text-sm font-semibold text-[#718078] hover:text-[#0e7a5a]">
            ← Back to dashboard
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf4ef] px-3 py-1.5 text-xs font-bold text-[#0e7a5a]">
            <ShieldCheck size={14} /> Google verified
          </span>
        </div>

        <form action={saveGoogleSearchConsoleConsentAction} className="overflow-hidden rounded-[24px] border border-[#dde7e1] bg-white shadow-[0_20px_60px_-40px_rgba(18,55,40,0.35)]">
          <div className="border-b border-[#edf1ef] px-5 py-6 sm:px-8">
            <div className="flex items-start gap-3">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#eaf4ef] text-[#0e7a5a]">
                <Link2 size={20} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0e7a5a]">Search Console connection</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight">Confirm website details</h1>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#dcebe2] bg-[#f7faf8] p-4">
              <p className="text-xs font-semibold text-[#718078]">Registered Google account</p>
              <p className="mt-1 text-sm font-bold text-[#203d33]">
                {integration.googleAccountName || "Google account"}
              </p>
              {integration.googleAccountEmail && (
                <p className="mt-0.5 text-sm text-[#718078]">{integration.googleAccountEmail}</p>
              )}
            </div>

            {statusMessage && (
              <p className="mt-4 text-sm leading-6 text-[#718078]" role="status">{statusMessage}</p>
            )}
          </div>

          <div className="px-5 py-6 sm:px-8">
            <div className="mb-4">
              <h2 className="text-lg font-bold">Which website details can be shown to advertisers?</h2>
              <p className="mt-1 text-sm leading-6 text-[#718078]">
                Select the verified websites you want LinkLedger to display with aggregate Search Console performance.
              </p>
            </div>

            {properties.length === 0 ? (
              <div className="rounded-xl border border-[#e5eae8] bg-[#fbfcfb] p-5 text-sm text-[#718078]">
                No verified Search Console properties are available to this Google account.
              </div>
            ) : (
              <div className="space-y-3">
                {properties.map((property) => {
                  const propertyHost = hostOf(property.siteUrl);
                  const existingWebsite = profile.websites.find(
                    (website) => hostOf(website.websiteUrl) === propertyHost,
                  );
                  const matched = Boolean(existingWebsite);
                  const metrics = metricPreviews.get(property.siteUrl);
                  return (
                    <label key={property.siteUrl} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${matched ? "border-[#cfe0d6] bg-[#f8fbf9]" : "border-[#dcebe2] bg-[#fbfdfc]"}`}>
                      <input
                        type="checkbox"
                        name="propertyUrls"
                        value={property.siteUrl}
                        defaultChecked={matched ? Boolean(existingWebsite?.shareSearchConsoleDetails) : false}
                        className="mt-0.5 size-4 shrink-0 accent-[#0e7a5a]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#203d33]">{propertyHost}</p>
                        <p className="mt-0.5 truncate text-xs text-[#718078]">{property.siteUrl}</p>
                        {property.permissionLevel && (
                          <p className="mt-1 text-xs text-[#718078]">Google access: {property.permissionLevel}</p>
                        )}
                        <p className={`mt-2 text-xs font-semibold ${matched ? "text-[#0e7a5a]" : "text-[#9a7310]"}`}>
                          {matched
                            ? "Already in My websites · verified by Search Console"
                            : "Not yet in My websites · selecting this will add it automatically"}
                        </p>
                        <div className="mt-3 border-t border-[#edf1ef] pt-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <p className="text-xs font-bold text-[#52645d]">Google Search Console · last 28 days</p>
                            {metrics && <p className="text-[11px] text-[#82918b]">{metrics.startDate} to {metrics.endDate}</p>}
                          </div>
                          {metrics ? (
                            <>
                              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                                {[
                                  ["Clicks", new Intl.NumberFormat("en-US").format(metrics.clicks)],
                                  ["Impressions", new Intl.NumberFormat("en-US").format(metrics.impressions)],
                                  ["CTR", new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(metrics.clickThroughRate)],
                                  ["Avg. position", metrics.impressions ? metrics.averagePosition.toFixed(1) : "—"],
                                ].map(([label, value]) => (
                                  <div key={label}>
                                    <dt className="text-[11px] text-[#82918b]">{label}</dt>
                                    <dd className="mt-0.5 text-xs font-bold tabular-nums text-[#203d33]">{value}</dd>
                                  </div>
                                ))}
                              </dl>
                              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <div>
                                  <p className="text-[11px] font-semibold text-[#718078]">Top queries</p>
                                  {metrics.topQueries.length ? metrics.topQueries.map((query) => (
                                    <div key={query.name} className="mt-1 flex items-baseline justify-between gap-2 text-xs">
                                      <span className="min-w-0 truncate text-[#203d33]">{query.name}</span>
                                      <span className="shrink-0 tabular-nums text-[#718078]">{query.clicks} clicks</span>
                                    </div>
                                  )) : <p className="mt-1 text-xs text-[#82918b]">No query data returned.</p>}
                                </div>
                                <div>
                                  <p className="text-[11px] font-semibold text-[#718078]">Top pages</p>
                                  {metrics.topPages.length ? metrics.topPages.map((page) => (
                                    <div key={page.name} className="mt-1 flex items-baseline justify-between gap-2 text-xs">
                                      <span className="min-w-0 truncate text-[#203d33]">{page.name}</span>
                                      <span className="shrink-0 tabular-nums text-[#718078]">{page.clicks} clicks</span>
                                    </div>
                                  )) : <p className="mt-1 text-xs text-[#82918b]">No page data returned.</p>}
                                </div>
                              </div>
                            </>
                          ) : (
                            <p className="mt-1 text-xs text-[#82918b]">Search Console performance preview is unavailable for this property right now.</p>
                          )}
                        </div>
                        <div className="mt-3 border-t border-[#edf1ef] pt-3">
                          <p className="text-xs font-bold text-[#52645d]">
                            {matched ? "Current website details" : "Website details to be added"}
                          </p>
                          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                            <div>
                              <dt className="text-[#82918b]">Name</dt>
                              <dd className="mt-0.5 font-semibold text-[#203d33]">
                                {existingWebsite?.websiteName ?? propertyHost}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#82918b]">Niche</dt>
                              <dd className="mt-0.5 font-semibold text-[#203d33]">
                                {existingWebsite?.websiteNiche ?? "General"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#82918b]">Monthly traffic</dt>
                              <dd className="mt-0.5 font-semibold text-[#203d33]">
                                {existingWebsite
                                  ? new Intl.NumberFormat("en-US").format(existingWebsite.monthlyTraffic)
                                  : "0"}
                            </dd>
                            </div>
                            <div>
                              <dt className="text-[#82918b]">Language · target country</dt>
                              <dd className="mt-0.5 font-semibold text-[#203d33]">
                                {existingWebsite
                                  ? `${existingWebsite.websiteLanguage} · ${existingWebsite.targetAudienceCountry}`
                                  : `English · ${profile.country}`}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="text-[#82918b]">Listing status</dt>
                              <dd className="mt-0.5 font-semibold capitalize text-[#203d33]">
                                {existingWebsite
                                  ? existingWebsite.approvalStatus.toLowerCase().replaceAll("_", " ")
                                  : "Pending review from admin"}
                              </dd>
                            </div>
                          </dl>
                          {existingWebsite ? (
                            <p className="mt-2 text-xs leading-5 text-[#718078]">
                              {existingWebsite.websiteDescription.length > 180
                                ? `${existingWebsite.websiteDescription.slice(0, 180)}…`
                                : existingWebsite.websiteDescription}
                            </p>
                          ) : (
                            <p className="mt-2 text-xs leading-5 text-[#718078]">
                              Verified website imported from Google Search Console: {propertyHost}.
                            </p>
                          )}
                        </div>
                      </div>
                      <CheckCircle2 size={17} className="shrink-0 text-[#0e7a5a]" />
                    </label>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Link href="/publisher/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#dce5df] px-5 text-sm font-bold text-[#52665b]">
                Decide later
              </Link>
              <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149]">
                Save consent and continue
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
