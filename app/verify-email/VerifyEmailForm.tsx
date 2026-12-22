"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import {
  resendVerificationAction,
  verifyEmailAction,
  type VerificationState,
} from "@/lib/email-verification-actions";

export function VerifyEmailForm({ email, role }: { email: string; role: string }) {
  const [verifyState, verifyAction, verifying] = useActionState<VerificationState | undefined, FormData>(verifyEmailAction, undefined);
  const [resendState, resendAction, resending] = useActionState<VerificationState | undefined, FormData>(resendVerificationAction, undefined);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function updateDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) inputs.current[index + 1]?.focus();
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    setDigits(Array.from({ length: 6 }, (_, index) => pasted[index] || ""));
    inputs.current[Math.min(pasted.length, 6) - 1]?.focus();
  }

  return (
    <AuthShell role={role === "publisher" ? "publisher" : "advertiser"}>
      <div className="w-full max-w-[480px] text-center">
        <div className="mx-auto grid size-[52px] place-items-center rounded-xl border border-[#e1e8e4] bg-white text-[#0e7a5a] shadow-sm">
          <MailCheck size={24} />
        </div>

        <h1 className="mt-7 text-[32px] font-bold leading-tight tracking-[-0.8px] text-[#172b24]">Check your email</h1>
        <p className="mx-auto mt-3 max-w-[430px] text-[14px] leading-6 text-[#667085]">
          We sent a 6-digit code to <strong className="text-[#37536d]">{email}</strong>. It expires in 15 minutes.
        </p>

        <form action={verifyAction} className="mt-8">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="code" value={digits.join("")} />

          <div className="flex justify-center gap-2" onPaste={handlePaste}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputs.current[index] = element; }}
                aria-label={`Digit ${index + 1}`}
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                onChange={(event) => updateDigit(index, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
                }}
                className="h-[56px] w-[56px] rounded-[9px] border border-[#cfdad5] bg-white text-center text-[21px] font-bold text-[#172b24] outline-none focus:border-[#0e7a5a] focus:ring-4 focus:ring-[#0e7a5a]/10"
              />
            ))}
          </div>

          {(verifyState?.error || resendState?.error) && (
            <p className="mt-4 text-[13px] font-medium text-red-600">{verifyState?.error || resendState?.error}</p>
          )}

          {resendState?.resent && (
            <p className="mt-4 text-[13px] font-medium text-[#0e7a5a]">A new code has been sent.</p>
          )}

          <button
            type="submit"
            disabled={verifying || digits.join("").length !== 6}
            className="mt-7 flex h-[44px] w-full items-center justify-center rounded-[9px] bg-[#0e7a5a] text-[14px] font-bold text-white hover:bg-[#0a6149] disabled:opacity-60"
          >
            {verifying ? <><LoaderCircle size={17} className="mr-2 animate-spin" />Verifying...</> : "Verify email"}
          </button>
        </form>

        <form action={resendAction} className="mt-5 flex items-center justify-between text-[13px] text-[#667085]">
          <span>No email? Check your spam folder.</span>
          <input type="hidden" name="email" value={email} />
          <button type="submit" disabled={resending} className="font-bold text-[#0a6149] hover:underline disabled:opacity-60">
            {resending ? "Sending..." : "Resend code"}
          </button>
        </form>

        <p className="mt-6 text-[13px] text-[#667085]">
          Wrong address? <Link href={role === "publisher" ? "/register/publisher" : "/register/advertiser"} className="font-bold text-[#0a6149] hover:underline">Change email</Link>
        </p>

        <Link href="/login" className="mt-8 inline-flex items-center gap-2 text-[13px] font-bold text-[#667085] hover:text-[#0a6149]">
          <ArrowLeft size={16} /> Back to log in
        </Link>
      </div>
    </AuthShell>
  );
}
