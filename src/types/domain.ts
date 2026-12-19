import type {
  InventoryMode,
  PricingType,
} from '../lib/supabase/database.types';

export type {
  PricingType,
  InventoryMode,
  OrderChannel,
  FulfillmentMethod,
  OrderStatus,
} from '../lib/supabase/database.types';

export interface BrandCapability {
  index: string;
  title: string;
  description: string;
}

export interface EditorialPhotoAsset {
  id: string;
  src: string;
  alt: string;
  caption: string;
  aspectClass?: string;
  objectPosition?: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
}

export interface StoreCollection {
  id: string;
  name: string;
  slug: string;
  slogan: string | null;
  description: string | null;
  is_featured: boolean;
}

export interface ProductImageItem {
  id: string;
  url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
}

export interface ProductVariantItem {
  id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  price_override: number | null;
  is_available: boolean;
}

export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  pricing_type: PricingType;
  base_price: number | null;
  currency: string;
  inventory_mode: InventoryMode;
  manual_available: boolean;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  category: StoreCategory | null;
  collection: StoreCollection | null;
  images: ProductImageItem[];
  variants: ProductVariantItem[];
  isAvailable: boolean;
}

export interface CatalogFilters {
  search?: string;
  categorySlug?: string;
  collectionSlug?: string;
  featuredOnly?: boolean;
  availableOnly?: boolean;
  limit?: number;
}

export interface OrderConfirmationItemSnapshot {
  productName: string;
  size: string | null;
  color: string | null;
  quantity: number;
  priceLabel: string;
}

export interface OrderConfirmationSummary {
  orderReference: string;
  status: string;
  channel: 'website';
  fulfillmentMethod: 'delivery' | 'collection';
  currency: string;
  subtotalAmount: number | null;
  requiresQuotation: boolean;
  itemCount: number;
  createdAt: string;
  duplicate: boolean;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string | null;
  items: OrderConfirmationItemSnapshot[];
}

