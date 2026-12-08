import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";

type PageProps = {
  searchParams: Promise<{ notice?: string }>;
};

export default function PublisherRegistrationPage({ searchParams }: PageProps) {
  return (
    <AuthShell role="publisher">
      <Suspense fallback={<div className="auth-form-wrap" />}>
        <PublisherRegistrationContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function PublisherRegistrationContent({ searchParams }: PageProps) {
  const params = await searchParams;
  return <AuthForm mode="register" role="publisher" notice={params.notice} />;
}