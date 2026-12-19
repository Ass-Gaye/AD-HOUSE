import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AD_HOUSE_BRAND, NDAM_EDITORIAL_PHOTOS } from '../config/brand';
import { BrandImage } from '../components/ui/BrandImage';

export function AboutPage() {
  const emblemPhoto = NDAM_EDITORIAL_PHOTOS[1];

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <img
              src={AD_HOUSE_BRAND.logoUrl}
              alt={AD_HOUSE_BRAND.logoAlt}
              loading="eager"
              decoding="async"
              className="mb-8 h-32 w-auto max-w-full object-contain mix-blend-lighten sm:h-40"
            />
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
              About Us
            </p>
            <h1 className="mt-3 font-editorial text-5xl font-medium text-white sm:text-6xl">
              {AD_HOUSE_BRAND.businessName}
            </h1>
            <p className="mt-3 font-editorial text-2xl italic text-[#D6A52D]">
              {AD_HOUSE_BRAND.slogan}
            </p>

            <div className="mt-8 space-y-5 text-base leading-[1.75] text-[#C7C7C7]">
              {AD_HOUSE_BRAND.storyParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap gap-5 border-t border-[#222222] pt-8">
              <Link
                to="/ndam"
                className="inline-flex min-h-[48px] items-center gap-2.5 bg-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
              >
                Explore NDAM
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/creative-production"
                className="inline-flex min-h-[48px] items-center gap-2 border border-[#333333] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
              >
                Creative Production
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#121212]">
              <BrandImage
                src={emblemPhoto.src}
                alt={emblemPhoto.alt}
                loading="eager"
                objectPosition="object-center"
                containerClassName="h-full w-full"
              />
            </div>
            <p className="mt-3 text-xs text-[#8E8E8E]">
              {AD_HOUSE_BRAND.shortName} · {AD_HOUSE_BRAND.primaryMarket}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
