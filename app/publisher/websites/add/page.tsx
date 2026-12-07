
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Clock3,
  Globe2,
} from "lucide-react";
import { PublisherWebsiteForm } from "@/components/publisher/PublisherWebsiteForm";
import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { requirePublisherProfile } from "@/lib/auth";

const steps = [
  {
    title: "Submit details",
    description: "Tell us about your website and publication.",
    icon: Globe2,
  },
  {
    title: "Pending review",
    description: "Your website enters our review queue.",
    icon: Clock3,
  },
  {
    title: "Admin approval",
    description: "Get approved and become visible to advertisers.",
    icon: CheckCircle2,
  },
];

export default async function AddPublisherWebsitePage() {
  await connection();
  await requirePublisherProfile();

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white/90 backdrop-blur-xl">
        <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 2xl:px-16">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#14966f] to-[#0a6149] text-lg font-bold text-white shadow-[0_6px_16px_-4px_rgba(14,122,90,0.5)] transition-transform group-hover:scale-105">
              L
            </span>

            <span className="text-[19px] font-extrabold tracking-[-0.7px] text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0e7a5a]" />
              </span>

              <span className="text-[11px] font-bold tracking-[0.04em] text-[#28634d]">
                Publisher workspace
              </span>
            </div>

            <PublisherAccountMenu />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate w-full overflow-hidden bg-[#08241c] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.07)_1px,transparent_0)] bg-[length:24px_24px]" />

        <div className="pointer-events-none absolute -right-24 -top-44 -z-10 h-[480px] w-[480px] rounded-full bg-[#1aa57a]/25 blur-[110px]" />

        <div className="pointer-events-none absolute -bottom-52 left-[20%] -z-10 h-[360px] w-[560px] rounded-full bg-[#0e7a5a]/30 blur-[110px]" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#8de0b9]/40 to-transparent" />

        <div className="w-full px-5 pb-10 pt-8 sm:px-8 lg:px-12 lg:pb-12 lg:pt-12 2xl:px-16">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex flex-wrap items-center gap-2 text-[12px] text-[#9cbdae]"
          >
            <Link
              href="/publisher/websites"
              className="transition-colors hover:text-[#8de0b9]"
            >
              My websites
            </Link>

            <span aria-hidden="true">/</span>

            <span className="font-semibold text-white">
              Add website
            </span>
          </nav>

          {/* Hero content */}
          <div className="flex flex-col justify-between gap-10 xl:flex-row xl:items-end">
            <div className="max-w-[680px]">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 backdrop-blur">
                <Sparkles size={13} className="text-[#8de0b9]" />

                <span className="text-[12px] font-semibold text-[#d6eee2]">
                  Publisher workspace
                </span>
              </div>

              <h1 className="text-[38px] font-bold leading-[1.06] tracking-[-1.8px] sm:text-[50px] lg:text-[60px]">
                Add a website,
                <br />

                <span className="bg-gradient-to-r from-[#8de0b9] via-[#b5f0d3] to-[#e8f8a8] bg-clip-text text-transparent">
                  grow your business.
                </span>
              </h1>

              <p className="mt-5 max-w-[580px] text-[15px] leading-7 text-[#bcd5c9] sm:text-[16px]">
                Submit your publication to LinkLedger and start connecting
                with advertisers looking for quality websites.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 text-[12px] font-medium text-[#bcd5c9]">
              <ShieldCheck size={17} className="text-[#8de0b9]" />
              Reviewed before going live
            </div>
          </div>

          {/* Steps */}
          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-white/10 bg-[#0b2f25]/90 p-5 backdrop-blur-sm transition-colors hover:border-[#8de0b9]/30 lg:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0e7a5a] text-white ring-1 ring-[#8de0b9]/30">
                      <Icon size={17} />
                    </span>

                    <span className="text-[12px] font-bold tabular-nums text-[#8de0b9]">
                      STEP 0{index + 1}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[15px] font-bold text-white">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-[12px] leading-5 text-[#9cbdae]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="w-full px-5 pb-14 pt-8 sm:px-8 lg:px-12 lg:pt-10 2xl:px-16">
        {/* IMPORTANT: Removed the 1100px max-width restriction */}
        <div className="mx-auto w-full max-w-none">
          {/* Review Notice */}
          <div className="flex items-start gap-4 rounded-2xl border border-[#dcebe2] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)] sm:p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a]">
              <ShieldCheck size={21} />
            </span>

            <div className="min-w-0">
              <h3 className="text-[14px] font-bold text-[#203d33]">
                Website review process
              </h3>

              <p className="mt-1 text-[12px] leading-6 text-[#718078] sm:text-[13px]">
                New websites are automatically marked as pending until an
                administrator reviews and approves them. Once approved,
                your website can become available to advertisers.
              </p>
            </div>
          </div>

          {/* Form Card */}
          <div className="mt-6 w-full overflow-hidden rounded-3xl border border-[#e0e7e3] bg-white shadow-[0_10px_30px_-24px_rgba(18,33,28,0.4)]">
            {/* Card Header */}
            <div className="border-b border-[#edf0ee] px-5 py-6 sm:px-8 sm:py-7 lg:px-10">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]">
                  <Globe2 size={20} />
                </span>

                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.5px] text-[#12211c] sm:text-[23px]">
                    Website information
                  </h2>

                  <p className="mt-1 text-[12px] text-[#82918b] sm:text-[13px]">
                    Enter your publication details below.
                  </p>
                </div>
              </div>
            </div>

            {/* Form Body */}
            <div className="w-full p-5 sm:p-8 lg:p-10 xl:p-12">
              <PublisherWebsiteForm />
            </div>
          </div>

          {/* Back Link */}
          <Link
            href="/publisher/websites"
            className="group mt-7 inline-flex items-center gap-2 rounded-lg text-[13px] font-bold text-[#5f6f69] transition-colors hover:text-[#0e7a5a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e7a5a]"
          >
            <ArrowLeft
              size={15}
              className="transition-transform duration-200 group-hover:-translate-x-1"
            />

            Back to my websites
          </Link>
        </div>

        {/* Footer */}
        <footer className="mt-12 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-5 text-[#82918b]">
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
      </section>
    </main>
  );
}
