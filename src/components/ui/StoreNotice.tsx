import { MessageCircle } from 'lucide-react';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';
import { AD_HOUSE_BRAND } from '../../config/brand';

interface StoreNoticeProps {
  title: string;
  description: string;
  showWhatsAppAction?: boolean;
}

export function StoreNotice({
  title,
  description,
  showWhatsAppAction = true,
}: StoreNoticeProps) {
  return (
    <div className="border border-[#262626] bg-[#111111] p-6 sm:p-8">
      <h2 className="font-editorial text-2xl font-medium text-white sm:text-3xl">{title}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C7C7C7] sm:text-base">
        {description}
      </p>
      {showWhatsAppAction && (
        <div className="mt-6">
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2.5 bg-[#D6A52D] px-6 py-3 text-xs font-semibold tracking-[0.08em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Enquire on WhatsApp ({AD_HOUSE_BRAND.whatsappDisplay})
          </a>
        </div>
      )}
    </div>
  );
}
