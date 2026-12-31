import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type PageProps = {
  searchParams: Promise<{ status?: string }>;
};

export default function PublisherWebsitesPage({
  searchParams,
}: PageProps) {
  return (
    <Suspense fallback={<main className="min-h-full w-full animate-pulse bg-[#f2f7f3]" aria-busy="true" />}>
      <PublisherWebsitesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PublisherWebsitesContent({
  searchParams,
}: PageProps) {
  const user = await requirePublisherProfile();
  const params = await searchParams;
  const activeFilter = params.status || "all";

  const websites = await prisma.publisherWebsite.findMany({
    where: {
      publisherProfile: { userId: user.id },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      monthlyTraffic: true,
      approvalStatus: true,
      createdAt: true,
      services: {
        select: { id: true, serviceName: true },
      },
    },
  });

  const getStatusKey = (status: string) => {
    const value = status.toLowerCase().replaceAll("_", " ");

    if (value === "approved") return "approved";
    if (value === "pending" || value === "under review") return "pending";
    if (
      value === "rejected" ||
      value === "needs changes" ||
      value === "needs change"
    ) return "changes";

    return "draft";
  };

  const counts = {
    all: websites.length,
    approved: websites.filter(
      (w) => getStatusKey(w.approvalStatus) === "approved"
    ).length,
    pending: websites.filter(
      (w) => getStatusKey(w.approvalStatus) === "pending"
    ).length,
    changes: websites.filter(
      (w) => getStatusKey(w.approvalStatus) === "changes"
    ).length,
    draft: websites.filter(
      (w) => getStatusKey(w.approvalStatus) === "draft"
    ).length,
  };

  const filters = [
    { key: "all", label: "All", count: counts.all },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "pending", label: "In review", count: counts.pending },
    { key: "changes", label: "Needs changes", count: counts.changes },
    { key: "draft", label: "Draft", count: counts.draft },
  ];

  const filteredWebsites =
    activeFilter === "all"
      ? websites
      : websites.filter(
          (website) => getStatusKey(website.approvalStatus) === activeFilter
        );

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("en-US").format(value);

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
    });

  const getWebsiteDetails = (website: (typeof websites)[number]) => {
    const status = getStatusKey(website.approvalStatus);

    if (status === "approved") {
      return {
        label: "Approved",
        badge: "bg-[#e8f5ef] text-[#267452]",
        message: `${website.services.length} services, ${formatNumber(
          website.monthlyTraffic
        )} monthly visits`,
        action: "Manage services",
        actionClass:
          "border border-[#d7dfda] bg-white text-[#263b32] hover:bg-[#f3f8f5]",
        href: `/publisher/websites/${website.id}/services`,
      };
    }

    if (status === "pending") {
      return {
        label: "In review",
        badge: "bg-[#fff4d9] text-[#916313]",
        message: `Submitted ${formatDate(
          website.createdAt
        )}. Reviews usually take 2 working days.`,
        action: "View progress",
        actionClass:
          "border border-[#d7dfda] bg-white text-[#263b32] hover:bg-[#f3f8f5]",
        href: `/publisher/websites/${website.id}`,
      };
    }

    if (status === "changes") {
      return {
        label: "Needs changes",
        badge: "bg-[#fcebea] text-[#ad413b]",
        message: "Our reviewer has requested changes.",
        action: "See what to fix",
        actionClass:
          "bg-[#0e7a5a] !text-white hover:bg-[#0a6149]",
        href: `/publisher/websites/${website.id}/edit`,
      };
    }

    return {
      label: "Draft",
      badge: "bg-[#f0f1f1] text-[#56635d]",
      message: "Not submitted yet.",
      action: "Continue setup",
      actionClass:
        "border border-[#d7dfda] bg-white text-[#263b32] hover:bg-[#f3f8f5]",
      href: `/publisher/websites/${website.id}/edit`,
    };
  };

  return (
    <div className="min-h-full w-full bg-[#f2f7f3] text-[#17251f]">
      <div className="mx-auto w-full px-5 py-7 sm:px-7 lg:px-8 lg:py-9">

        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[25px] font-bold tracking-tight text-[#17251f]">
              My websites
            </h1>
            <p className="mt-1 text-[13px] text-[#63746c]">
              Only approved websites appear in the marketplace.
            </p>
          </div>

          <Link
            href="/publisher/websites/add"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[13px] font-semibold !text-white shadow-sm transition hover:bg-[#0a6149]"
          >
            <Plus size={16} />
            Add website
          </Link>
        </div>

        {/* Filter tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {filters.map((filter) => {
            const isActive = activeFilter === filter.key;

            return (
              <Link
                key={filter.key}
                href={
                  filter.key === "all"
                    ? "/publisher/websites"
                    : `/publisher/websites?status=${filter.key}`
                }
                scroll={false}
                className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-4 text-[12px] font-semibold transition ${
                  isActive
                    ? "border-[#103d30] bg-[#103d30] !text-white"
                    : "border-[#d8e0da] bg-white text-[#34463d] hover:border-[#9dbbad] hover:bg-[#f8fbf9]"
                }`}
              >
                {filter.label}
                <span>{filter.count}</span>
              </Link>
            );
          })}
        </div>

        {/* Website list */}
        {filteredWebsites.length === 0 ? (
          <div className="rounded-2xl border border-[#e0e7e2] bg-white px-5 py-16 text-center">
            <h3 className="text-[17px] font-bold text-[#263b32]">
              {websites.length === 0
                ? "No websites yet"
                : "No websites in this category"}
            </h3>

            <p className="mt-2 text-[13px] text-[#718078]">
              {websites.length === 0
                ? "Add your first publication to get started."
                : "Websites with this status will appear here."}
            </p>

            {websites.length === 0 && (
              <Link
                href="/publisher/websites/add"
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[13px] font-semibold !text-white hover:bg-[#0a6149]"
              >
                <Plus size={15} />
                Add website
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {filteredWebsites.map((website) => {
              const details = getWebsiteDetails(website);

              const domain = website.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

              const initials = getInitials(website.websiteName) || "W";

              return (
                <article
                  key={website.id}
                  className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-[#e0e7e2] bg-white px-5 py-5 transition hover:border-[#c5d9cd] sm:grid-cols-[minmax(210px,1fr)_minmax(220px,1.1fr)_auto] sm:gap-5 sm:px-6"
                >
                  {/* Website identity */}
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e1eee7] text-[13px] font-bold text-[#27664d]">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/publisher/websites/${website.id}`}
                        className="block truncate text-[15px] font-bold text-[#1d2b25] hover:text-[#0e7a5a]"
                      >
                        {website.websiteName}
                      </Link>

                      <a
                        href={
                          website.websiteUrl.startsWith("http")
                            ? website.websiteUrl
                            : `https://${website.websiteUrl}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 block truncate text-[12px] text-[#748078] hover:text-[#0e7a5a]"
                      >
                        {domain}
                      </a>
                    </div>
                  </div>

                  {/* Website information */}
                  <div className="text-[13px] leading-5 text-[#65746c] sm:px-2">
                    {details.message}
                  </div>

                  {/* Status and action */}
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-[11px] font-semibold ${details.badge}`}
                    >
                      {details.label}
                    </span>

                    {website.approvalStatus === "APPROVED" && (
                      <Link
                        href={`/advertiser/marketplace/${website.id}?preview=1`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-[#b9cfc3] bg-[#edf6f1] px-4 text-[12px] font-semibold !text-[#0e7a5a] transition hover:border-[#93b7a4] hover:bg-[#e4f1e9]"
                      >
                        View as advertiser
                      </Link>
                    )}

                    <Link
                      href={details.href}
                      className={`inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl px-4 text-[12px] font-semibold transition ${details.actionClass}`}
                    >
                      {details.action}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
