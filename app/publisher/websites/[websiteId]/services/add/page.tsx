
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  ShieldCheck,
  Globe2,
  Wallet,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { notFound } from "next/navigation";

import { PublisherServiceForm } from "@/components/publisher/PublisherServiceForm";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { requirePublisherProfile } from "@/lib/auth";
import { getCurrencyOptions } from "@/lib/currency-options";
import { prisma } from "@/lib/prisma";

type AddServicePageProps = {
  params: Promise<{ websiteId: string }>;
};

export default async function AddWebsiteServicePage({
  params,
}: AddServicePageProps) {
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
    },
  });

  if (!website) notFound();

  const currencyOptions = getCurrencyOptions();
  const servicesUrl = `/publisher/websites/${website.id}/services`;

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      {/* Header */}
      {/* <header className="sticky top-0 z-30 border-b border-[#e0e7e3] bg-white">
        <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="inline-flex items-center gap-2.5 text-[17px] font-bold tracking-tight text-[#12211c]"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-[#0e7a5a] text-[16px] text-white">
              L
            </span>
            LinkLedger
          </Link>

          <PublisherAccountMenu />
        </div>
      </header> */}

      {/* Page content */}
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-2 text-[12px] sm:text-[13px]"
        >
          <Link
            href={`/publisher/websites/${website.id}`}
            className="text-[#718079] transition-colors hover:text-[#0e7a5a]"
          >
            My websites
          </Link>

          <span className="text-[#c1cbc6]">/</span>

          <Link
            href={servicesUrl}
            className="text-[#718079] transition-colors hover:text-[#0e7a5a]"
          >
            Services &amp; pricing
          </Link>

          <span className="text-[#c1cbc6]">/</span>

          <span className="font-semibold text-[#263b32]">
            Add service
          </span>
        </nav>

        {/* Page heading */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[25px] font-bold tracking-tight text-[#12211c] sm:text-[28px]">
                Add new service
              </h1>

              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#dcebe2] bg-[#eaf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#0a6149]">
                <BriefcaseBusiness size={12} />
                New listing
              </span>
            </div>

            <p className="mt-1.5 text-[13px] leading-5 text-[#6b7c75]">
              Create a service offer and define its pricing and publishing
              terms.
            </p>
          </div>

          <Link
            href={servicesUrl}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#dfe7e2] bg-white px-3.5 text-[12px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f8fbf9] hover:text-[#0e7a5a] sm:self-auto"
          >
            <ArrowLeft size={14} />
            Back to services
          </Link>
        </div>

        {/* Website context */}
        <section className="mb-6 flex flex-col gap-3 rounded-xl border border-[#e0e7e3] bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eaf6f0] text-[#0e7a5a]">
              <Globe2 size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#82918b]">
                Adding service for
              </p>

              <p className="mt-0.5 truncate text-[15px] font-semibold text-[#12211c]">
                {website.websiteName}
              </p>
            </div>
          </div>

          <Link
            href={`/publisher/websites/${website.id}`}
            className="inline-flex items-center gap-1.5 self-start text-[12px] font-semibold text-[#0e7a5a] transition hover:text-[#0a6149] sm:self-center"
          >
            View website
            <ArrowRight size={13} />
          </Link>
        </section>

        {/* Information notice */}
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-[#dcebe3] bg-[#edf6f1] px-4 py-3.5">
          <ShieldCheck
            size={18}
            className="mt-0.5 shrink-0 text-[#0e7a5a]"
          />

          <div>
            <p className="text-[13px] font-semibold text-[#244537]">
              Keep your service details accurate
            </p>

            <p className="mt-1 text-[12px] leading-5 text-[#60776a]">
              Clear pricing, delivery timelines and publishing requirements
              help advertisers understand exactly what they are purchasing.
            </p>
          </div>
        </div>

        {/* Main content */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
          {/* Service form */}
          <section className="min-w-0 overflow-hidden rounded-xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.035)]">
            <div className="border-b border-[#edf0ee] px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eaf6f0] text-[#0e7a5a]">
                  <BriefcaseBusiness size={19} />
                </div>

                <div>
                  <h2 className="text-[17px] font-bold text-[#12211c]">
                    Service information
                  </h2>

                  <p className="mt-1 text-[13px] leading-5 text-[#718079]">
                    Enter the details of the service you want to offer.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <PublisherServiceForm
                websiteId={website.id}
                currencyOptions={currencyOptions}
              />
            </div>
          </section>

          {/* Sidebar */}
          <aside className="space-y-5">
            {/* Publishing checklist */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.035)]">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#eaf6f0] text-[#0e7a5a]">
                  <CheckCircle2 size={18} />
                </div>

                <h3 className="text-[14px] font-bold text-[#12211c]">
                  Publishing checklist
                </h3>
              </div>

              <p className="mt-3 text-[12px] leading-5 text-[#718079]">
                Review these details before creating your listing.
              </p>

              <div className="mt-5 space-y-4">
                <ChecklistItem label="Clear service name" />
                <ChecklistItem label="Accurate pricing and currency" />
                <ChecklistItem label="Defined delivery timeline" />
                <ChecklistItem label="Link placement options" />
                <ChecklistItem label="Publishing requirements" />
              </div>
            </section>

            {/* Pricing information */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.035)]">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f0f5f2] text-[#526b5e]">
                  <Wallet size={18} />
                </div>

                <h3 className="text-[14px] font-bold text-[#12211c]">
                  Pricing details
                </h3>
              </div>

              <p className="mt-3 text-[12px] leading-5 text-[#718079]">
                Set a price that accurately reflects the work, placement
                and publishing value included in your offer.
              </p>
            </section>

            {/* Service guidelines */}
            <section className="rounded-xl border border-[#e0e7e3] bg-white p-5 shadow-[0_1px_3px_rgba(18,33,28,0.035)]">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f0f5f2] text-[#526b5e]">
                  <FileText size={18} />
                </div>

                <h3 className="text-[14px] font-bold text-[#12211c]">
                  Service guidelines
                </h3>
              </div>

              <p className="mt-3 text-[12px] leading-5 text-[#718079]">
                You can create multiple offers for the same website. Each
                offer can have different pricing, delivery times and
                publishing requirements.
              </p>
            </section>

            {/* Back link */}
            <Link
              href={servicesUrl}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#dfe7e2] bg-white px-4 text-[13px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f8fbf9] hover:text-[#0e7a5a]"
            >
              <ArrowLeft size={14} />
              Back to services
            </Link>
          </aside>
        </div>

        {/* Bottom navigation */}
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#e0e7e3] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-[13px] font-semibold text-[#12211c]">
              Manage your existing offers
            </p>

            <p className="mt-1 text-[12px] text-[#82918b]">
              View and update services listed for this website.
            </p>
          </div>

          <Link
            href={servicesUrl}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0a6149]"
          >
            View all services
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#e0e7e3] bg-white">
        <div className="flex w-full flex-col gap-2 px-4 py-5 text-[12px] text-[#82918b] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© 2026 LinkLedger</span>

          <span>Publisher workspace</span>
        </div>
      </footer>
    </main>
  );
}

function ChecklistItem({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-[19px] shrink-0 items-center justify-center rounded-full bg-[#eaf6f0] text-[#0e7a5a]">
        <CheckCircle2 size={12} />
      </span>

      <span className="text-[12px] font-medium text-[#52645c]">
        {label}
      </span>
    </div>
  );
}
