import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, RotateCcw } from 'lucide-react';
import {
  CATEGORY_PREVIEW_MEDIA,
  ADDITIONAL_ARCHIVE_SAMPLE_IMAGES,
} from '../config/brand';
import {
  fetchActiveCategories,
  fetchActiveCollections,
  fetchPublishedProducts,
} from '../services/catalog';
import { isSupabaseConfigured } from '../lib/supabase/client';
import type { StoreCategory, StoreCollection, StoreProduct } from '../types/domain';
import { ProductCard, ProductCardSkeleton } from '../components/store/ProductCard';
import { StoreNotice } from '../components/ui/StoreNotice';
import { BrandImage } from '../components/ui/BrandImage';

export function ShopPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [collections, setCollections] = useState<StoreCollection[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCollection, setSelectedCollection] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchPublishedProducts(),
      fetchActiveCategories(),
      fetchActiveCollections(),
    ])
      .then(([prodData, catData, colData]) => {
        if (!active) return;
        setProducts(prodData);
        setCategories(catData);
        setCollections(colData);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load store catalogue.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory !== 'all' && product.category?.slug !== selectedCategory) {
        return false;
      }
      if (selectedCollection !== 'all' && product.collection?.slug !== selectedCollection) {
        return false;
      }
      if (availableOnly && !product.isAvailable) {
        return false;
      }
      if (q.length > 0) {
        const haystack = [
          product.name,
          product.description ?? '',
          product.category?.name ?? '',
          product.collection?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory, selectedCollection, availableOnly]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'all' ||
    selectedCollection !== 'all' ||
    availableOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCollection('all');
    setAvailableOnly(false);
  };

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="border-b border-[#1E1E1E] pb-10">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Catalogue
          </p>
          <h1 className="mt-3 font-editorial text-5xl font-medium text-white sm:text-6xl">
            Shop AD HOUSE
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#C7C7C7]">
            Explore available fashion pieces and collections directly from African Designs House.
            Select any item to view sizing, colours, pricing details, and WhatsApp or bag ordering.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-8 flex flex-col gap-5 border-b border-[#1E1E1E] pb-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E8E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or collections..."
              aria-label="Search products"
              className="min-h-[46px] w-full border border-[#2C2C2C] bg-[#111111] py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#777777] focus:border-[#D6A52D] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {collections.length > 0 && (
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                aria-label="Filter by collection"
                className="min-h-[44px] border border-[#2C2C2C] bg-[#111111] px-3.5 text-xs font-medium tracking-[0.06em] uppercase text-white focus:border-[#D6A52D] focus:outline-none"
              >
                <option value="all">All Collections</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.slug}>
                    {col.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setAvailableOnly((prev) => !prev)}
              className={`min-h-[44px] border px-4 text-xs font-semibold tracking-[0.08em] uppercase whitespace-nowrap transition-colors ${
                availableOnly
                  ? 'border-[#D6A52D] bg-[#D6A52D] text-[#080808]'
                  : 'border-[#2C2C2C] bg-[#111111] text-[#C7C7C7] hover:border-[#D6A52D] hover:text-white'
              }`}
            >
              Available Only
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter by category"
            className="mt-6 flex items-center gap-2 overflow-x-auto pb-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[40px] border-b-2 px-4 py-2 text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#D6A52D] text-[#D6A52D]'
                  : 'border-transparent text-[#8E8E8E] hover:text-white'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`min-h-[40px] border-b-2 px-4 py-2 text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat.slug
                    ? 'border-[#D6A52D] text-[#D6A52D]'
                    : 'border-transparent text-[#8E8E8E] hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Results / Loading / Error / Empty States */}
        <div className="mt-10">
          {loading && (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="border border-[#3A2323] bg-[#161010] p-8">
              <h2 className="font-editorial text-2xl text-white">Unable to Load Catalogue</h2>
              <p className="mt-2 text-sm text-[#C7C7C7]">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 bg-[#D6A52D] px-6 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] hover:bg-[#E5B742]"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && !isSupabaseConfigured && (
            <StoreNotice
              title="Product Database Not Connected Yet"
              description="Configure Supabase credentials in .env.local to load published products. No fabricated items or prices are shown."
            />
          )}

          {!loading && !error && isSupabaseConfigured && products.length === 0 && (
            <StoreNotice
              title="Catalogue Listings Coming Soon"
              description="Our online catalogue is connected and ready. Published AD HOUSE pieces will appear here as soon as titles, pricing, and availability are confirmed. In the meantime, browse the NDAM lookbook or contact AD HOUSE directly on WhatsApp to enquire or order."
            />
          )}

          {!loading && !error && products.length > 0 && filteredProducts.length === 0 && (
            <div className="border border-[#262626] bg-[#111111] p-8 text-center">
              <p className="font-editorial text-2xl text-white">No matching products found</p>
              <p className="mt-2 text-sm text-[#C7C7C7]">
                Try clearing your search or switching category and collection filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 bg-[#D6A52D] px-6 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] hover:bg-[#E5B742]"
              >
                Show All Products
              </button>
            </div>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <>
              <p className="mb-6 text-xs tracking-[0.08em] uppercase text-[#8E8E8E] tabular-nums">
                Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
              </p>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Authentic Brand Archive Preview (only when database catalogue is still empty) */}
        {!loading && !error && products.length === 0 && (
          <div className="mt-16">
            <div className="flex flex-col justify-between gap-4 border-b border-[#222222] pb-6 sm:flex-row sm:items-end">
              <h2 className="font-editorial text-3xl font-medium text-white">
                Uploaded Brand Photography Archive
              </h2>
              <Link
                to="/ndam"
                className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] hover:opacity-80"
              >
                Open NDAM Lookbook
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORY_PREVIEW_MEDIA.map((item) => (
                <div key={item.id} className="flex flex-col">
                  <div className="aspect-[4/5] overflow-hidden bg-[#121212]">
                    <BrandImage
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      objectPosition="object-top"
                      containerClassName="h-full w-full"
                    />
                  </div>
                  <p className="mt-3 text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-1 text-xs text-[#8E8E8E]">Awaiting owner listing details</p>
                </div>
              ))}
              <div className="flex flex-col">
                <div className="aspect-[4/5] overflow-hidden bg-[#121212]">
                  <BrandImage
                    src={ADDITIONAL_ARCHIVE_SAMPLE_IMAGES.tailoredTrousers}
                    alt="Grey tailored side-tab trousers from uploaded menswear photography"
                    objectPosition="object-center"
                    containerClassName="h-full w-full"
                  />
                </div>
                <p className="mt-3 text-sm font-medium text-white">Tailored Bottoms</p>
                <p className="mt-1 text-xs text-[#8E8E8E]">Awaiting owner listing details</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
