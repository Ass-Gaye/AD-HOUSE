import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, ShoppingBag, Minus, Plus, Check } from 'lucide-react';
import { fetchProductBySlug } from '../services/catalog';
import { isSupabaseConfigured } from '../lib/supabase/client';
import { getDisplayPrice } from '../lib/format';
import { buildProductWhatsAppUrl } from '../lib/whatsapp';
import { useCart } from '../context/CartContext';
import type { StoreProduct } from '../types/domain';
import { BrandImage } from '../components/ui/BrandImage';
import { StoreNotice } from '../components/ui/StoreNotice';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();

  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !slug) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setQuantity(1);
    setAddedFeedback(false);

    fetchProductBySlug(slug)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        if (data) {
          const sizes = Array.from(
            new Set(data.variants.map((v) => v.size).filter((v): v is string => Boolean(v))),
          );
          const colors = Array.from(
            new Set(data.variants.map((v) => v.color).filter((v): v is string => Boolean(v))),
          );
          setSelectedSize(sizes[0] ?? '');
          setSelectedColor(colors[0] ?? '');
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const sizes = useMemo(
    () =>
      product
        ? Array.from(
            new Set(product.variants.map((v) => v.size).filter((v): v is string => Boolean(v))),
          )
        : [],
    [product],
  );

  const colors = useMemo(
    () =>
      product
        ? Array.from(
            new Set(product.variants.map((v) => v.color).filter((v): v is string => Boolean(v))),
          )
        : [],
    [product],
  );

  const matchedVariant = useMemo(() => {
    if (!product || product.variants.length === 0) return null;
    return (
      product.variants.find(
        (v) =>
          (sizes.length === 0 || (v.size ?? '') === selectedSize) &&
          (colors.length === 0 || (v.color ?? '') === selectedColor),
      ) ?? null
    );
  }, [product, sizes.length, colors.length, selectedSize, selectedColor]);

  const activeUnitPrice =
    matchedVariant?.price_override !== null && matchedVariant?.price_override !== undefined
      ? matchedVariant.price_override
      : product?.base_price ?? null;

  const isSelectionAvailable = useMemo(() => {
    if (!product) return false;
    if (!product.isAvailable) return false;
    if (matchedVariant) return matchedVariant.is_available;
    return true;
  }, [product, matchedVariant]);

  const handleAddToCart = () => {
    if (!product || !isSelectionAvailable) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      imageUrl: product.images[0]?.url ?? null,
      variantId: matchedVariant?.id ?? null,
      size: selectedSize || null,
      color: selectedColor || null,
      quantity,
      pricingType: product.pricing_type,
      unitPrice: activeUnitPrice,
      currency: product.currency,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2200);
  };

  if (loading) {
    return (
      <div className="bg-[#080808] py-16 text-white lg:py-24">
        <div className="mx-auto grid max-w-[1320px] animate-pulse grid-cols-1 gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="aspect-[4/5] bg-[#151515] lg:col-span-6" />
          <div className="space-y-5 lg:col-span-6">
            <div className="h-4 w-40 bg-[#1A1A1A]" />
            <div className="h-12 w-3/4 bg-[#1F1F1F]" />
            <div className="h-7 w-32 bg-[#1A1A1A]" />
            <div className="h-24 w-full bg-[#151515]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#080808] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8 lg:px-12">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7] hover:text-[#D6A52D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Shop
          </Link>
          <div className="mt-8 border border-[#3A2323] bg-[#161010] p-8">
            <h1 className="font-editorial text-3xl text-white">Unable to Load Product</h1>
            <p className="mt-2 text-sm text-[#C7C7C7]">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-[#080808] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8 lg:px-12">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7] hover:text-[#D6A52D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Shop
          </Link>
          <h1 className="mt-6 font-editorial text-4xl font-medium text-white sm:text-5xl">
            Product Not Found
          </h1>
          <div className="mt-8">
            <StoreNotice
              title="This product is not currently published"
              description="It may have been unpublished, removed, or not yet added to the store catalogue. Explore available pieces or contact AD HOUSE on WhatsApp for assistance."
            />
          </div>
        </div>
      </div>
    );
  }

  const activeImage = product.images[activeImageIdx] ?? product.images[0];
  const displayPrice = getDisplayPrice(product.pricing_type, activeUnitPrice, product.currency);
  const metaParts = [product.category?.name, product.collection?.name].filter(Boolean);
  const whatsappUrl = buildProductWhatsAppUrl({
    productName: product.name,
    size: selectedSize || undefined,
    color: selectedColor || undefined,
    quantity,
  });

  return (
    <div className="bg-[#080808] py-12 text-white lg:py-20">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <Link
          to="/shop"
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Shop
        </Link>

        <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Photo Gallery */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#121212]">
              <BrandImage
                src={activeImage?.url ?? ''}
                alt={activeImage?.alt_text ?? product.name}
                fallbackLabel={product.name}
                loading="eager"
                objectPosition="object-center"
                containerClassName="h-full w-full"
              />
            </div>

            {product.images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`aspect-[4/5] overflow-hidden border transition-colors ${
                      idx === activeImageIdx
                        ? 'border-[#D6A52D]'
                        : 'border-[#242424] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <BrandImage
                      src={img.url}
                      alt={img.alt_text}
                      fallbackLabel={product.name}
                      containerClassName="h-full w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6">
            {metaParts.length > 0 && (
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6A52D]">
                {metaParts.join(' · ')}
              </p>
            )}

            <h1 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-4 border-b border-[#222222] pb-6">
              <p className="font-sans text-2xl font-semibold tabular-nums text-[#D6A52D]">
                {displayPrice}
              </p>
              <span className="text-xs tracking-[0.12em] uppercase text-[#C7C7C7]">
                {isSelectionAvailable ? 'Available' : 'Currently Unavailable'}
              </span>
            </div>

            {product.description && (
              <p className="mt-6 text-base leading-[1.7] text-[#C7C7C7]">{product.description}</p>
            )}

            {/* Size Selector */}
            {sizes.length > 0 && (
              <div className="mt-8">
                <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]">
                  Size
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[44px] min-w-[56px] border px-4 text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
                        selectedSize === size
                          ? 'border-[#D6A52D] bg-[#D6A52D] text-[#080808]'
                          : 'border-[#2E2E2E] bg-[#111111] text-white hover:border-[#D6A52D]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Colour Selector */}
            {colors.length > 0 && (
              <div className="mt-7">
                <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]">
                  Colour
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`min-h-[44px] border px-4 text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
                        selectedColor === color
                          ? 'border-[#D6A52D] bg-[#D6A52D] text-[#080808]'
                          : 'border-[#2E2E2E] bg-[#111111] text-white hover:border-[#D6A52D]'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="mt-7">
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]">
                Quantity
              </p>
              <div className="mt-3 inline-flex items-center border border-[#2E2E2E] bg-[#111111]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-11 w-11 items-center justify-center text-white transition-colors hover:text-[#D6A52D]"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[48px] text-center font-mono text-sm tabular-nums text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex h-11 w-11 items-center justify-center text-white transition-colors hover:text-[#D6A52D]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Dual Ordering Actions */}
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!isSelectionAvailable}
                className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2.5 bg-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Added to Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Add to Bag
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2.5 border border-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] transition-colors hover:bg-[#D6A52D] hover:text-[#080808]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Order on WhatsApp
              </a>
            </div>

            {addedFeedback && (
              <div className="mt-4">
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#D6A52D] underline underline-offset-4 hover:text-[#E5B742]"
                >
                  View Bag &amp; Proceed to Checkout
                </Link>
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-[#8E8E8E]">
              WhatsApp opens a pre-filled message with your selected size, colour, and quantity so
              our team can confirm availability directly. Opening WhatsApp does not automatically
              record an order in the website database.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
