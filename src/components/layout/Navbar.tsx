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

  // Close drawer on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock background scroll while drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Close on Escape key and when resizing up to desktop breakpoint
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen]);

  const closeMenu = () => setMobileOpen(false);

  return (
    <>
      <header className="sticky top-0 z-50 h-[72px] w-full border-b border-[#222222] bg-[#080808]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-3 px-4 sm:gap-6 sm:px-8 lg:gap-8 lg:px-12">
          {/* Zone 1: Official uncropped AD HOUSE logo */}
          <Link
            to="/"
            onClick={closeMenu}
            className="inline-flex h-12 shrink-0 items-center transition-opacity hover:opacity-90"
            aria-label="AD HOUSE — Home"
          >
            <img
              src={AD_HOUSE_BRAND.logoUrl}
              alt={AD_HOUSE_BRAND.logoAlt}
              loading="eager"
              decoding="async"
              className="h-10 w-auto object-contain mix-blend-lighten sm:h-12"
            />
          </Link>

          {/* Zone 2: Primary single-line desktop navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex lg:gap-8">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative shrink-0 whitespace-nowrap py-1 text-sm font-medium tracking-[0.02em] transition-colors duration-150 ${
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

          {/* Zone 3: Shopping Bag link + mobile hamburger button */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <Link
              to="/cart"
              onClick={closeMenu}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#2C2C2C] px-3 py-2 text-xs font-semibold tracking-[0.08em] uppercase text-white transition-colors duration-150 hover:border-[#D6A52D] hover:text-[#D6A52D] sm:gap-2 sm:px-4"
              aria-label={`Shopping bag with ${totalItems} items`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bag</span>
              <span className="font-mono tabular-nums text-[#D6A52D]">({totalItems})</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#262626] text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D] md:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/*
        Mobile navigation drawer rendered as a sibling of <header> so CSS
        `backdrop-filter` on the header never traps `position: fixed` sizing.
      */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-x-0 top-[72px] bottom-0 z-40 flex flex-col justify-between overflow-y-auto border-t border-[#222222] bg-[#080808] px-6 py-8 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#1F1F1F]">
            <NavLink
              to="/"
              end
              onClick={closeMenu}
              className={({ isActive }) =>
                `py-4 font-editorial text-3xl transition-colors ${
                  isActive ? 'text-[#D6A52D]' : 'text-white hover:text-[#D6A52D]'
                }`
              }
            >
              Home
            </NavLink>
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `py-4 font-editorial text-3xl transition-colors ${
                    isActive ? 'text-[#D6A52D]' : 'text-white hover:text-[#D6A52D]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/cart"
              onClick={closeMenu}
              className={({ isActive }) =>
                `py-4 font-editorial text-3xl transition-colors ${
                  isActive ? 'text-[#D6A52D]' : 'text-[#C7C7C7] hover:text-[#D6A52D]'
                }`
              }
            >
              Shopping Bag ({totalItems})
            </NavLink>
          </nav>

          <div className="mt-10 flex flex-col gap-4 border-t border-[#1F1F1F] pt-6">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-[#D6A52D] px-6 py-3 text-sm font-semibold tracking-[0.06em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Order on WhatsApp
            </a>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7C7C7]">
              <span>
                {AD_HOUSE_BRAND.whatsappDisplay} / {AD_HOUSE_BRAND.secondaryWhatsappDisplay}
              </span>
              <span>{AD_HOUSE_BRAND.primaryMarket}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
