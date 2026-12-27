"use client";

import { useActionState } from "react";
import { LoaderCircle, ShieldOff, ShieldCheck } from "lucide-react";
import { updateUserStatusAction, type AdminActionState } from "@/lib/admin-actions";

export function AdminUserStatusForm({
  userId,
  status,
  isSelf,
}: {
  userId: string;
  status: "ACTIVE" | "INACTIVE";
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<AdminActionState | undefined, FormData>(
    updateUserStatusAction,
    undefined,
  );
  const nextStatus = status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  return (
    <form className="space-y-4" action={action}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="status" value={nextStatus} />
      {nextStatus === "INACTIVE" && (
        <label className="block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Reason</span>
          <textarea
            name="reason"
            required
            placeholder="Required, visible to admins only"
            className="h-20 w-full resize-none rounded-lg border border-[#dce5df] px-3 py-2 text-[12px] text-[#34443d] outline-none focus:border-[#18805f]"
          />
        </label>
      )}
      {state?.message && <p className="text-[11px] text-[#a34a3d]" role="alert">{state.message}</p>}
      <button
        className={`min-h-11 w-full rounded-lg border text-[13px] font-bold disabled:cursor-not-allowed disabled:opacity-50 ${nextStatus === "INACTIVE" ? "border-[#eccdca] text-[#b42318] hover:bg-[#fff3f0]" : "border-[#18a77d] text-[#16734e] hover:bg-[#edf7f1]"}`}
        type="submit"
        disabled={pending || isSelf}
      >
        {pending ? <LoaderCircle className="mr-2 inline animate-spin" size={16} /> : nextStatus === "INACTIVE" ? <ShieldOff className="mr-2 inline" size={16} /> : <ShieldCheck className="mr-2 inline" size={16} />}
        {isSelf ? "Your account" : nextStatus === "INACTIVE" ? "Deactivate account" : "Activate account"}
      </button>
    </form>
  );
}