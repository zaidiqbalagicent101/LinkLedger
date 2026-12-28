import Link from "next/link";
import { MessageSquareText } from "lucide-react";

export function MakeOfferButton({
  websiteId,
  serviceId,
  alreadyPurchased = false,
}: {
  websiteId: string;
  serviceId: string;
  alreadyPurchased?: boolean;
}) {
  if (alreadyPurchased) {
    return (
      <button
        type="button"
        disabled
        title="You have already purchased this service"
        className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-lg border border-[#dfe7e2] bg-[#f3f6f4] px-2 text-[13px] font-semibold text-[#82918b] opacity-80"
      >
        <MessageSquareText size={14} />
        Make an offer
      </button>
    );
  }

  return (
    <Link
      href={`/advertiser/marketplace/${websiteId}/offer/${serviceId}`}
      className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#cfe0d5] bg-white px-2 text-[13px] font-semibold text-[#0e7a5a] transition-colors hover:bg-[#edf6f0]"
    >
      <MessageSquareText size={14} />
      Make an offer
    </Link>
  );
}