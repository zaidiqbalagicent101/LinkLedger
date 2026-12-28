import { Suspense } from "react";
import { AdvertiserSidebar } from "@/components/advertiser/AdvertiserSidebar";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdvertiserWorkspaceLoading />}>
      <ProtectedAdvertiserLayout>{children}</ProtectedAdvertiserLayout>
    </Suspense>
  );
}

function AdvertiserWorkspaceLoading() {
  return (
    <main className="workspace-page px-6 py-10" aria-live="polite" aria-busy="true">
      <div className="workspace-content">
        <p className="text-sm font-medium text-[#52665b]">Loading advertiser workspace...</p>
        <div className="mt-5 h-12 animate-pulse border border-[#e0e7e2] bg-white" />
      </div>
    </main>
  );
}

async function ProtectedAdvertiserLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("ADVERTISER");
  const [cartCount, shortlistCount] = await Promise.all([
    prisma.advertiserCartItem.count({ where: { advertiserId: user.id } }),
    prisma.advertiserShortlistItem.count({ where: { advertiserId: user.id } }),
  ]);

  return (
    <AdvertiserSidebar user={user} cartCount={cartCount} shortlistCount={shortlistCount}>
      {children}
    </AdvertiserSidebar>
  );
}