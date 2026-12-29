
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  UserRound,
  ShieldCheck,
  Globe2,
  Building2,
  CircleCheck,
  FileText,
  Image as ImageIcon,
} from "lucide-react";

import { PublisherProfileForm } from "@/components/publisher/PublisherProfileForm";
// import { PublisherAccountMenu } from "@/components/publisher/PublisherAccountMenu";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function PublisherOnboardingPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen w-full bg-[#f3f6f4]"
          aria-busy="true"
        />
      }
    >
      <PublisherOnboardingContent />
    </Suspense>
  );
}

async function PublisherOnboardingContent() {
  await connection();

  const user = await requireRole("PUBLISHER");

  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: {
      publisherName: true,
      businessName: true,
      country: true,
      contactNumber: true,
      description: true,
      profileImage: true,
    },
  });

  const isEditing = Boolean(profile);

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">

      {/* Header */}
      {/* <header className="sticky top-0 z-30 border-b border-[#e0e7e3] bg-white/90 backdrop-blur-xl">
        <div className="flex h-[68px] items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-10">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-tight text-[#12211c]"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-[#0e7a5a] text-lg text-white">
              L
            </span>
            LinkLedger
          </Link>

          <PublisherAccountMenu />
        </div>
      </header> */}

      {/* Main Content */}
      <section className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:px-10">

        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2 text-[12px] text-[#82918b]">
          <Link
            href="/publisher/dashboard"
            className="transition-colors hover:text-[#0e7a5a]"
          >
            Dashboard
          </Link>
          <span>/</span>
          <span className="font-medium text-[#12211c]">
            Publisher profile
          </span>
        </div>

        {/* Page Heading */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.8px] text-[#12211c] sm:text-[28px]">
              {isEditing ? "Publisher profile" : "Create your profile"}
            </h1>

            <p className="mt-1 max-w-2xl text-[13px] leading-5 text-[#718078]">
              {isEditing
                ? "Manage your publisher information, business details and public profile."
                : "Set up your publisher identity and introduce your business to potential advertisers."}
            </p>
          </div>

          <Link
            href="/publisher/dashboard"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#dce5df] bg-white px-4 text-[13px] font-semibold text-[#52665b] transition-all hover:border-[#c5d9ce] hover:bg-[#f8fbf9] hover:text-[#0e7a5a]"
          >
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>
        </div>

        {/* Overview Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Publisher identity
              </span>
              <UserRound size={18} className="text-[#0e7a5a]" />
            </div>

            <p className="text-[18px] font-bold tracking-tight text-[#12211c]">
              {profile?.publisherName || "Not provided"}
            </p>

            <p className="mt-1 truncate text-[12px] text-[#82918b]">
              Public publisher name
            </p>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Business information
              </span>
              <Building2 size={18} className="text-[#0e7a5a]" />
            </div>

            <p className="text-[18px] font-bold tracking-tight text-[#12211c]">
              {profile?.businessName || "Not provided"}
            </p>

            <p className="mt-1 truncate text-[12px] text-[#82918b]">
              Business or organization
            </p>
          </div>

          <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#5f6f69]">
                Profile status
              </span>
              <ShieldCheck size={18} className="text-[#0e7a5a]" />
            </div>

            <div className="flex items-center gap-2">
              <span className={`size-2 rounded-full ${isEditing ? "bg-[#0e7a5a]" : "bg-[#d69a35]"}`} />

              <p className="text-[18px] font-bold tracking-tight text-[#12211c]">
                {isEditing ? "Profile created" : "Setup required"}
              </p>
            </div>

            <p className="mt-1 text-[12px] text-[#82918b]">
              {isEditing
                ? "Keep your details up to date"
                : "Complete your publisher details"}
            </p>
          </div>
        </div>

        {/* Profile Content */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">

          {/* Main Form */}
          <section className="min-w-0 rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.06)] sm:p-7 lg:p-8">

            {/* Form Header */}
            <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#edf0ee] pb-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]">
                  <UserRound size={19} />
                </span>

                <div>
                  <h2 className="text-[17px] font-bold text-[#12211c]">
                    Profile information
                  </h2>

                  <p className="mt-1 text-[12px] text-[#82918b]">
                    {isEditing
                      ? "Update your publisher account details."
                      : "Enter your information to create your publisher profile."}
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f0f7f3] px-3 py-1.5 text-[11px] font-semibold text-[#28634d]">
                {isEditing ? (
                  <>
                    <CircleCheck size={13} />
                    Existing profile
                  </>
                ) : (
                  <>
                    <UserRound size={13} />
                    New profile
                  </>
                )}
              </span>
            </div>

            {/* Existing Form Component */}
            <PublisherProfileForm profile={profile} />

          </section>

          {/* Right Sidebar */}
          <aside className="space-y-4">

            {/* Profile Guidance */}
            <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.06)]">

              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]">
                  <ShieldCheck size={18} />
                </span>

                <h3 className="text-[14px] font-bold text-[#12211c]">
                  Profile guidelines
                </h3>
              </div>

              <p className="mt-3 text-[12px] leading-5 text-[#718078]">
                Provide accurate information so advertisers can understand
                your business and publication.
              </p>

              <div className="mt-5 space-y-4">
                <GuidelineItem
                  icon={<UserRound size={15} />}
                  label="Publisher name"
                  description="Use your professional identity."
                />

                <GuidelineItem
                  icon={<Building2 size={15} />}
                  label="Business details"
                  description="Add your business information."
                />

                <GuidelineItem
                  icon={<Globe2 size={15} />}
                  label="Country and contact"
                  description="Provide accurate contact details."
                />

                <GuidelineItem
                  icon={<FileText size={15} />}
                  label="Description"
                  description="Explain your publication and audience."
                />

                <GuidelineItem
                  icon={<ImageIcon size={15} />}
                  label="Profile image"
                  description="Use a recognizable profile image."
                />
              </div>
            </div>

            {/* Why Profile Matters */}
            <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 shadow-[0_2px_8px_-4px_rgba(18,33,28,0.06)]">

              <span className="grid size-10 place-items-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]">
                <Globe2 size={18} />
              </span>

              <h3 className="mt-4 text-[14px] font-bold text-[#12211c]">
                Build advertiser trust
              </h3>

              <p className="mt-2 text-[12px] leading-5 text-[#718078]">
                A clear publisher profile helps advertisers evaluate your
                business and understand the publication opportunities
                you offer.
              </p>
            </div>

            {/* Dashboard Link */}
            <Link
              href="/publisher/dashboard"
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#dce5df] bg-white px-4 text-[13px] font-semibold text-[#52665b] transition-all hover:border-[#c5d9ce] hover:bg-[#f0f7f3] hover:text-[#0e7a5a]"
            >
              Publisher dashboard
              <ArrowRight size={15} />
            </Link>

          </aside>
        </div>

        {/* Footer */}
        <p className="mt-10 pb-4 text-center text-[11px] text-[#a0aaa5]">
          © {new Date().getFullYear()} LinkLedger
        </p>

      </section>
    </main>
  );
}

function GuidelineItem({
  icon,
  label,
  description,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f0f7f3] text-[#0e7a5a]">
        {icon}
      </span>

      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-[#203d33]">
          {label}
        </p>
        <p className="mt-0.5 text-[11px] leading-4 text-[#82918b]">
          {description}
        </p>
      </div>
    </div>
  );
}
