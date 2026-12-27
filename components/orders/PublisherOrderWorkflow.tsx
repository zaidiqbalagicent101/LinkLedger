"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, Send } from "lucide-react";
import {
  requestPublisherOrderCancellationAction,
  startPublisherOrderAction,
  submitFinalPublicationUrlAction,
  submitPublisherContentAction,
  type FulfillmentActionState,
} from "@/lib/order-fulfillment-actions";

type DraftValues = { mode: "link" | "text"; url: string; text: string; note: string };

const emptyDraft: DraftValues = { mode: "link", url: "", text: "", note: "" };
const inputClass = "min-h-11 w-full rounded-xl border border-[#cbd9d2] bg-white px-3.5 text-[13px] text-[#12211c] outline-none transition focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
const labelClass = "block text-[12px] font-bold text-[#34443d]";

export function PublisherDraftSubmission({
  orderId,
  initialContent,
}: {
  orderId: string;
  initialContent?: { contentUrl: string | null; contentText: string | null; feedback?: string | null };
}) {
  const [draft, setDraft] = useState<DraftValues>({
    ...emptyDraft,
    url: initialContent?.contentUrl ?? "",
    text: initialContent?.contentText ?? "",
    note: initialContent?.feedback ?? "",
  });
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [state, action, pending] = useActionState<FulfillmentActionState | undefined, FormData>(submitPublisherContentAction, undefined);
  const draftCleared = useRef(false);
  const storageKey = `publisher-order-draft:${orderId}`;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<DraftValues>;
          setDraft({
            mode: parsed.mode === "text" ? "text" : "link",
            url: typeof parsed.url === "string" ? parsed.url : initialContent?.contentUrl ?? "",
            text: typeof parsed.text === "string" ? parsed.text : initialContent?.contentText ?? "",
            note: typeof parsed.note === "string" ? parsed.note : initialContent?.feedback ?? "",
          });
        }
      } catch {
        // Local draft storage is optional; the form remains usable if storage is unavailable.
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [initialContent?.contentText, initialContent?.contentUrl, initialContent?.feedback, storageKey]);

  useEffect(() => {
    if (!ready) return;
    if (state?.message === "Content submitted to the advertiser." && !draftCleared.current) {
      draftCleared.current = true;
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore unavailable local draft storage.
      }
      return;
    }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // The explicit Save button reports whether local storage was available.
    }
  }, [draft, ready, state?.message, storageKey]);

  function saveDraft() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5 sm:p-6" aria-labelledby="draft-heading">
      <h2 id="draft-heading" className="text-[16px] font-bold text-[#12211c]">Send your draft</h2>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Draft format">
        <button type="button" aria-pressed={draft.mode === "link"} onClick={() => setDraft((current) => ({ ...current, mode: "link" }))} className={`min-h-11 rounded-xl border px-4 text-[12px] font-bold ${draft.mode === "link" ? "border-[#0b3025] bg-[#0b3025] text-white" : "border-[#cbd9d2] bg-white text-[#20372d] hover:bg-[#f8fbf9]"}`}>Share a link</button>
        <button type="button" aria-pressed={draft.mode === "text"} onClick={() => setDraft((current) => ({ ...current, mode: "text" }))} className={`min-h-11 rounded-xl border px-4 text-[12px] font-bold ${draft.mode === "text" ? "border-[#0b3025] bg-[#0b3025] text-white" : "border-[#cbd9d2] bg-white text-[#20372d] hover:bg-[#f8fbf9]"}`}>Write or paste here</button>
      </div>

      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="contentUrl" value={draft.mode === "link" ? draft.url : ""} />
        <input type="hidden" name="contentText" value={draft.mode === "text" ? draft.text : ""} />
        <input type="hidden" name="feedback" value={draft.note} />
        <label className={labelClass}>
          {draft.mode === "link" ? "Link to the draft" : "Draft article"}
          {draft.mode === "link" ? (
              <input className={`${inputClass} mt-2`} type="url" value={draft.url} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, url: event.target.value })); }} placeholder="https://docs.example/your-draft" />
          ) : (
            <textarea className={`${inputClass} mt-2 min-h-48 resize-y py-3`} value={draft.text} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, text: event.target.value })); }} maxLength={100000} placeholder="Write or paste your draft here…" />
          )}
          {draft.mode === "link" && <span className="mt-1.5 block text-[12px] font-normal text-[#718078]">Make sure anyone with the link can view it.</span>}
        </label>
        <label className={labelClass}>
          Note to the advertiser (optional)
          <textarea className={`${inputClass} mt-2 min-h-16 resize-y py-3 font-normal`} value={draft.note} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, note: event.target.value })); }} maxLength={5000} placeholder="Add a note about this draft…" />
        </label>
        {state?.errors?.contentUrl && <p role="alert" className="text-[12px] text-[#b42318]">{state.errors.contentUrl}</p>}
        {state?.errors?.contentText && <p role="alert" className="text-[12px] text-[#b42318]">{state.errors.contentText}</p>}
        {state?.message && <p role="status" className="text-[12px] font-medium text-[#16734e]">{state.message}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0e8062] px-4 text-[13px] font-bold text-white transition hover:bg-[#096a50] disabled:cursor-wait disabled:opacity-60">
            {pending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}
            {pending ? "Sending…" : "Send draft"}
          </button>
          <button type="button" onClick={saveDraft} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#cbd9d2] bg-white px-4 text-[13px] font-bold text-[#20372d] hover:bg-[#f8fbf9]">
            {saved ? <Check size={15} /> : null}{saved ? "Saved" : "Save"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function PublisherStartOrderButton({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState<FulfillmentActionState | undefined, FormData>(startPublisherOrderAction, undefined);
  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5 sm:p-6">
      <h2 className="text-[16px] font-bold text-[#12211c]">Start this order</h2>
      <p className="mt-2 text-[13px] text-[#52645c]">Confirm that you are ready to begin work. The agreed delivery period is shown in the order summary.</p>
      <form action={action} className="mt-4">
        <input type="hidden" name="orderId" value={orderId} />
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-[#0e8062] px-4 text-[13px] font-bold text-white hover:bg-[#096a50] disabled:opacity-60">{pending ? "Starting…" : "Start order"}</button>
      </form>
      {state?.message && <p role="status" className="mt-3 text-[12px] text-[#16734e]">{state.message}</p>}
    </section>
  );
}

export function PublisherLiveUrlForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState<FulfillmentActionState | undefined, FormData>(submitFinalPublicationUrlAction, undefined);
  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5 sm:p-6">
      <h2 className="text-[16px] font-bold text-[#12211c]">Publish and share the live link</h2>
      <p className="mt-2 text-[13px] text-[#52645c]">Paste the final public URL so the advertiser can confirm the placement.</p>
      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="orderId" value={orderId} />
        <label className={labelClass}>Final live article URL
          <input name="publicationUrl" type="url" required maxLength={2048} className={inputClass} placeholder="https://your-site.example/article" />
        </label>
        {state?.errors?.publicationUrl && <p role="alert" className="text-[12px] text-[#b42318]">{state.errors.publicationUrl}</p>}
        {state?.message && <p role="status" className="text-[12px] text-[#16734e]">{state.message}</p>}
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-[#0e8062] px-4 text-[13px] font-bold text-white hover:bg-[#096a50] disabled:opacity-60">{pending ? "Submitting…" : "Submit live URL"}</button>
      </form>
    </section>
  );
}

export function PublisherCancellationRequest({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FulfillmentActionState | undefined, FormData>(requestPublisherOrderCancellationAction, undefined);

  return (
    <section className="rounded-2xl border border-[#dce5df] bg-white p-5" aria-labelledby="order-help-heading">
      <h2 id="order-help-heading" className="text-[15px] font-bold text-[#12211c]">Need help?</h2>
      <p className="mt-2 text-[13px] leading-5 text-[#52645c]">Something wrong with the brief? Message the advertiser first. If you cannot do it, you can ask to cancel.</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-4 min-h-10 w-full rounded-xl px-4 text-[13px] font-bold text-[#0e7a5a] hover:bg-[#f3f8f5]">Ask to cancel</button>
      ) : (
        <form action={action} className="mt-4 space-y-3">
          <input type="hidden" name="orderId" value={orderId} />
          <label className={labelClass}>Reason for cancellation
            <textarea name="reason" required maxLength={2000} className={`${inputClass} mt-2 min-h-24 resize-y py-3 font-normal`} placeholder="Tell us why you need to cancel this order." />
          </label>
          {state?.errors?.reason && <p role="alert" className="text-[12px] text-[#b42318]">{state.errors.reason}</p>}
          {state?.message && <p role="status" className="text-[12px] text-[#16734e]">{state.message}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="min-h-10 flex-1 rounded-xl bg-[#0e8062] px-3 text-[12px] font-bold text-white disabled:opacity-60">{pending ? "Sending…" : "Send request"}</button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-xl border border-[#cbd9d2] px-3 text-[12px] font-bold text-[#20372d]">Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
