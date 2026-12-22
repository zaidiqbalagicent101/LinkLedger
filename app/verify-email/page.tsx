import { Suspense } from "react";
import { VerifyEmailForm } from "./VerifyEmailForm";

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; role?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8faf9]" />}>
      <VerifyEmailContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmailContent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; role?: string }>;
}) {
  const params = await searchParams;
  return <VerifyEmailForm email={params.email || ""} role={params.role || "advertiser"} />;
}
