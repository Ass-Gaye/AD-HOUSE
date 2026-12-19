import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AD_HOUSE_BRAND, NDAM_EDITORIAL_PHOTOS } from '../config/brand';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import { fetchPublishedProducts } from '../services/catalog';
import { isSupabaseConfigured } from '../lib/supabase/client';
import type { StoreProduct } from '../types/domain';
import { BrandImage } from '../components/ui/BrandImage';
import { ProductCard, ProductCardSkeleton } from '../components/store/ProductCard';

export function NdamPage() {
  const enquiryUrl = buildProductWhatsAppUrl({
    productName: `${AD_HOUSE_BRAND.collectionName} Collection`,
  });

  const [ndamProducts, setNdamProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    fetchPublishedProducts({ collectionSlug: 'ndam' })
      .then((data) => {
        if (active) setNdamProducts(data);
      })
      .catch(() => {
        if (active) setNdamProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#080808] text-white">
      {/* Collection Hero */}
      <section className="border-b border-[#1E1E1E] py-16 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
                {AD_HOUSE_BRAND.shortName} Debut Collection
              </p>
              <h1 className="mt-3 font-editorial text-5xl font-medium text-white sm:text-6xl lg:text-7xl">
                {AD_HOUSE_BRAND.collectionName}
              </h1>
              <p className="mt-3 font-editorial text-2xl italic text-[#D6A52D] sm:text-3xl">
                {AD_HOUSE_BRAND.collectionSlogan}
              </p>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#C7C7C7]">
                {AD_HOUSE_BRAND.collectionMotto}. Photographed using the official debut garments of{' '}
                {AD_HOUSE_BRAND.businessName}. Contact us directly on WhatsApp to confirm
                available colourways, sizes, and pricing.
              </p>
            </div>

            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <a
                href={enquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] whitespace-nowrap transition-colors hover:bg-[#E5B742]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Enquire About NDAM
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Live NDAM Catalogue Pieces (when published in Supabase) */}
      {(loading || ndamProducts.length > 0) && (
        <section className="border-b border-[#1E1E1E] py-16 lg:py-20">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
            <h2 className="font-editorial text-3xl font-medium text-white sm:text-4xl">
              Available NDAM Pieces
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {loading
                ? [0, 1, 2].map((i) => <ProductCardSkeleton key={i} />)
                : ndamProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </div>
        </section>
      )}

      {/* Authentic Editorial Photography Grid */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <h2 className="mb-10 font-editorial text-3xl font-medium text-white sm:text-4xl">
            Campaign Lookbook
          </h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {NDAM_EDITORIAL_PHOTOS.map((photo, index) => (
              <figure key={photo.id} className="flex flex-col">
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#121212]">
                  <BrandImage
                    src={photo.src}
                    alt={photo.alt}
                    loading={index < 3 ? 'eager' : 'lazy'}
                    objectPosition={photo.objectPosition ?? 'object-top'}
                    containerClassName="h-full w-full"
                  />
                </div>
                <figcaption className="mt-3 flex items-center justify-between gap-4 border-b border-[#1E1E1E] pb-3 text-xs text-[#C7C7C7]">
                  <span>{photo.caption}</span>
                  <span className="font-mono tabular-nums text-[#8E8E8E]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
