import { Link } from 'react-router-dom';
import { getDisplayPrice } from '../../lib/format';
import type { StoreProduct } from '../../types/domain';
import { BrandImage } from '../ui/BrandImage';

interface ProductCardProps {
  product: StoreProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images[0];
  const priceLabel = getDisplayPrice(product.pricing_type, product.base_price, product.currency);
  const metadataParts = [product.category?.name, product.collection?.name].filter(Boolean);

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex flex-col border-b border-[#222222] pb-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D6A52D]"
    >
      <div className="aspect-[4/5] w-full overflow-hidden bg-[#121212]">
        <BrandImage
          src={primaryImage?.url ?? ''}
          alt={primaryImage?.alt_text ?? product.name}
          fallbackLabel={product.name}
          objectPosition="object-top"
          containerClassName="h-full w-full"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 text-[11px] tracking-[0.12em] uppercase text-[#8E8E8E]">
          <span className="truncate">
            {metadataParts.length > 0 ? metadataParts.join(' · ') : 'AD HOUSE'}
          </span>
          <span
            className={`shrink-0 whitespace-nowrap ${
              product.isAvailable ? 'text-[#C7C7C7]' : 'text-[#8E8E8E]'
            }`}
          >
            {product.isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </div>

        <h3 className="mt-1.5 font-sans text-base font-semibold leading-snug text-white transition-colors group-hover:text-[#D6A52D]">
          {product.name}
        </h3>

        <p className="mt-auto pt-2 font-sans text-[15px] font-medium tabular-nums text-[#D6A52D]">
          {priceLabel}
        </p>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col border-b border-[#1E1E1E] pb-5">
      <div className="aspect-[4/5] w-full bg-[#151515]" />
      <div className="mt-4 h-3 w-28 bg-[#1A1A1A]" />
      <div className="mt-2.5 h-5 w-3/4 bg-[#1F1F1F]" />
      <div className="mt-3 h-4 w-24 bg-[#1A1A1A]" />
    </div>
  );
}
