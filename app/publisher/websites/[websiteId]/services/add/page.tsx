
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { PublisherServiceForm } from "@/components/publisher/PublisherServiceForm";
import { requirePublisherProfile } from "@/lib/auth";
import { getCurrencyOptions } from "@/lib/currency-options";
import { prisma } from "@/lib/prisma";

type AddServicePageProps = {
  params: Promise<{ websiteId: string }>;
};

export default function AddWebsiteServicePage({
  params,
}: AddServicePageProps) {
  return (
    <Suspense fallback={<main className="min-h-screen w-full animate-pulse bg-[#f3f7f4]" aria-busy="true" />}>
      <AddWebsiteServiceContent params={params} />
    </Suspense>
  );
}

async function AddWebsiteServiceContent({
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
      approvalStatus: true,
    },
  });

  if (!website) notFound();

  const currencyOptions = getCurrencyOptions();

  return (
    <main className="min-h-screen w-full bg-[#f3f7f4] text-[#12211c] antialiased">
      <PublisherServiceForm
        websiteId={website.id}
        websiteName={website.websiteName}
        websiteApprovalStatus={website.approvalStatus}
        currencyOptions={currencyOptions}
      />
    </main>
  );
}
