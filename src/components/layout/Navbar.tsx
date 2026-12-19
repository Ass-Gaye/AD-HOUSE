import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, MessageCircle, ShoppingBag } from 'lucide-react';
import { AD_HOUSE_BRAND } from '../../config/brand';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';
import { useCart } from '../../context/CartContext';

const NAV_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/ndam', label: 'NDAM' },
  { to: '/creative-production', label: 'Production' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { totalItems } = useCart();
  const whatsappUrl = buildGeneralWhatsAppUrl();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 h-[72px] w-full border-b border-[#222222] bg-[#080808]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-8 lg:gap-8 lg:px-12">
        {/* Zone 1: Official uncropped AD HOUSE logo */}
        <Link
          to="/"
          className="inline-flex h-12 shrink-0 items-center transition-opacity hover:opacity-90"
          aria-label="AD HOUSE — Home"
        >
          <img
            src={AD_HOUSE_BRAND.logoUrl}
            alt={AD_HOUSE_BRAND.logoAlt}
            loading="eager"
            decoding="async"
            className="h-12 w-auto object-contain mix-blend-lighten"
          />
        </Link>

        {/* Zone 2: Primary single-line navigation */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 lg:gap-8">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `relative py-1 text-sm font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#D6A52D] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-[#D6A52D]'
                    : 'text-[#C7C7C7] hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Shopping Bag link + menu toggle on mobile */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/cart"
            className="inline-flex min-h-[42px] items-center gap-2 border border-[#2C2C2C] px-4 py-2 text-xs font-semibold tracking-[0.08em] uppercase text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#D6A52D] hover:text-[#D6A52D]"
            aria-label={`Shopping bag with ${totalItems} items`}
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bag</span>
            <span className="font-mono tabular-nums text-[#D6A52D]">({totalItems})</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center border border-[#262626] text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D] md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation overlay */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="fixed inset-x-0 top-[72px] bottom-0 z-50 flex flex-col justify-between overflow-y-auto border-t border-[#222222] bg-[#080808] px-6 py-8 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#1F1F1F]">
            <Link
              to="/"
              className="py-4 font-editorial text-3xl text-white transition-colors hover:text-[#D6A52D]"
            >
              Home
            </Link>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="py-4 font-editorial text-3xl text-white transition-colors hover:text-[#D6A52D]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/cart"
              className="py-4 font-editorial text-3xl text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
            >
              Shopping Bag ({totalItems})
            </Link>
          </nav>

          <div className="mt-10 flex flex-col gap-4 border-t border-[#1F1F1F] pt-6">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-[#D6A52D] px-6 py-3 text-sm font-semibold tracking-[0.06em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Order on WhatsApp
            </a>
            <div className="flex items-center justify-between text-xs text-[#C7C7C7]">
              <span>{AD_HOUSE_BRAND.whatsappDisplay}</span>
              <span>{AD_HOUSE_BRAND.primaryMarket}</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
