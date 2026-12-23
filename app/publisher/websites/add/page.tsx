import { connection } from "next/server";
import { PublisherWebsiteForm } from "@/components/publisher/PublisherWebsiteForm";
import { requirePublisherProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AddPublisherWebsitePage() {
  await connection();
  const user = await requirePublisherProfile();
  const profile = await prisma.publisherProfile.findUnique({
    where: { userId: user.id },
    select: {
      googleSearchConsoleIntegration: {
        select: { discoveredProperties: true },
      },
      bingWebmasterIntegration: { select: { id: true } },
    },
  });
  const googleProperties = Array.isArray(profile?.googleSearchConsoleIntegration?.discoveredProperties)
    ? profile.googleSearchConsoleIntegration.discoveredProperties.flatMap((property) =>
        typeof property === "object" && property !== null && "siteUrl" in property && typeof property.siteUrl === "string"
          ? [property.siteUrl]
          : [],
      )
    : [];

  return (
    <main className="min-h-full w-full overflow-y-auto bg-[#f3f7f4] text-[#12211c] antialiased">
      <div className="w-full px-5 pb-12 pt-6 sm:px-8 lg:px-8">
        <PublisherWebsiteForm
          compact
          draftKey={user.id}
          googleConnected={Boolean(profile?.googleSearchConsoleIntegration)}
          googleProperties={googleProperties}
          bingConnected={Boolean(profile?.bingWebmasterIntegration)}
        />
      </div>
    </main>
  );
}
