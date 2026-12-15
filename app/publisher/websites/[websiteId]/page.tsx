
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Globe2,
  Languages,
  MapPin,
  Pencil,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { notFound } from "next/navigation";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type WebsitePageProps = {
  params: Promise<{ websiteId: string }>;
};

export default async function PublisherWebsiteDetailsPage({
  params,
}: WebsitePageProps) {
  await connection();

  const user = await requirePublisherProfile();
  const { websiteId } = await params;

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: websiteId,
      publisherProfile: { userId: user.id },
    },
    include: {
      reviews: {
        orderBy: { reviewedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!website) notFound();

  const status = website.approvalStatus.toLowerCase();

  const statusConfig = {
    approved: {
      label: "Approved",
      description: "Your website is approved and ready for business.",
      icon: CheckCircle2,
      className: "bg-[#edf7f2] text-[#0e7a5a] border-[#d5eae0]",
    },
    pending: {
      label: "Under review",
      description: "Your website is waiting for an approval review.",
      icon: Clock3,
      className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    rejected: {
      label: "Rejected",
      description: "Review the latest note and update your website.",
      icon: XCircle,
      className: "bg-rose-50 text-rose-700 border-rose-200",
    },
  }[status] ?? {
    label: website.approvalStatus,
    description: "Your website approval status.",
    icon: ShieldCheck,
    className: "bg-[#f3f6f4] text-[#687870] border-[#e0e7e3]",
  };

  const StatusIcon = statusConfig.icon;

  const details = [
    {
      label: "Website niche",
      value: website.websiteNiche,
      icon: Target,
    },
    {
      label: "Website language",
      value: website.websiteLanguage,
      icon: Languages,
    },
    {
      label: "Target audience country",
      value: website.targetAudienceCountry,
      icon: MapPin,
    },
    {
      label: "Submitted on",
      value: website.createdAt.toLocaleDateString(),
      icon: CalendarDays,
    },
  ];

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c]">
      {/* Header */}
      {/* <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b2e24] text-base font-bold text-white">
              L
            </span>
            <span className="text-lg font-bold tracking-tight text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <PublisherAccountMenu />
        </div>
      </header> */}

      {/* Full-width content */}
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Back navigation */}
        <Link
          href="/publisher/websites"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#687870] transition-colors hover:text-[#0e7a5a]"
        >
          <ArrowLeft size={16} />
          Back to my websites
        </Link>

        {/* Page heading */}
        <section className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h1 className="break-words text-2xl font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                {website.websiteName}
              </h1>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusConfig.className}`}
              >
                <StatusIcon size={13} />
                {statusConfig.label}
              </span>
            </div>

            <a
              href={website.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 break-all text-sm text-[#0e7a5a] hover:underline"
            >
              <Globe2 size={14} className="shrink-0" />
              {website.websiteUrl}
              <ExternalLink size={13} className="shrink-0" />
            </a>

            <p className="mt-2 text-sm text-[#82918b]">
              View and manage your website profile, performance details and publishing services.
            </p>

            <p className="mt-2 text-sm text-[#687870]">
              {statusConfig.description}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href={`/publisher/websites/${website.id}/services`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dce5df] bg-white px-4 text-sm font-semibold text-[#263b32] transition-colors hover:border-[#b8d9cb] hover:bg-[#f4faf6]"
            >
              Manage services
              <ArrowUpRight size={15} />
            </Link>

            <Link
              href={`/publisher/websites/${website.id}/edit`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-sm  !text-white font-semibold text-white transition-colors hover:bg-[#0a6149]"
            >
              <Pencil size={15} />
              Edit website
            </Link>
          </div>
        </section>

        {/* Summary cards */}
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)]">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#687870]">
                Monthly visitors
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                <Users size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-[#12211c]">
              {website.monthlyTraffic.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#82918b]">
              Publisher-reported traffic
            </p>
          </div>

          <div className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)]">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#687870]">
                Domain Rating
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                <BarChart3 size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-[#12211c]">
              {website.domainRating ?? "—"}
            </p>
            <p className="mt-1 text-xs text-[#82918b]">
              Reported domain rating
            </p>
          </div>

          <div className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)] sm:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#687870]">
                Domain Authority
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                <TrendingUp size={18} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-[#12211c]">
              {website.domainAuthority ?? "—"}
            </p>
            <p className="mt-1 text-xs text-[#82918b]">
              Reported domain authority
            </p>
          </div>
        </section>

        {/* Main content */}
        <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
          <div className="min-w-0 space-y-5">
            {/* Website information */}
            <section className="overflow-hidden rounded-xl border border-[#e0e7e3] bg-white shadow-[0_2px_8px_rgba(18,33,28,0.025)]">
              <div className="flex flex-col justify-between gap-3 border-b border-[#edf0ee] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-[#12211c]">
                    Website information
                  </h2>
                  <p className="mt-1 text-sm text-[#82918b]">
                    Basic details associated with your listing
                  </p>
                </div>

                <Link
                  href={`/publisher/websites/${website.id}/edit`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0e7a5a] hover:text-[#0a6149]"
                >
                  <Pencil size={14} />
                  Edit details
                </Link>
              </div>

              <dl className="grid grid-cols-1 gap-x-8 px-5 py-1 sm:grid-cols-2 sm:px-6">
                {details.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 border-b border-[#edf0ee] py-4 last:border-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                        <Icon size={17} />
                      </span>

                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-[#82918b]">
                          {item.label}
                        </dt>
                        <dd className="mt-1 break-words text-sm font-semibold text-[#263b32]">
                          {item.value}
                        </dd>
                      </div>
                    </div>
                  );
                })}
              </dl>
            </section>

            {/* Website description */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)] sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                  <Globe2 size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#12211c]">
                    About this website
                  </h2>
                  <p className="mt-0.5 text-sm text-[#82918b]">
                    Publisher-provided website description
                  </p>
                </div>
              </div>

              <p className="whitespace-pre-line text-sm leading-7 text-[#5f6f69]">
                {website.websiteDescription}
              </p>
            </section>

            {/* Latest review note */}
            {website.rejectionReason && (
              <section className="rounded-xl border border-rose-200 bg-rose-50/70 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600">
                    <ShieldCheck size={18} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-rose-900">
                      Latest review note
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-rose-800/80">
                      {website.rejectionReason}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="min-w-0 space-y-5">
            {/* Domain metrics */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf7f2] text-[#0e7a5a]">
                  <TrendingUp size={18} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#12211c]">
                    Domain metrics
                  </h2>
                  <p className="text-xs text-[#82918b]">
                    Reported domain statistics
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#edf0ee] pb-4">
                  <span className="text-sm text-[#687870]">
                    Domain Rating
                  </span>
                  <span className="text-lg font-bold tabular-nums text-[#12211c]">
                    {website.domainRating ?? "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#687870]">
                    Domain Authority
                  </span>
                  <span className="text-lg font-bold tabular-nums text-[#12211c]">
                    {website.domainAuthority ?? "—"}
                  </span>
                </div>
              </div>

              <div className="mt-5 rounded-lg bg-[#f3f6f4] p-3">
                <p className="text-xs leading-5 text-[#82918b]">
                  These metrics are self-reported by the publisher and have
                  not been independently verified.
                </p>
              </div>
            </section>

            {/* Quick actions */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_rgba(18,33,28,0.025)]">
              <h2 className="text-sm font-bold text-[#12211c]">
                Manage your website
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#82918b]">
                Keep your listing accurate and your services up to date.
              </p>

              <div className="mt-4 space-y-2">
                <Link
                  href={`/publisher/websites/${website.id}/services`}
                  className="group flex items-center justify-between rounded-lg border border-[#e0e7e3] px-4 py-3 transition-colors hover:border-[#b8d9cb] hover:bg-[#f4faf6]"
                >
                  <span className="text-sm font-semibold text-[#263b32]">
                    Services &amp; pricing
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-[#82918b] transition-colors group-hover:text-[#0e7a5a]"
                  />
                </Link>

                <Link
                  href={`/publisher/websites/${website.id}/edit`}
                  className="group flex items-center justify-between rounded-lg border border-[#e0e7e3] px-4 py-3 transition-colors hover:border-[#b8d9cb] hover:bg-[#f4faf6]"
                >
                  <span className="text-sm font-semibold text-[#263b32]">
                    Edit website profile
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-[#82918b] transition-colors group-hover:text-[#0e7a5a]"
                  />
                </Link>

                <a
                  href={website.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-lg border border-[#e0e7e3] px-4 py-3 transition-colors hover:border-[#b8d9cb] hover:bg-[#f4faf6]"
                >
                  <span className="text-sm font-semibold text-[#263b32]">
                    Visit live website
                  </span>
                  <ExternalLink
                    size={15}
                    className="text-[#82918b] transition-colors group-hover:text-[#0e7a5a]"
                  />
                </a>
              </div>
            </section>

            {/* Trust note */}
            <section className="rounded-xl border border-[#dcece3] bg-[#edf7f2] p-5">
              <div className="flex items-center gap-2 text-[#0e7a5a]">
                <ShieldCheck size={17} />
                <h2 className="text-sm font-bold">Keep it up to date</h2>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#5f756a]">
                Accurate website details help advertisers understand your
                audience and evaluate your publishing opportunities.
              </p>
            </section>
          </aside>
        </div>

        {/* Footer */}
        <footer className="mt-7 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-[#82918b]">
            Website traffic and domain metrics are publisher-reported and not
            independently verified.
          </p>
          <p className="text-xs text-[#a0aaa5]">
            Website submitted on {website.createdAt.toLocaleDateString()}
          </p>
        </footer>
      </div>
    </main>
  );
}
