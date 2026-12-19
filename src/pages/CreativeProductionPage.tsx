import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { CREATIVE_CAPABILITIES, AD_HOUSE_BRAND } from '../config/brand';
import { buildCustomProductionWhatsAppUrl } from '../lib/whatsapp';

export function CreativeProductionPage() {
  const [serviceType, setServiceType] = useState(CREATIVE_CAPABILITIES[0].title);
  const [contactName, setContactName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [details, setDetails] = useState('');

  const whatsappUrl = buildCustomProductionWhatsAppUrl({
    serviceType,
    contactName: contactName.trim() || undefined,
    quantity: quantity.trim() || undefined,
    details: details.trim() || undefined,
  });

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
          Studio &amp; Manufacturing
        </p>
        <h1 className="mt-3 font-editorial text-5xl font-medium text-white sm:text-6xl">
          Creative Production
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#C7C7C7]">
          From concept development and graphic design to garment production and DTF printing, AD
          HOUSE delivers creative solutions for individuals, businesses, organisations, and
          institutions.
        </p>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="divide-y divide-[#222222] border-t border-b border-[#222222]">
              {CREATIVE_CAPABILITIES.map((cap) => (
                <div key={cap.index} className="grid grid-cols-1 gap-2 py-7 sm:grid-cols-12 sm:gap-6">
                  <p className="font-mono text-xs tabular-nums text-[#D6A52D] sm:col-span-2">
                    {cap.index}.
                  </p>
                  <div className="sm:col-span-10">
                    <h2 className="font-editorial text-3xl font-medium text-white">{cap.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#C7C7C7]">{cap.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#262626] bg-[#111111] p-6 sm:p-8">
              <h2 className="font-editorial text-3xl font-medium text-white">
                Request a Custom Quote
              </h2>
              <p className="mt-2 text-sm text-[#C7C7C7]">
                Prepare your brief below to open a pre-filled WhatsApp enquiry with{' '}
                {AD_HOUSE_BRAND.whatsappDisplay}. This opens WhatsApp directly and does not store an
                order in the website database.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="serviceType"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Service Needed
                  </label>
                  <select
                    id="serviceType"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="mt-2 min-h-[46px] w-full border border-[#303030] bg-[#080808] px-3.5 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  >
                    {CREATIVE_CAPABILITIES.map((cap) => (
                      <option key={cap.index} value={cap.title}>
                        {cap.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contactName"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Your Name or Organisation
                  </label>
                  <input
                    id="contactName"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Lamin Touray / Organisation name"
                    className="mt-2 min-h-[46px] w-full border border-[#303030] bg-[#080808] px-3.5 text-sm text-white placeholder-[#666666] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quantity"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Estimated Quantity
                  </label>
                  <input
                    id="quantity"
                    type="text"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 25 shirts, 50 uniforms"
                    className="mt-2 min-h-[46px] w-full border border-[#303030] bg-[#080808] px-3.5 text-sm text-white placeholder-[#666666] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="details"
                    className="block text-xs font-medium tracking-[0.08em] uppercase text-[#C7C7C7]"
                  >
                    Project Details
                  </label>
                  <textarea
                    id="details"
                    rows={4}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Garment type, colours, artwork/printing notes, or target date"
                    className="mt-2 w-full border border-[#303030] bg-[#080808] p-3.5 text-sm text-white placeholder-[#666666] focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-[#D6A52D] px-6 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Continue on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
