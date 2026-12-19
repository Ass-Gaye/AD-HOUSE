import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, MessageCircle, ShoppingBag, Sun, Moon, ChevronRight } from 'lucide-react';
import { AD_HOUSE_BRAND } from '../../config/brand';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';

const NAV_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/ndam', label: 'NDAM' },
  { to: '/creative-production', label: 'Production' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;

const DRAWER_STAGGER_CLASSES = [
  'delay-[40ms]',
  'delay-[75ms]',
  'delay-[110ms]',
  'delay-[145ms]',
  'delay-[180ms]',
  'delay-[215ms]',
  'delay-[250ms]',
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { totalItems } = useCart();
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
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

          {/* Zone 3: Theme toggle + Shopping Bag link + mobile hamburger button */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center border border-[#2C2C2C] text-white transition-colors duration-150 hover:border-[#D6A52D] hover:text-[#D6A52D]"
              aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-pressed={isLight}
              title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {isLight ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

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
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border border-[#262626] text-white transition-all duration-150 hover:border-[#D6A52D] hover:text-[#D6A52D] active:scale-95 md:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu-drawer"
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
        Mobile navigation backdrop & slide-in drawer rendered as siblings of <header>
        so CSS `backdrop-filter` on the header never traps `position: fixed` sizing.
      */}
      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={`fixed inset-x-0 top-[72px] bottom-0 z-40 bg-black/80 transition-opacity duration-300 ease-out md:hidden ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        id="mobile-menu-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        aria-label="Mobile navigation menu"
        className={`fixed top-[72px] right-0 bottom-0 z-50 flex w-full max-w-[380px] flex-col justify-between overflow-y-auto overscroll-contain border-t border-l border-[#222222] bg-[#080808] shadow-2xl transition-[transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
          mobileOpen
            ? 'visible pointer-events-auto translate-x-0'
            : 'invisible pointer-events-none translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#1F1F1F] px-6 py-4">
            <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D6A52D]">
              Navigation
            </span>
            <span className="text-xs text-[#8E8E8E]">{AD_HOUSE_BRAND.slogan}</span>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#1F1F1F]">
            <NavLink
              to="/"
              end
              onClick={closeMenu}
              className={({ isActive }) =>
                `group flex min-h-[58px] w-full items-center justify-between px-6 py-3 font-editorial text-[28px] leading-tight transition-[opacity,transform,color,background-color] duration-300 ease-out hover:bg-[#161616] active:opacity-75 ${
                  mobileOpen
                    ? `translate-x-0 opacity-100 ${DRAWER_STAGGER_CLASSES[0]}`
                    : 'translate-x-3 opacity-0 delay-0'
                } ${isActive ? 'text-[#D6A52D]' : 'text-white hover:text-[#D6A52D]'}`
              }
            >
              {({ isActive }) => (
                <>
                  <span>Home</span>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      isActive
                        ? 'translate-x-0.5 text-[#D6A52D]'
                        : 'text-[#8E8E8E] group-hover:translate-x-0.5 group-hover:text-[#D6A52D]'
                    }`}
                    aria-hidden="true"
                  />
                </>
              )}
            </NavLink>

            {NAV_LINKS.map((link, index) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `group flex min-h-[58px] w-full items-center justify-between px-6 py-3 font-editorial text-[28px] leading-tight transition-[opacity,transform,color,background-color] duration-300 ease-out hover:bg-[#161616] active:opacity-75 ${
                    mobileOpen
                      ? `translate-x-0 opacity-100 ${DRAWER_STAGGER_CLASSES[index + 1]}`
                      : 'translate-x-3 opacity-0 delay-0'
                  } ${isActive ? 'text-[#D6A52D]' : 'text-white hover:text-[#D6A52D]'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{link.label}</span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                        isActive
                          ? 'translate-x-0.5 text-[#D6A52D]'
                          : 'text-[#8E8E8E] group-hover:translate-x-0.5 group-hover:text-[#D6A52D]'
                      }`}
                      aria-hidden="true"
                    />
                  </>
                )}
              </NavLink>
            ))}

            <NavLink
              to="/cart"
              onClick={closeMenu}
              className={({ isActive }) =>
                `group flex min-h-[58px] w-full items-center justify-between px-6 py-3 font-editorial text-[28px] leading-tight transition-[opacity,transform,color,background-color] duration-300 ease-out hover:bg-[#161616] active:opacity-75 ${
                  mobileOpen
                    ? `translate-x-0 opacity-100 ${DRAWER_STAGGER_CLASSES[6]}`
                    : 'translate-x-3 opacity-0 delay-0'
                } ${isActive ? 'text-[#D6A52D]' : 'text-[#C7C7C7] hover:text-[#D6A52D]'}`
              }
            >
              {({ isActive }) => (
                <>
                  <span>Shopping Bag</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium tabular-nums text-[#D6A52D]">
                      ({totalItems})
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                        isActive
                          ? 'translate-x-0.5 text-[#D6A52D]'
                          : 'text-[#8E8E8E] group-hover:translate-x-0.5 group-hover:text-[#D6A52D]'
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-[#1F1F1F] px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 border border-[#2E2E2E] px-6 py-3 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors duration-150 hover:border-[#D6A52D] hover:bg-[#161616] hover:text-[#D6A52D] active:opacity-75"
          >
            {isLight ? (
              <>
                <Moon className="h-4 w-4" aria-hidden="true" />
                Switch to Dark Mode
              </>
            ) : (
              <>
                <Sun className="h-4 w-4" aria-hidden="true" />
                Switch to Light Mode
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeMenu}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-[#D6A52D] px-6 py-3 text-sm font-semibold tracking-[0.06em] uppercase text-[#080808] transition-colors duration-150 hover:bg-[#E5B742] active:opacity-90"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Order on WhatsApp
          </a>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#8E8E8E]">
            <span>
              {AD_HOUSE_BRAND.whatsappDisplay} / {AD_HOUSE_BRAND.secondaryWhatsappDisplay}
            </span>
            <span>{AD_HOUSE_BRAND.primaryMarket}</span>
          </div>
        </div>
      </div>
    </>
  );
}
