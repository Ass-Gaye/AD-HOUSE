import { Link } from 'react-router-dom';
import { MessageCircle, ArrowUpRight } from 'lucide-react';
import { AD_HOUSE_BRAND } from '../../config/brand';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';

export function Footer() {
  const whatsappUrl = buildGeneralWhatsAppUrl();
  const secondaryWhatsappUrl = buildGeneralWhatsAppUrl(AD_HOUSE_BRAND.secondaryWhatsappDigits);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#222222] bg-[#080808] text-white">
      <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 lg:gap-10">
          {/* Brand Column with official uncropped logo */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-block transition-opacity hover:opacity-90">
              <img
                src={AD_HOUSE_BRAND.logoUrl}
                alt={AD_HOUSE_BRAND.logoAlt}
                loading="lazy"
                decoding="async"
                className="h-28 w-auto max-w-full object-contain mix-blend-lighten sm:h-32"
              />
            </Link>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#C7C7C7]">
              {AD_HOUSE_BRAND.storyParagraphs[0]}
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex min-h-[44px] items-center gap-2.5 border border-[#D6A52D] px-5 py-2.5 text-xs font-semibold tracking-[0.08em] uppercase text-[#D6A52D] transition-colors hover:bg-[#D6A52D] hover:text-[#080808]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp {AD_HOUSE_BRAND.whatsappDisplay}
            </a>
          </div>

          {/* Store Navigation */}
          <div className="md:col-span-3">
            <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#C7C7C7]">
              Explore
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <Link to="/shop" className="text-[#C7C7C7] transition-colors hover:text-white">
                  Shop Catalogue
                </Link>
              </li>
              <li>
                <Link to="/ndam" className="text-[#C7C7C7] transition-colors hover:text-white">
                  NDAM Collection
                </Link>
              </li>
              <li>
                <Link
                  to="/creative-production"
                  className="text-[#C7C7C7] transition-colors hover:text-white"
                >
                  Creative Production
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#C7C7C7] transition-colors hover:text-white">
                  About AD HOUSE
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-[#C7C7C7] transition-colors hover:text-white">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-4">
            <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#C7C7C7]">
              Connect
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
                >
                  WhatsApp: {AD_HOUSE_BRAND.whatsappDisplay}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={secondaryWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
                >
                  Phone / WhatsApp: {AD_HOUSE_BRAND.secondaryWhatsappDisplay}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={AD_HOUSE_BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
                >
                  Instagram: {AD_HOUSE_BRAND.instagramHandle}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={AD_HOUSE_BRAND.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
                >
                  TikTok: {AD_HOUSE_BRAND.tiktokHandle}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
              <li className="pt-1 text-[#8E8E8E]">Primary Market: {AD_HOUSE_BRAND.primaryMarket}</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#1D1D1D] pt-8 text-xs text-[#8E8E8E] sm:flex-row sm:items-center">
          <p>
            © {currentYear} {AD_HOUSE_BRAND.businessName} ({AD_HOUSE_BRAND.shortName}). All rights
            reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/contact" className="transition-colors hover:text-white">
              Contact
            </Link>
            <Link to="/admin" className="transition-colors hover:text-[#D6A52D]">
              Owner Access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
