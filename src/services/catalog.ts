import { supabase } from '../lib/supabase/client';
import type {
  CatalogFilters,
  ProductImageItem,
  ProductVariantItem,
  StoreCategory,
  StoreCollection,
  StoreProduct,
} from '../types/domain';
import type { Database } from '../lib/supabase/database.types';

type RawProduct = Database['public']['Tables']['products']['Row'];
type RawImage = Database['public']['Tables']['product_images']['Row'];
type RawVariant = Database['public']['Tables']['product_variants']['Row'];
type RawCategory = Database['public']['Tables']['categories']['Row'];
type RawCollection = Database['public']['Tables']['collections']['Row'];

const PRODUCT_MEDIA_BUCKET = 'product-media';

export function resolveProductImageUrl(storagePath: string): string {
  const trimmed = storagePath.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  if (!supabase) {
    return trimmed;
  }
  const { data } = supabase.storage.from(PRODUCT_MEDIA_BUCKET).getPublicUrl(trimmed);
  return data.publicUrl;
}

function mapProductImages(images: RawImage[] | null | undefined): ProductImageItem[] {
  if (!images || images.length === 0) return [];
  return [...images]
    .sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    })
    .map((img) => ({
      id: img.id,
      url: resolveProductImageUrl(img.storage_path),
      alt_text: img.alt_text,
      sort_order: img.sort_order,
      is_primary: img.is_primary,
    }));
}

function mapProductVariants(variants: RawVariant[] | null | undefined): ProductVariantItem[] {
  if (!variants || variants.length === 0) return [];
  return variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size,
    color: v.color,
    price_override: v.price_override !== null ? Number(v.price_override) : null,
    is_available: v.is_available,
  }));
}

function computeAvailability(product: RawProduct, variants: ProductVariantItem[]): boolean {
  if (product.inventory_mode === 'manual') {
    if (!product.manual_available) return false;
    if (variants.length > 0) {
      return variants.some((v) => v.is_available);
    }
    return true;
  }

  // Quantity mode: anonymous clients cannot read private inventory counts directly.
  // Detailed atomic stock checks occur server-side during order submission and confirmation.
  if (variants.length > 0) {
    return variants.some((v) => v.is_available);
  }
  return product.manual_available;
}

function mapProductRecord(
  row: RawProduct,
  categoriesMap: Map<string, StoreCategory>,
  collectionsMap: Map<string, StoreCollection>,
  imagesMap: Map<string, RawImage[]>,
  variantsMap: Map<string, RawVariant[]>,
): StoreProduct {
  const variants = mapProductVariants(variantsMap.get(row.id));
  const images = mapProductImages(imagesMap.get(row.id));

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    pricing_type: row.pricing_type,
    base_price: row.base_price !== null ? Number(row.base_price) : null,
    currency: row.currency,
    inventory_mode: row.inventory_mode,
    manual_available: row.manual_available,
    is_featured: row.is_featured,
    is_published: row.is_published,
    created_at: row.created_at,
    category: row.category_id ? categoriesMap.get(row.category_id) ?? null : null,
    collection: row.collection_id ? collectionsMap.get(row.collection_id) ?? null : null,
    images,
    variants,
    isAvailable: computeAvailability(row, variants),
  };
}

export async function fetchActiveCategories(): Promise<StoreCategory[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Could not load categories: ${error.message}`);
  }

  return (data ?? []) as StoreCategory[];
}

export async function fetchActiveCollections(): Promise<StoreCollection[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('collections')
    .select('id, name, slug, slogan, description, is_featured')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Could not load collections: ${error.message}`);
  }

  return (data ?? []) as StoreCollection[];
}

export async function fetchPublishedProducts(
  filters: CatalogFilters = {},
): Promise<StoreProduct[]> {
  if (!supabase) return [];

  const [categoriesRes, collectionsRes, productsRes] = await Promise.all([
    supabase
      .from('categories')
      .select('id, name, slug, description, display_order, is_active, created_at, updated_at')
      .eq('is_active', true),
    supabase
      .from('collections')
      .select('id, name, slug, slogan, description, is_featured, is_active, created_at, updated_at')
      .eq('is_active', true),
    supabase
      .from('products')
      .select(
        'id, category_id, collection_id, name, slug, description, pricing_type, base_price, currency, inventory_mode, manual_available, is_featured, is_published, created_at, updated_at',
      )
      .eq('is_published', true)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (productsRes.error) {
    throw new Error(`Could not load products: ${productsRes.error.message}`);
  }
  if (categoriesRes.error) {
    throw new Error(`Could not load categories: ${categoriesRes.error.message}`);
  }
  if (collectionsRes.error) {
    throw new Error(`Could not load collections: ${collectionsRes.error.message}`);
  }

  const productRows = (productsRes.data ?? []) as RawProduct[];
  if (productRows.length === 0) return [];

  const productIds = productRows.map((p) => p.id);

  const [imagesRes, variantsRes] = await Promise.all([
    supabase
      .from('product_images')
      .select('id, product_id, storage_path, alt_text, sort_order, is_primary, created_at')
      .in('product_id', productIds),
    supabase
      .from('product_variants')
      .select('id, product_id, sku, size, color, price_override, is_available, created_at, updated_at')
      .in('product_id', productIds),
  ]);

  if (imagesRes.error) {
    throw new Error(`Could not load product images: ${imagesRes.error.message}`);
  }
  if (variantsRes.error) {
    throw new Error(`Could not load product variants: ${variantsRes.error.message}`);
  }

  const categoriesMap = new Map<string, StoreCategory>();
  ((categoriesRes.data ?? []) as RawCategory[]).forEach((c) => {
    categoriesMap.set(c.id, {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      display_order: c.display_order,
    });
  });

  const collectionsMap = new Map<string, StoreCollection>();
  ((collectionsRes.data ?? []) as RawCollection[]).forEach((col) => {
    collectionsMap.set(col.id, {
      id: col.id,
      name: col.name,
      slug: col.slug,
      slogan: col.slogan,
      description: col.description,
      is_featured: col.is_featured,
    });
  });

  const imagesMap = new Map<string, RawImage[]>();
  ((imagesRes.data ?? []) as RawImage[]).forEach((img) => {
    const existing = imagesMap.get(img.product_id) ?? [];
    existing.push(img);
    imagesMap.set(img.product_id, existing);
  });

  const variantsMap = new Map<string, RawVariant[]>();
  ((variantsRes.data ?? []) as RawVariant[]).forEach((variant) => {
    const existing = variantsMap.get(variant.product_id) ?? [];
    existing.push(variant);
    variantsMap.set(variant.product_id, existing);
  });

  let mapped = productRows.map((row) =>
    mapProductRecord(row, categoriesMap, collectionsMap, imagesMap, variantsMap),
  );

  if (filters.featuredOnly) {
    mapped = mapped.filter((p) => p.is_featured);
  }
  if (filters.categorySlug && filters.categorySlug !== 'all') {
    mapped = mapped.filter((p) => p.category?.slug === filters.categorySlug);
  }
  if (filters.collectionSlug && filters.collectionSlug !== 'all') {
    mapped = mapped.filter((p) => p.collection?.slug === filters.collectionSlug);
  }
  if (filters.availableOnly) {
    mapped = mapped.filter((p) => p.isAvailable);
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q) ||
        (p.category?.name ?? '').toLowerCase().includes(q) ||
        (p.collection?.name ?? '').toLowerCase().includes(q),
    );
  }
  if (typeof filters.limit === 'number' && filters.limit > 0) {
    mapped = mapped.slice(0, filters.limit);
  }

  return mapped;
}

export async function fetchProductBySlug(slug: string): Promise<StoreProduct | null> {
  if (!supabase || !slug.trim()) return null;

  const { data: rawProductData, error: productError } = await supabase
    .from('products')
    .select(
      'id, category_id, collection_id, name, slug, description, pricing_type, base_price, currency, inventory_mode, manual_available, is_featured, is_published, created_at, updated_at',
    )
    .eq('slug', slug.trim())
    .eq('is_published', true)
    .maybeSingle();

  if (productError) {
    throw new Error(`Could not load product: ${productError.message}`);
  }
  if (!rawProductData) return null;

  const row = rawProductData as RawProduct;

  const [categoryRes, collectionRes, imagesRes, variantsRes] = await Promise.all([
    row.category_id
      ? supabase
          .from('categories')
          .select('id, name, slug, description, display_order')
          .eq('id', row.category_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    row.collection_id
      ? supabase
          .from('collections')
          .select('id, name, slug, slogan, description, is_featured')
          .eq('id', row.collection_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from('product_images')
      .select('id, product_id, storage_path, alt_text, sort_order, is_primary, created_at')
      .eq('product_id', row.id),
    supabase
      .from('product_variants')
      .select('id, product_id, sku, size, color, price_override, is_available, created_at, updated_at')
      .eq('product_id', row.id),
  ]);

  if (imagesRes.error) {
    throw new Error(`Could not load product images: ${imagesRes.error.message}`);
  }
  if (variantsRes.error) {
    throw new Error(`Could not load product variants: ${variantsRes.error.message}`);
  }

  const categoriesMap = new Map<string, StoreCategory>();
  if (categoryRes.data) {
    const c = categoryRes.data as StoreCategory;
    categoriesMap.set(c.id, c);
  }

  const collectionsMap = new Map<string, StoreCollection>();
  if (collectionRes.data) {
    const col = collectionRes.data as StoreCollection;
    collectionsMap.set(col.id, col);
  }

  const imagesMap = new Map<string, RawImage[]>();
  imagesMap.set(row.id, (imagesRes.data ?? []) as RawImage[]);

  const variantsMap = new Map<string, RawVariant[]>();
  variantsMap.set(row.id, (variantsRes.data ?? []) as RawVariant[]);

  return mapProductRecord(row, categoriesMap, collectionsMap, imagesMap, variantsMap);
}
