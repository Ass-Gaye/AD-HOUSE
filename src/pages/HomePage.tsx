import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, ArrowUpRight } from 'lucide-react';
import {
  AD_HOUSE_BRAND,
  CATEGORY_PREVIEW_MEDIA,
  CREATIVE_CAPABILITIES,
  NDAM_EDITORIAL_PHOTOS,
} from '../config/brand';
import { buildGeneralWhatsAppUrl } from '../lib/whatsapp';
import { fetchPublishedProducts } from '../services/catalog';
import { isSupabaseConfigured } from '../lib/supabase/client';
import type { StoreProduct } from '../types/domain';
import { BrandImage } from '../components/ui/BrandImage';
import { ProductCard, ProductCardSkeleton } from '../components/store/ProductCard';

const HOUSE_PILLARS = [
  { label: 'Flagship Collection', value: 'NDAM — Wear Your Victory' },
  { label: 'Apparel & Production', value: 'Garment Manufacturing' },
  { label: 'Bespoke Work', value: 'Custom Clothing & Design' },
  { label: 'Print Studio', value: 'DTF & Professional Printing' },
] as const;

export function HomePage() {
  const heroPhoto = NDAM_EDITORIAL_PHOTOS[0];
  const emblemPhoto = NDAM_EDITORIAL_PHOTOS[1];
  const lineupPhoto = NDAM_EDITORIAL_PHOTOS[2];
  const closeupPhoto = NDAM_EDITORIAL_PHOTOS[3];
  const whatsappUrl = buildGeneralWhatsAppUrl();

  const [featuredProducts, setFeaturedProducts] = useState<StoreProduct[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    async function loadFeatured() {
      try {
        const allPublished = await fetchPublishedProducts({ limit: 6 });
        if (!active) return;
        const featured = allPublished.filter((p) => p.is_featured);
        setFeaturedProducts((featured.length > 0 ? featured : allPublished).slice(0, 6));
      } catch {
        if (active) setFeaturedProducts([]);
      } finally {
        if (active) setLoadingFeatured(false);
      }
    }

    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#080808] text-white">
      {/* 1. Hero Split Section */}
      <section className="border-b border-[#1E1E1E]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-stretch lg:min-h-[calc(100svh-72px)] lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-center px-5 py-14 sm:px-8 sm:py-20 lg:col-span-6 lg:px-12 lg:py-24">
            <img
              src={AD_HOUSE_BRAND.logoUrl}
              alt={AD_HOUSE_BRAND.logoAlt}
              loading="eager"
              decoding="async"
              className="mb-8 h-24 w-auto max-w-[280px] self-start object-contain mix-blend-lighten sm:h-28 sm:max-w-[340px]"
            />

            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
              {AD_HOUSE_BRAND.businessName} · {AD_HOUSE_BRAND.primaryMarket}
            </p>

            <h1 className="mt-4 font-editorial text-[clamp(3.25rem,5.8vw,5rem)] font-medium leading-[0.98] tracking-[-0.015em] text-white">
              {AD_HOUSE_BRAND.slogan}
            </h1>

            <p className="mt-6 max-w-lg text-base leading-[1.7] text-[#C7C7C7]">
              {AD_HOUSE_BRAND.storyParagraphs[0]}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                to="/shop"
                className="inline-flex min-h-[48px] items-center gap-3 bg-[#D6A52D] px-8 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#080808] whitespace-nowrap transition-colors duration-150 hover:bg-[#E5B742]"
              >
                Shop Now
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                to="/ndam"
                className="group inline-flex min-h-[48px] items-center gap-2 border-b border-[#444444] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-white whitespace-nowrap transition-colors duration-150 hover:border-[#D6A52D] hover:text-[#D6A52D]"
              >
                Explore NDAM
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Right Flagship Photograph */}
          <div className="relative min-h-[460px] sm:min-h-[560px] lg:col-span-6 lg:min-h-full">
            <BrandImage
              src={heroPhoto.src}
              alt={heroPhoto.alt}
              loading="eager"
              objectPosition="object-top"
              containerClassName="h-full w-full"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808]/75 via-[#080808]/10 to-transparent"
              aria-hidden="true"
            />
            <div className="ad-on-photo absolute right-6 bottom-6 left-6 flex items-end justify-between gap-4 border-t border-white/20 pt-4 text-xs text-white">
              <div>
                <p className="font-semibold tracking-[0.14em] uppercase text-[#D6A52D]">
                  {AD_HOUSE_BRAND.collectionName}
                </p>
                <p className="mt-1 text-[#E5E5E5]">{AD_HOUSE_BRAND.collectionSlogan}</p>
              </div>
              <span className="text-[11px] tracking-[0.12em] uppercase text-[#C7C7C7] whitespace-nowrap">
                Debut Collection
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Pillar Strip */}
        <div className="border-t border-[#1E1E1E] bg-[#0D0D0D]">
          <div className="mx-auto grid max-w-[1320px] grid-cols-1 divide-y divide-[#1E1E1E] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {HOUSE_PILLARS.map((pillar) => (
              <div key={pillar.label} className="px-5 py-6 sm:px-8 lg:px-10">
                <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
                  {pillar.label}
                </p>
                <p className="mt-1.5 text-sm font-medium text-white">{pillar.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Products (Live from Supabase when published) */}
      {(loadingFeatured || featuredProducts.length > 0) && (
        <section className="border-b border-[#1E1E1E] bg-[#080808] py-20 lg:py-24">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-6 border-b border-[#222222] pb-8 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                  Live Catalogue
                </p>
                <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
                  Featured Pieces
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#D6A52D] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-[#D6A52D] whitespace-nowrap transition-opacity hover:opacity-80"
              >
                View All Products
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {loadingFeatured
                ? [0, 1, 2].map((idx) => <ProductCardSkeleton key={idx} />)
                : featuredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. NDAM Debut Collection Spotlight */}
      <section className="border-b border-[#1E1E1E] bg-[#111111] py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-[#242424] pb-10 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                House Collection
              </p>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl lg:text-6xl">
                {AD_HOUSE_BRAND.collectionName} — {AD_HOUSE_BRAND.collectionSlogan}
              </h2>
            </div>
            <Link
              to="/ndam"
              className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#D6A52D] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-[#D6A52D] whitespace-nowrap self-start md:self-auto transition-opacity hover:opacity-80"
            >
              View NDAM Lookbook
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#181818] sm:aspect-[4/3] lg:aspect-[5/4]">
                <BrandImage
                  src={emblemPhoto.src}
                  alt={emblemPhoto.alt}
                  objectPosition="object-center"
                  containerClassName="h-full w-full"
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7C7C7]">
                <span>{AD_HOUSE_BRAND.collectionMotto}</span>
                <span aria-hidden="true" className="hidden text-[#444444] sm:inline">
                  ·
                </span>
                <span className="text-[#8E8E8E]">Actual AD HOUSE emblem on garment</span>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-8 lg:col-span-5">
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#181818]">
                  <BrandImage
                    src={lineupPhoto.src}
                    alt={lineupPhoto.alt}
                    objectPosition="object-top"
                    containerClassName="h-full w-full"
                  />
                </div>
                <p className="mt-3 text-xs text-[#8E8E8E]">{lineupPhoto.caption}</p>
              </div>

              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#181818]">
                  <BrandImage
                    src={closeupPhoto.src}
                    alt={closeupPhoto.alt}
                    objectPosition="object-center"
                    containerClassName="h-full w-full"
                  />
                </div>
                <p className="mt-3 text-xs text-[#8E8E8E]">{closeupPhoto.caption}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Fashion Categories Preview */}
      <section className="border-b border-[#1E1E1E] bg-[#080808] py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                Storefront Categories
              </p>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
                Collections &amp; Apparel Categories
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#444444] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-white whitespace-nowrap self-start md:self-auto transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
            >
              Browse Full Shop
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {CATEGORY_PREVIEW_MEDIA.map((item) => (
              <Link
                key={item.id}
                to={item.href}
                className="group flex flex-col border-b border-[#222222] pb-6 transition-colors hover:border-[#D6A52D]"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#121212]">
                  <BrandImage
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    objectPosition="object-top"
                    containerClassName="h-full w-full"
                    className="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-5 text-[11px] font-medium tracking-[0.14em] uppercase text-[#D6A52D]">
                  {item.subtitle}
                </p>
                <h3 className="mt-1.5 font-editorial text-2xl font-medium text-white">
                  {item.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#C7C7C7]">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors group-hover:text-[#D6A52D]">
                  Explore
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. About AD HOUSE & Creative Production */}
      <section className="border-b border-[#1E1E1E] bg-[#111111] py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                About AD HOUSE
              </p>
              <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
                Fashion &amp; Creative Production
              </h2>
              <div className="mt-7 space-y-5 text-base leading-[1.7] text-[#C7C7C7]">
                {AD_HOUSE_BRAND.storyParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-9 flex flex-wrap gap-5">
                <Link
                  to="/about"
                  className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#D6A52D] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-[#D6A52D] transition-opacity hover:opacity-80"
                >
                  Read Our Story
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/creative-production"
                  className="inline-flex min-h-[44px] items-center gap-2 border-b border-[#444444] pb-1 text-xs font-semibold tracking-[0.12em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
                >
                  Custom Services
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 divide-y divide-[#242424] border-t border-b border-[#242424] sm:grid-cols-2 sm:divide-y-0">
                {CREATIVE_CAPABILITIES.map((cap, index) => (
                  <div
                    key={cap.index}
                    className={`py-7 sm:px-6 ${index >= 2 ? 'sm:border-t sm:border-[#242424]' : ''} ${
                      index % 2 === 1 ? 'sm:border-l sm:border-[#242424]' : ''
                    }`}
                  >
                    <p className="font-mono text-xs tabular-nums text-[#D6A52D]">{cap.index}.</p>
                    <h3 className="mt-2 font-editorial text-2xl font-medium text-white">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C7C7C7]">{cap.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Direct WhatsApp & Social Contact Band */}
      <section className="bg-[#080808] py-20 lg:py-24">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-10 px-5 sm:px-8 lg:flex-row lg:items-center lg:px-12">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
              Direct Ordering &amp; Enquiries
            </p>
            <h2 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
              Order via WhatsApp or Follow Our Latest Drops
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#C7C7C7]">
              Reach AD HOUSE directly in The Gambia for apparel availability, sizing confirmation,
              or custom clothing and DTF printing quotations.
            </p>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 bg-[#D6A52D] px-8 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] whitespace-nowrap transition-colors hover:bg-[#E5B742]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message {AD_HOUSE_BRAND.whatsappDisplay}
            </a>

            <div className="flex items-center gap-5 text-xs font-semibold tracking-[0.1em] uppercase text-[#C7C7C7]">
              <a
                href={AD_HOUSE_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 transition-colors hover:text-[#D6A52D]"
              >
                Instagram
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={AD_HOUSE_BRAND.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 transition-colors hover:text-[#D6A52D]"
              >
                TikTok
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
