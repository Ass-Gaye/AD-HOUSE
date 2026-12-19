import type { BrandCapability, EditorialPhotoAsset } from '../types/domain';

export const AD_HOUSE_BRAND = {
  businessName: 'African Designs House',
  shortName: 'AD HOUSE',
  logoUrl: '/assets/aistudio/African-design_2f5dc345.jpeg',
  logoAlt: 'Official AD Fashion House — African Designs Fashion House logo reading Wear the Vibe',
  slogan: 'Wear the Vibe.',
  collectionName: 'NDAM',
  collectionSlogan: 'Wear Your Victory.',
  collectionMotto: 'Our Roots / Our Struggle / Our Victory',
  whatsappDisplay: '+220 835000182',
  whatsappDigits: '220835000182',
  secondaryWhatsappDisplay: '+220 877300454',
  secondaryWhatsappDigits: '220877300454',
  instagramHandle: '@african_designs_house',
  instagramUrl: 'https://www.instagram.com/african_designs_house/',
  tiktokHandle: '@african_designs_house',
  tiktokUrl: 'https://www.tiktok.com/@african_designs_house',
  primaryMarket: 'The Gambia',
  storyParagraphs: [
    'AD HOUSE is a Gambian-owned fashion and creative production company specialising in garment manufacturing, premium apparel, custom clothing, and professional printing solutions.',
    'We combine contemporary fashion, African cultural inspiration, and creative innovation to produce quality clothing and customised apparel for individuals, businesses, organisations, and institutions.',
    'From concept development and graphic design to garment production and DTF printing, AD HOUSE delivers creative solutions to all.',
  ],
} as const;

export const CREATIVE_CAPABILITIES: BrandCapability[] = [
  {
    index: '01',
    title: 'Garment Manufacturing',
    description:
      'Cut-and-sew production for apparel collections, uniforms, and branded garments built for consistency and wearability.',
  },
  {
    index: '02',
    title: 'Premium Apparel',
    description:
      'Ready-to-wear contemporary fashion blending everyday comfort with African cultural inspiration.',
  },
  {
    index: '03',
    title: 'Custom Clothing',
    description:
      'Tailored apparel orders for individuals, businesses, organisations, and institutions across The Gambia.',
  },
  {
    index: '04',
    title: 'Concept & Graphic Design',
    description:
      'Visual concept development and artwork preparation before garments move into production and printing.',
  },
  {
    index: '05',
    title: 'DTF Printing',
    description:
      'Direct-to-Film garment printing delivering sharp detail and durable colour across cotton and blended fabrics.',
  },
  {
    index: '06',
    title: 'Professional Printing Solutions',
    description:
      'End-to-end custom print execution for campaigns, events, teams, and corporate branding needs.',
  },
];

/**
 * Verified brand photography uploaded directly by the business owner.
 * No AI-generated clothing images and no fabricated product names, prices, or SKUs.
 */
export const NDAM_EDITORIAL_PHOTOS: EditorialPhotoAsset[] = [
  {
    id: 'ndam-hero',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.47_cdef63dc.jpeg',
    alt: 'Four models wearing black, red, white, and cream pieces from the NDAM debut collection at an outdoor Gambian craft market',
    caption: 'NDAM debut collection editorial — four colourways',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-emblem-back',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.43__1__dc551ba8.jpeg',
    alt: 'Back view of white NDAM t-shirt displaying the official AD HOUSE crest emblem above Our Roots / Our Struggle / Our Victory alongside model in cream NDAM t-shirt',
    caption: 'Official AD HOUSE emblem on white and cream NDAM garments',
    objectPosition: 'object-center',
  },
  {
    id: 'ndam-wall-lineup',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.48__3__904bae55.jpeg',
    alt: 'Models presenting red, white, cream, and black NDAM collection pieces outdoors',
    caption: 'Outdoor editorial lineup — red, white, cream, and black',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-closeup-sunset',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.41__1__bcb1470a.jpeg',
    alt: 'Close-up editorial view of the white and black NDAM collection graphic tees framed against a sunset painting',
    caption: 'Graphic print detail — white and black editions',
    objectPosition: 'object-center',
  },
  {
    id: 'ndam-red-white-duo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.47__1__9050791d.jpeg',
    alt: 'Two female models wearing the white and red NDAM collection t-shirts outdoors',
    caption: 'White and red editions',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-market-duo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.44_0d0935f9.jpeg',
    alt: 'Red and black NDAM collection tees photographed beside woven baskets and craft bags',
    caption: 'Red and black editions at the market',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-white-solo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.42_71134a94.jpeg',
    alt: 'Model seated outdoors wearing the white NDAM collection t-shirt',
    caption: 'White edition',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-cream-solo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.48__1__3d8621f7.jpeg',
    alt: 'Model leaning against a tree wearing the cream NDAM collection t-shirt',
    caption: 'Cream edition',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-black-solo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.41_2c29ff89.jpeg',
    alt: 'Model wearing the black NDAM collection t-shirt outdoors',
    caption: 'Black edition',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-red-solo',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.48_e5862b12.jpeg',
    alt: 'Model standing beside a tree wearing the red NDAM collection t-shirt',
    caption: 'Red edition',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-cream-black-wall',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.48__2__8db4f3b9.jpeg',
    alt: 'Two male models wearing cream and black NDAM collection t-shirts beside a textured wall',
    caption: 'Cream and black editions',
    objectPosition: 'object-top',
  },
  {
    id: 'ndam-market-seated',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.43_3657c3c5.jpeg',
    alt: 'Four models wearing black, red, white, and cream NDAM tees seated and standing by a painting stall',
    caption: 'Full cast editorial frame',
    objectPosition: 'object-top',
  },
];

export const CATEGORY_PREVIEW_MEDIA = [
  {
    id: 'ndam',
    title: 'NDAM Collection',
    subtitle: 'Wear Your Victory',
    description: 'AD HOUSE’s own debut fashion collection photographed in The Gambia.',
    href: '/ndam',
    imageSrc: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.06.43__1__dc551ba8.jpeg',
    imageAlt: 'NDAM debut collection editorial photography showing the AD HOUSE emblem on the back of a white tee and cream tee front',
  },
  {
    id: 'outerwear-sets',
    title: 'Tracksuits & Outerwear',
    subtitle: 'Catalogue Preview',
    description: 'Uploaded apparel photography awaiting owner product titles, sizes, and pricing.',
    href: '/shop',
    imageSrc: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.08.10__2__5a170dad.jpeg',
    imageAlt: 'Black hooded tracksuit set from uploaded store photography',
  },
  {
    id: 'jackets-tailored',
    title: 'Jackets & Trousers',
    subtitle: 'Catalogue Preview',
    description: 'Uploaded menswear photography awaiting owner product titles, sizes, and pricing.',
    href: '/shop',
    imageSrc: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.08.09__3__c78a9dc9.jpeg',
    imageAlt: 'Olive zip-front jacket from uploaded store photography',
  },
] as const;

export const ADDITIONAL_ARCHIVE_SAMPLE_IMAGES = {
  tailoredTrousers: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_10.08.10__1__71f758e7.jpeg',
} as const;
