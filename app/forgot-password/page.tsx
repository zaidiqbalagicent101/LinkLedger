"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, CheckCircle2, LoaderCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { requestPasswordResetAction, type PasswordResetState } from "@/lib/password-reset-actions";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState<PasswordResetState | undefined, FormData>(
    requestPasswordResetAction,
    undefined,
  );

  return (
    <AuthShell role="login">
      <div className="w-full max-w-[480px]">
        <Link
          href="/login"
          className="mb-7 inline-flex items-center gap-2 text-[13px] font-bold text-[#667085] hover:text-[#0a6149]"
        >
          <ArrowLeft size={16} />
          Back to log in
        </Link>

        <h1 className="text-[32px] font-bold leading-tight tracking-[-0.8px] text-[#172b24]">
          Reset your password
        </h1>
        <p className="mt-3 max-w-[420px] text-[15px] leading-6 text-[#667085]">
          Enter the email you signed up with. We will send you a link to choose a new password.
        </p>

        {state?.sent ? (
          <div className="mt-8 rounded-[12px] border border-[#dcefe6] bg-[#edf7f2] p-5">
            <div className="flex gap-3">
              <CheckCircle2 size={20} className="shrink-0 text-[#0e7a5a]" />
              <div>
                <p className="font-bold text-[#20473a]">Check your email</p>
                <p className="mt-1 text-[13px] leading-5 text-[#536b62]">
                  If an account matches that email, a password-reset link is on its way.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form action={formAction} className="mt-8">
            <label className="block">
              <span className="mb-2 block text-[12px] font-bold text-[#37536d]">Email</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="maya@northpeak.example"
                required
                className="h-[44px] w-full rounded-[8px] border border-[#d9dfe3] px-4 text-[14px] outline-none focus:border-[#0e7a5a] focus:ring-4 focus:ring-[#0e7a5a]/10"
              />
              {state?.errors?.email && (
                <span className="mt-1 block text-[12px] font-medium text-red-600">{state.errors.email}</span>
              )}
            </label>

            {state?.message && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                {state.message}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="mt-6 flex h-[44px] w-full items-center justify-center rounded-[8px] bg-[#0e7a5a] text-[14px] font-bold text-white hover:bg-[#0a6149] disabled:opacity-70"
            >
              {pending ? <><LoaderCircle size={17} className="mr-2 animate-spin" />Sending...</> : "Send reset link"}
            </button>
          </form>
        )}

        {!state?.sent && (
          <div className="mt-6 flex gap-3 rounded-[8px] border border-[#e3e9ee] bg-[#f3f7f9] p-4 text-[13px] leading-5 text-[#3d6178]">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#0e7a5a]" />
            <p>
              If this address has an account, the reset link is on its way. It works once and expires in 30 minutes.
              If you signed up with Google, log in with Google instead.
            </p>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
