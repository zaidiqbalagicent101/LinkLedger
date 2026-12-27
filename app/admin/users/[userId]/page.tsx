import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  UserRound,
  ShieldCheck,
  CalendarDays,
  Clock3,
  Globe2,
  Building2,
  Phone,
  Mail,
  FileText,
  Globe,
  Inbox,
} from "lucide-react";
import { notFound } from "next/navigation";
import { AdminUserStatusForm } from "@/components/admin/AdminUserStatusForm";
import { AdminUserDetailsView } from "@/components/admin/AdminUserDetailsView";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type AdminUserPageProps = {
  params: Promise<{ userId: string }>;
};

const roleStyles: Record<string, string> = {
  ADMIN: "border-purple-200 bg-purple-50 text-purple-700",
  PUBLISHER: "border-blue-200 bg-blue-50 text-blue-700",
  ADVERTISER: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const statusStyles: Record<string, string> = {
  ACTIVE: "border-green-200 bg-green-50 text-green-700",
  INACTIVE: "border-gray-200 bg-gray-100 text-gray-600",
  SUSPENDED: "border-red-200 bg-red-50 text-red-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
};

const websiteStatusStyles: Record<string, string> = {
  APPROVED: "border-green-200 bg-green-50 text-green-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
};

export default async function AdminUserDetailsPage({
  params,
}: AdminUserPageProps) {
  await connection();

  const admin = await requireRole("ADMIN");
  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      country: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      publisherProfile: {
        include: {
          websites: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              websiteName: true,
              websiteUrl: true,
              approvalStatus: true,
              createdAt: true,
              _count: { select: { services: true, orders: true } },
            },
          },
        },
      },
      publisherWallets: { select: { totalEarned: true, availableBalance: true, currency: true } },
      payoutRequests: { orderBy: { requestedAt: "desc" }, take: 10, select: { id: true, amount: true, currency: true, status: true, requestedAt: true } },
      _count: { select: { orders: true } },
    },
  });

  if (!user) notFound();

  return <AdminUserDetailsView user={user} isSelf={admin.id === user.id} />;
}
