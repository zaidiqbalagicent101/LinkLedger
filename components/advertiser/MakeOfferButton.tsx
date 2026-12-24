import Link from "next/link";
import { MessageSquareText } from "lucide-react";

export function MakeOfferButton({
  websiteId,
  serviceId,
}: {
  websiteId: string;
  serviceId: string;
}) {
  return (
    <Link
      href={`/advertiser/marketplace/${websiteId}/offer/${serviceId}`}
      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#cfe0d5] bg-white px-2 text-[11px] font-semibold text-[#0e7a5a] transition-colors hover:bg-[#edf6f0]"
    >
      <MessageSquareText size={14} />
      Make an offer
    </Link>
  );
}