import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface BrandImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  objectPosition?: string;
  loading?: 'eager' | 'lazy';
  fallbackLabel?: string;
}

export function BrandImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  objectPosition = 'object-center',
  loading = 'lazy',
  fallbackLabel = 'AD HOUSE',
}: BrandImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-[#141414] text-[#8E8E8E] ${containerClassName}`}
      >
        <ImageOff className="h-6 w-6 stroke-[1.5] text-[#D6A52D]" aria-hidden="true" />
        <span className="text-xs tracking-[0.18em] uppercase text-[#C7C7C7]">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#121212] ${containerClassName}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover ${objectPosition} ${className}`}
      />
    </div>
  );
}
