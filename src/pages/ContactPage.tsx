import { useState } from 'react';
import { MessageCircle, ArrowUpRight } from 'lucide-react';
import { AD_HOUSE_BRAND } from '../config/brand';
import { buildGeneralWhatsAppUrl, buildWhatsAppUrl } from '../lib/whatsapp';

export function ContactPage() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const whatsappUrl = buildWhatsAppUrl(
    [
      'Hello AD HOUSE!',
      '',
      name.trim() ? `Name: ${name.trim()}` : null,
      message.trim() || 'I would like to enquire about your products and services.',
    ]
      .filter(Boolean)
      .join('\n'),
  );

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
          Contact
        </p>
        <h1 className="mt-3 font-editorial text-5xl font-medium text-white sm:text-6xl">
          Reach AD HOUSE
        </h1>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-5">
            <div className="border-t border-[#222222] pt-6">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
                WhatsApp
              </p>
              <div className="mt-2 flex flex-col gap-2">
                <a
                  href={buildGeneralWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-editorial text-3xl text-white transition-colors hover:text-[#D6A52D]"
                >
                  {AD_HOUSE_BRAND.whatsappDisplay}
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </a>
                <a
                  href={buildGeneralWhatsAppUrl(AD_HOUSE_BRAND.secondaryWhatsappDigits)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-editorial text-2xl text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
                >
                  {AD_HOUSE_BRAND.secondaryWhatsappDisplay}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="border-t border-[#222222] pt-6">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
                Instagram
              </p>
              <a
                href={AD_HOUSE_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 font-editorial text-3xl text-white transition-colors hover:text-[#D6A52D]"
              >
                {AD_HOUSE_BRAND.instagramHandle}
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>

            <div className="border-t border-[#222222] pt-6">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
                TikTok
              </p>
              <a
                href={AD_HOUSE_BRAND.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 font-editorial text-3xl text-white transition-colors hover:text-[#D6A52D]"
              >
                {AD_HOUSE_BRAND.tiktokHandle}
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>

            <div className="border-t border-[#222222] pt-6">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
                Primary Market
              </p>
              <p className="mt-2 font-editorial text-3xl text-white">
                {AD_HOUSE_BRAND.primaryMarket}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-[#262626] bg-[#111111] p-6 sm:p-10">
              <h2 className="font-editorial text-3xl font-medium text-white">
                Send a WhatsApp Message
              </h2>
              <p className="mt-2 text-sm text-[#C7C7C7]">
                Compose your message and launch WhatsApp directly with our official number.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-2 min-h-[46px] w-full border border-[#303030] bg-[#080808] px-3.5 text-sm text-white placeholder-[#666666] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about availability, sizing, delivery, or custom clothing..."
                    className="mt-2 w-full border border-[#303030] bg-[#080808] p-3.5 text-sm text-white placeholder-[#666666] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-[#D6A52D] px-8 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Open WhatsApp Chat
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
