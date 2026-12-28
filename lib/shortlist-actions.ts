"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type ShortlistActionResult = {
  success: boolean;
  message?: string;
};

const cuidSchema = z.string().cuid();

export async function setWebsiteShortlist(
  websiteId: string,
  saved: boolean,
): Promise<ShortlistActionResult> {
  const user = await requireRole("ADVERTISER");
  const parsedId = cuidSchema.safeParse(websiteId);
  if (!parsedId.success) return { success: false, message: "This website could not be saved." };

  const website = await prisma.publisherWebsite.findFirst({
    where: {
      id: parsedId.data,
      approvalStatus: "APPROVED",
      services: { some: { isActive: true, archivedAt: null } },
    },
    select: {
      id: true,
      services: {
        where: { isActive: true, archivedAt: null },
        select: { id: true },
      },
    },
  });
  if (!website) return { success: false, message: "This website is no longer available." };

  const serviceIds = website.services.map((service) => service.id);
  if (saved) {
    const existingItems = await prisma.advertiserShortlistItem.findMany({
      where: { advertiserId: user.id },
      select: { publisherServiceId: true },
    });
    const existingServiceIds = new Set(existingItems.map((item) => item.publisherServiceId));
    const newServiceIds = serviceIds.filter((serviceId) => !existingServiceIds.has(serviceId));
    if (existingServiceIds.size + newServiceIds.length > 4) {
      return { success: false, message: "Compare up to 4 services. Remove one to add another." };
    }
    await prisma.advertiserShortlistItem.createMany({
      data: newServiceIds.map((publisherServiceId) => ({
        advertiserId: user.id,
        publisherServiceId,
      })),
      skipDuplicates: true,
    });
  } else {
    await prisma.advertiserShortlistItem.deleteMany({
      where: { advertiserId: user.id, publisherServiceId: { in: serviceIds } },
    });
  }

  revalidatePath("/advertiser/shortlist");
  revalidatePath(`/advertiser/marketplace/${website.id}`);
  return { success: true };
}

export async function removeShortlistedService(
  serviceId: string,
): Promise<ShortlistActionResult> {
  const user = await requireRole("ADVERTISER");
  const parsedId = cuidSchema.safeParse(serviceId);
  if (!parsedId.success) return { success: false, message: "This shortlist item could not be removed." };

  await prisma.advertiserShortlistItem.deleteMany({
    where: { advertiserId: user.id, publisherServiceId: parsedId.data },
  });
  revalidatePath("/advertiser/shortlist");
  revalidatePath("/advertiser/marketplace");
  return { success: true };
}
