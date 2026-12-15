
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Globe2,
  ShieldCheck,
  ChartNoAxesCombined,
  Users,
} from "lucide-react";
import { PublisherWebsiteForm } from "@/components/publisher/PublisherWebsiteForm";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type EditWebsitePageProps = {
  params: Promise<{ websiteId: string }>;
};

export default async function EditPublisherWebsitePage({
  params,
}: EditWebsitePageProps) {
  await connection();

  const user = await requirePublisherProfile();
  const { websiteId } = await params;

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: websiteId,
      publisherProfile: { userId: user.id },
    },
    select: {
      id: true,
      websiteName: true,
      websiteUrl: true,
      websiteNiche: true,
      monthlyTraffic: true,
      websiteLanguage: true,
      targetAudienceCountry: true,
      websiteDescription: true,
      websiteLogo: true,
      domainRating: true,
      domainAuthority: true,
    },
  });

  if (!website) notFound();

  const stats = [
    {
      label: "Monthly traffic",
      value: website.monthlyTraffic.toLocaleString(),
      description: "Reported monthly visitors",
      icon: Users,
    },
    {
      label: "Domain Rating",
      value: website.domainRating ?? "—",
      description: "Out of 100",
      icon: ChartNoAxesCombined,
    },
    {
      label: "Domain Authority",
      value: website.domainAuthority ?? "—",
      description: "Out of 100",
      icon: Globe2,
    },
  ];

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      {/* Header */}
      {/* <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white/90 backdrop-blur-xl">
        <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0e7a5a] text-lg font-bold text-white shadow-[0_4px_12px_-4px_rgba(14,122,90,0.4)] transition-colors group-hover:bg-[#0a6149]">
              L
            </span>

            <span className="text-[19px] font-extrabold tracking-[-0.7px] text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#dcebe2] bg-white px-3 py-1.5 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0e7a5a]" />
              </span>

              <span className="text-[12px] font-medium text-[#0a6149]">
                Publisher workspace
              </span>
            </div>

            <PublisherAccountMenu />
          </div>
        </div>
      </header> */}

      {/* Page content */}
      <section className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-none">

          {/* Page header */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-[26px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                Edit website
              </h1>

              <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#6b7c75]">
                Update your publication information, audience details
                and website metrics for potential advertisers.
              </p>

              <a
                href={website.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-[12px] font-semibold text-[#0e7a5a] transition-colors hover:text-[#0a6149]"
              >
                {website.websiteName}
                <ArrowUpRight size={13} className="shrink-0" />
              </a>
            </div>

            <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#dcebe2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0a6149]">
              <ShieldCheck size={14} />
              Approval protected
            </div>
          </div>

          {/* Website statistics */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.04)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-[#6b7c75]">
                      {stat.label}
                    </span>

                    <Icon size={18} className="text-[#0e7a5a]" />
                  </div>

                  <div className="mt-3 break-words text-[28px] font-bold tracking-tight tabular-nums text-[#12211c]">
                    {stat.value}
                  </div>

                  <div className="mt-1 text-[12px] text-[#6b7c75]">
                    {stat.description}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Approval notice */}
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a]">
              <ShieldCheck size={19} />
            </span>

            <div className="min-w-0">
              <h3 className="text-[13px] font-bold text-[#203d33]">
                Website approval status is protected
              </h3>

              <p className="mt-1 text-[12px] leading-5 text-[#6b7c75]">
                You can update your submitted website details.
                Only an administrator can change its approval status.
              </p>
            </div>
          </div>

          {/* Website form */}
          <div className="w-full overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.04)]">
            <div className="border-b border-[#edf0ee] px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a]">
                  <Globe2 size={19} />
                </span>

                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-[#12211c]">
                    Website information
                  </h2>

                  <p className="mt-1 text-[12px] text-[#6b7c75]">
                    Make changes to your submitted publication details.
                  </p>
                </div>
              </div>
            </div>

            <div className="w-full p-4 sm:p-6 lg:p-7">
              <PublisherWebsiteForm website={website} />
            </div>
          </div>

          {/* Back link */}
          <Link
            href="/publisher/websites"
            className="group mt-6 inline-flex items-center gap-2 rounded-lg text-[13px] font-semibold text-[#5f6f69] transition-colors hover:text-[#0e7a5a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e7a5a]"
          >
            <ArrowLeft
              size={15}
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            />

            Back to my websites
          </Link>

          {/* Footer */}
          <footer className="mt-8 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[#8a9791]">
              © 2026 LinkLedger. All rights reserved.
            </p>

            <Link
              href="/publisher/websites"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#82918b] transition-colors hover:text-[#0e7a5a]"
            >
              My websites
              <ArrowRight size={13} />
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
