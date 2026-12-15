import Link from "next/link";
import {
  Plus,
  Globe2,
  LayoutGrid,
  List,
  CheckCircle2,
  Clock3,
  BarChart3,
  Pencil,
  ArrowRight,
  ExternalLink,
  Layers3,
} from "lucide-react";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PublisherWebsitesPage() {
  const user = await requirePublisherProfile();

  const websites = await prisma.publisherWebsite.findMany({
    where: {
      publisherProfile: { userId: user.id },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      websiteNiche: true,
      monthlyTraffic: true,
      approvalStatus: true,
      createdAt: true,
      services: {
        orderBy: { serviceName: "asc" },
        select: { id: true, serviceName: true },
      },
    },
  });

  const totalWebsites = websites.length;
  const approvedWebsites = websites.filter(
    (w) => w.approvalStatus.toLowerCase() === "approved",
  ).length;
  const pendingWebsites = websites.filter(
    (w) => w.approvalStatus.toLowerCase() === "pending",
  ).length;
  const totalServices = websites.reduce(
    (sum, w) => sum + w.services.length,
    0,
  );
  const totalTraffic = websites.reduce(
    (sum, w) => sum + w.monthlyTraffic,
    0,
  );

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("en-US", {
      notation: value >= 1000 ? "compact" : "standard",
      maximumFractionDigits: 1,
    }).format(value);

  const percent = (value: number, total: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("");

  const getStatus = (status: string) => {
    const s = status.toLowerCase();
    if (s === "approved") {
      return {
        label: "Approved",
        className: "bg-[#e8f5ef] text-[#0a6149] border border-[#cce9dc]",
        icon: <CheckCircle2 size={12} className="shrink-0" />,
      };
    }
    if (s === "pending") {
      return {
        label: "Under review",
        className: "bg-[#fff8e9] text-[#936313] border border-[#f0dfb9]",
        icon: <Clock3 size={12} className="shrink-0" />,
      };
    }
    return {
      label: status.replaceAll("_", " "),
      className: "bg-[#f6f8f7] text-[#5f6f69] border border-[#e5eae8]",
      icon: <Clock3 size={12} className="shrink-0" />,
    };
  };

  return (
    <div className="h-full w-full bg-[#f3f6f4] text-[#12211c]">
      <div className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Page header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
              My websites
            </h1>
            <p className="mt-1 text-[13px] leading-5 text-[#6b7c75]">
              Manage your publications, approval status, and the services
              advertisers can order.
            </p>
          </div>
          <Link
            href="/publisher/websites/add"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[13px] font-semibold !text-white shadow-sm transition hover:bg-[#0a6149]"
          >
            <Plus size={16} />
            Add website
          </Link>
        </div>

        {/* Stats row */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#6b7c75]">Websites</span>
              <Globe2 size={18} className="text-[#0e7a5a]" />
            </div>
            <div className="mt-3 text-[28px] font-bold tracking-tight tabular-nums">
              {totalWebsites}
            </div>
            <div className="mt-1 text-[12px] text-[#6b7c75]">
              {approvedWebsites} approved · {pendingWebsites} under review
            </div>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#6b7c75]">Active services</span>
              <Layers3 size={18} className="text-[#0e7a5a]" />
            </div>
            <div className="mt-3 text-[28px] font-bold tracking-tight tabular-nums">
              {totalServices}
            </div>
            <div className="mt-1 text-[12px] text-[#6b7c75]">
              Across {totalWebsites} publication{totalWebsites === 1 ? "" : "s"}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#6b7c75]">Combined traffic</span>
              <BarChart3 size={18} className="text-[#0e7a5a]" />
            </div>
            <div className="mt-3 text-[28px] font-bold tracking-tight tabular-nums">
              {formatNumber(totalTraffic)}
            </div>
            <div className="mt-1 text-[12px] text-[#6b7c75]">
              Self-reported monthly visits
            </div>
          </div>
        </div>

        {/* Publications header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-bold text-[#12211c]">Publications</h2>
            <p className="mt-0.5 text-[12px] text-[#6b7c75]">
              Click any website to edit details or configure service pricing.
            </p>
          </div>
          <div className="hidden items-center gap-1 rounded-lg border border-[#e0e7e3] bg-white p-0.5 sm:flex">
            <button className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#eaf6f0] px-3 text-[12px] font-semibold text-[#0a6149]">
              <LayoutGrid size={14} />
              Cards
            </button>
            <button className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-medium text-[#6b7c75] hover:bg-[#f3f8f5]">
              <List size={14} />
              Table
            </button>
          </div>
        </div>

        {/* Website cards */}
        {websites.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#c5d9ce] bg-white/60 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf6f0] text-[#0e7a5a]">
              <Globe2 size={28} />
            </div>
            <h3 className="mt-5 text-[18px] font-bold">No websites yet</h3>
            <p className="mt-2 max-w-sm text-[13px] text-[#6b7c75]">
              List a new publication and set the services advertisers can buy.
            </p>
            <Link
              href="/publisher/websites/add"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-[13px]  !text-white font-semibold text-white hover:bg-[#0a6149]"
            >
              <Plus size={16} />
              Add website
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {websites.map((website) => {
              const status = getStatus(website.approvalStatus);
              const share = percent(website.monthlyTraffic, totalTraffic);

              return (
                <article
                  key={website.id}
                  className="group flex flex-col rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)] transition hover:border-[#bfd9cc] hover:shadow-[0_8px_24px_-12px_rgba(14,122,90,0.18)]"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[13px] font-bold text-[#0e7a5a]">
                        {getInitials(website.websiteName)}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/publisher/websites/${website.id}`}
                          className="block truncate text-[15px] font-bold text-[#12211c] hover:text-[#0e7a5a]"
                        >
                          {website.websiteName}
                        </Link>
                        <a
                          href={website.websiteUrl.startsWith("http") ? website.websiteUrl : `https://${website.websiteUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-[#6b7c75] hover:text-[#0e7a5a]"
                        >
                          <span className="truncate">{website.websiteUrl.replace(/^https?:\/\//, "")}</span>
                          <ExternalLink size={11} className="shrink-0 opacity-60" />
                        </a>
                      </div>
                    </div>
                    <Link
                      href={`/publisher/websites/${website.id}/edit`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e0e7e3] text-[#6b7c75] transition hover:border-[#bfd9cc] hover:bg-[#eaf6f0] hover:text-[#0e7a5a]"
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </Link>
                  </div>

                  {/* Status + niche */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
                    >
                      {status.icon}
                      {status.label}
                    </span>
                    <span className="rounded-full bg-[#f3f6f4] px-2.5 py-1 text-[11px] font-medium text-[#5f6f69]">
                      {website.websiteNiche || "Uncategorized"}
                    </span>
                  </div>

                  {/* Traffic */}
                  <div className="mt-5">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-[11px] font-medium text-[#6b7c75]">
                          Monthly traffic
                        </div>
                        <div className="mt-1 text-[22px] font-bold tabular-nums tracking-tight">
                          {website.monthlyTraffic.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right text-[12px] font-semibold text-[#0a6149]">
                        {share}% of total
                      </div>
                    </div>
                  </div>

                  {/* Services */}
                  <div className="mt-5 flex-1">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#12211c]">
                        Services ({website.services.length})
                      </span>
                      <Link
                        href={`/publisher/websites/${website.id}/services`}
                        className="text-[12px] font-semibold text-[#0e7a5a] hover:text-[#0a6149]"
                      >
                        Manage
                      </Link>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {website.services.length > 0 ? (
                        website.services.slice(0, 4).map((service) => (
                          <span
                            key={service.id}
                            className="rounded-lg border border-[#dcebe2] bg-[#f3f8f5] px-2.5 py-1 text-[11px] font-medium text-[#28634d]"
                          >
                            {service.serviceName}
                          </span>
                        ))
                      ) : (
                        <span className="text-[12px] text-[#6b7c75]">No services yet</span>
                      )}
                      {website.services.length > 4 && (
                        <span className="rounded-lg bg-[#f3f6f4] px-2.5 py-1 text-[11px] font-medium text-[#5f6f69]">
                          +{website.services.length - 4}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-5 flex items-center justify-between border-t border-[#edf0ee] pt-4">
                    <span className="text-[11px] text-[#8a9791]">
                      Added{" "}
                      {website.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <Link
                      href={`/publisher/websites/${website.id}`}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0e7a5a] hover:text-[#0a6149]"
                    >
                      View website
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}

            {/* Add another card */}
            <Link
              href="/publisher/websites/add"
              className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#c5d9ce] bg-white/50 p-6 text-center transition hover:border-[#0e7a5a] hover:bg-white"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf6f0] text-[#0e7a5a]">
                <Plus size={22} />
              </div>
              <div className="text-[14px] font-bold text-[#12211c]">
                Add another website
              </div>
              <p className="max-w-[200px] text-[12px] leading-5 text-[#6b7c75]">
                List a new publication and set the services advertisers can buy.
              </p>
            </Link>
          </div>
        )}

        {/* Footer note */}
        <p className="mt-8 text-center text-[11px] text-[#8a9791]">
          Traffic and domain metrics are self-reported unless verified via Google or Bing.
        </p>
        <p className="mt-1 text-center text-[11px] text-[#a0aaa5]">
          © 2026 LinkLedger
        </p>
      </div>
    </div>
  );
}