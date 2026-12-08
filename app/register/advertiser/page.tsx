import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";

type PageProps = {
  searchParams: Promise<{ notice?: string }>;
};

export default function AdvertiserRegistrationPage({ searchParams }: PageProps) {
  return (
    <AuthShell role="advertiser">
      <Suspense fallback={<div className="auth-form-wrap" />}>
        <AdvertiserRegistrationContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function AdvertiserRegistrationContent({ searchParams }: PageProps) {
  const params = await searchParams;
  return <AuthForm mode="register" role="advertiser" notice={params.notice} />;
}