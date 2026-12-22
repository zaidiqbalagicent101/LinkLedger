"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { resetPasswordAction, type PasswordResetState } from "@/lib/password-reset-actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<PasswordResetState | undefined, FormData>(
    resetPasswordAction,
    undefined,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthShell role="login">
      <div className="w-full max-w-[480px]">
        <Link href="/login" className="mb-7 inline-flex items-center gap-2 text-[13px] font-bold text-[#667085] hover:text-[#0a6149]">
          <ArrowLeft size={16} /> Back to log in
        </Link>

        <h1 className="text-[32px] font-bold leading-tight tracking-[-0.8px] text-[#172b24]">Choose a new password</h1>
        <p className="mt-3 text-[15px] leading-6 text-[#667085]">Enter and confirm your new password.</p>

        {!token && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            This reset link is invalid or has expired.
          </p>
        )}

        {state?.message && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            {state.message}
          </p>
        )}

        <form action={formAction} className="mt-8 space-y-5">
          <input type="hidden" name="token" value={token} />

          <label className="block">
            <span className="mb-2 block text-[12px] font-bold text-[#37536d]">New password</span>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                className="h-[44px] w-full rounded-[8px] border border-[#d9dfe3] px-4 pr-12 text-[14px] outline-none focus:border-[#0e7a5a] focus:ring-4 focus:ring-[#0e7a5a]/10"
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password" className="absolute right-0 top-0 flex h-[44px] w-12 items-center justify-center text-[#667085]">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {state?.errors?.password && <span className="mt-1 block text-[12px] text-red-600">{state.errors.password}</span>}
          </label>

          <label className="block">
            <span className="mb-2 block text-[12px] font-bold text-[#37536d]">Confirm password</span>
            <input
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              className="h-[44px] w-full rounded-[8px] border border-[#d9dfe3] px-4 text-[14px] outline-none focus:border-[#0e7a5a] focus:ring-4 focus:ring-[#0e7a5a]/10"
            />
            {state?.errors?.confirmPassword && <span className="mt-1 block text-[12px] text-red-600">{state.errors.confirmPassword}</span>}
          </label>

          <button type="submit" disabled={pending || !token} className="flex h-[44px] w-full items-center justify-center rounded-[8px] bg-[#0e7a5a] text-[14px] font-bold text-white hover:bg-[#0a6149] disabled:opacity-70">
            {pending ? <><LoaderCircle size={17} className="mr-2 animate-spin" />Updating...</> : "Reset password"}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
