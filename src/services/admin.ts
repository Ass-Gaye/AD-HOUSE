import { supabase } from '../lib/supabase/client';
import type {
  Database,
  FulfillmentMethod,
  InventoryMode,
  OrderChannel,
  OrderStatus,
  PricingType,
} from '../lib/supabase/database.types';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_FILE_BYTES, isSafeImageUrlOrPath } from '../lib/validation/admin';
import { resolveProductImageUrl } from './catalog';

export type AdminCategory = Database['public']['Tables']['categories']['Row'];
export type AdminCollection = Database['public']['Tables']['collections']['Row'];
export type AdminProductRow = Database['public']['Tables']['products']['Row'];
export type AdminImageRow = Database['public']['Tables']['product_images']['Row'];
export type AdminVariantRow = Database['public']['Tables']['product_variants']['Row'];
export type AdminInventoryRow = Database['public']['Tables']['inventory']['Row'];
export type AdminOrderRow = Database['public']['Tables']['orders']['Row'];
export type AdminOrderItemRow = Database['public']['Tables']['order_items']['Row'];
export type AdminStoreSettingsRow = Database['public']['Tables']['store_settings']['Row'];

export interface AdminProduct extends AdminProductRow {
  category: AdminCategory | null;
  collection: AdminCollection | null;
  images: (AdminImageRow & { url: string })[];
  variants: AdminVariantRow[];
}

export interface AdminOrder extends AdminOrderRow {
  items: AdminOrderItemRow[];
}

export interface AdminSnapshot {
  categories: AdminCategory[];
  collections: AdminCollection[];
  products: AdminProduct[];
  inventory: AdminInventoryRow[];
  orders: AdminOrder[];
  settings: AdminStoreSettingsRow | null;
}

const PRODUCT_MEDIA_BUCKET = 'product-media';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

function generateWhatsAppOrderReference(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `ADH-WA-${y}${m}${d}-${suffix}`;
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  const client = requireClient();

  const [catRes, colRes, prodRes, imgRes, varRes, invRes, ordRes, ordItemsRes, settingsRes] =
    await Promise.all([
      client.from('categories').select('*').order('display_order', { ascending: true }).order('name', { ascending: true }),
      client.from('collections').select('*').order('is_featured', { ascending: false }).order('name', { ascending: true }),
      client.from('products').select('*').order('created_at', { ascending: false }),
      client.from('product_images').select('*').order('is_primary', { ascending: false }).order('sort_order', { ascending: true }),
      client.from('product_variants').select('*').order('created_at', { ascending: true }),
      client.from('inventory').select('*').order('updated_at', { ascending: false }),
      client.from('orders').select('*').order('created_at', { ascending: false }),
      client.from('order_items').select('*').order('created_at', { ascending: true }),
      client.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

  if (catRes.error) throw new Error(`Categories: ${catRes.error.message}`);
  if (colRes.error) throw new Error(`Collections: ${colRes.error.message}`);
  if (prodRes.error) throw new Error(`Products: ${prodRes.error.message}`);
  if (imgRes.error) throw new Error(`Product images: ${imgRes.error.message}`);
  if (varRes.error) throw new Error(`Product variants: ${varRes.error.message}`);
  if (invRes.error) throw new Error(`Inventory: ${invRes.error.message}`);
  if (ordRes.error) throw new Error(`Orders: ${ordRes.error.message}`);
  if (ordItemsRes.error) throw new Error(`Order items: ${ordItemsRes.error.message}`);
  if (settingsRes.error) throw new Error(`Store settings: ${settingsRes.error.message}`);

  const categories = catRes.data ?? [];
  const collections = colRes.data ?? [];
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const colMap = new Map(collections.map((c) => [c.id, c]));

  const imgMap = new Map<string, (AdminImageRow & { url: string })[]>();
  (imgRes.data ?? []).forEach((img) => {
    const list = imgMap.get(img.product_id) ?? [];
    list.push({ ...img, url: resolveProductImageUrl(img.storage_path) });
    imgMap.set(img.product_id, list);
  });

  const varMap = new Map<string, AdminVariantRow[]>();
  (varRes.data ?? []).forEach((variant) => {
    const list = varMap.get(variant.product_id) ?? [];
    list.push(variant);
    varMap.set(variant.product_id, list);
  });

  const products: AdminProduct[] = (prodRes.data ?? []).map((p) => ({
    ...p,
    base_price: p.base_price !== null ? Number(p.base_price) : null,
    category: p.category_id ? catMap.get(p.category_id) ?? null : null,
    collection: p.collection_id ? colMap.get(p.collection_id) ?? null : null,
    images: imgMap.get(p.id) ?? [],
    variants: (varMap.get(p.id) ?? []).map((v) => ({
      ...v,
      price_override: v.price_override !== null ? Number(v.price_override) : null,
    })),
  }));

  const itemsByOrder = new Map<string, AdminOrderItemRow[]>();
  (ordItemsRes.data ?? []).forEach((item) => {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push({
      ...item,
      unit_price: item.unit_price !== null ? Number(item.unit_price) : null,
      line_total: item.line_total !== null ? Number(item.line_total) : null,
    });
    itemsByOrder.set(item.order_id, list);
  });

  const orders: AdminOrder[] = (ordRes.data ?? []).map((order) => ({
    ...order,
    subtotal_amount: order.subtotal_amount !== null ? Number(order.subtotal_amount) : null,
    items: itemsByOrder.get(order.id) ?? [],
  }));

  return {
    categories,
    collections,
    products,
    inventory: invRes.data ?? [],
    orders,
    settings: settingsRes.data ?? null,
  };
}

// ----------------------------------------------------------------------------
// Categories
// ----------------------------------------------------------------------------
export async function saveCategory(input: {
  id?: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
}): Promise<AdminCategory> {
  const client = requireClient();
  const payload = {
    name: input.name,
    slug: input.slug,
    description: input.description,
    display_order: input.display_order,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await client
      .from('categories')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await client.from('categories').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// Collections
// ----------------------------------------------------------------------------
export async function saveCollection(input: {
  id?: string;
  name: string;
  slug: string;
  slogan: string | null;
  description: string | null;
  is_featured: boolean;
  is_active: boolean;
}): Promise<AdminCollection> {
  const client = requireClient();
  const payload = {
    name: input.name,
    slug: input.slug,
    slogan: input.slogan,
    description: input.description,
    is_featured: input.is_featured,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await client
      .from('collections')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await client.from('collections').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteCollection(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('collections').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// Products
// ----------------------------------------------------------------------------
export async function saveProduct(input: {
  id?: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  collection_id: string | null;
  pricing_type: PricingType;
  base_price: number | null;
  currency: string;
  inventory_mode: InventoryMode;
  manual_available: boolean;
  is_featured: boolean;
  is_published: boolean;
}): Promise<AdminProductRow> {
  const client = requireClient();
  const payload = {
    name: input.name,
    slug: input.slug,
    description: input.description,
    category_id: input.category_id,
    collection_id: input.collection_id,
    pricing_type: input.pricing_type,
    base_price: input.pricing_type === 'fixed' ? input.base_price : null,
    currency: input.currency.toUpperCase(),
    inventory_mode: input.inventory_mode,
    manual_available: input.manual_available,
    is_featured: input.is_featured,
    is_published: input.is_published,
  };

  if (input.id) {
    const { data, error } = await client
      .from('products')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await client.from('products').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateProductFlags(
  id: string,
  patch: Partial<Pick<AdminProductRow, 'is_published' | 'is_featured' | 'manual_available'>>,
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('products').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteProduct(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// Product Variants
// ----------------------------------------------------------------------------
export async function addProductVariant(input: {
  product_id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  price_override: number | null;
  is_available: boolean;
}): Promise<AdminVariantRow> {
  const client = requireClient();
  const { data, error } = await client
    .from('product_variants')
    .insert({
      product_id: input.product_id,
      sku: input.sku,
      size: input.size,
      color: input.color,
      price_override: input.price_override,
      is_available: input.is_available,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function toggleVariantAvailability(id: string, isAvailable: boolean): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('product_variants')
    .update({ is_available: isAvailable })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteProductVariant(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('product_variants').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ----------------------------------------------------------------------------
// Product Images (Supabase Storage + existing uploaded paths)
// ----------------------------------------------------------------------------
export async function uploadProductImageFile(productId: string, file: File): Promise<string> {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new Error('Only JPEG, PNG, and WebP images are permitted.');
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const client = requireClient();
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const path = `${productId}/${fileName}`;

  const { error } = await client.storage.from(PRODUCT_MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(
      error.message.toLowerCase().includes('bucket')
        ? 'Storage bucket "product-media" is not set up yet. Run migration 0004_storage_and_admin_policies.sql in Supabase SQL Editor.'
        : error.message,
    );
  }

  return path;
}

export async function addProductImageRecord(input: {
  product_id: string;
  storage_path: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
}): Promise<AdminImageRow> {
  if (!isSafeImageUrlOrPath(input.storage_path)) {
    throw new Error('Invalid image URL or storage path.');
  }

  const client = requireClient();
  if (input.is_primary) {
    await client
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', input.product_id);
  }

  const { data, error } = await client
    .from('product_images')
    .insert({
      product_id: input.product_id,
      storage_path: input.storage_path.trim(),
      alt_text: input.alt_text.trim() || 'AD HOUSE product photograph',
      sort_order: input.sort_order,
      is_primary: input.is_primary,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function setPrimaryProductImage(productId: string, imageId: string): Promise<void> {
  const client = requireClient();
  await client.from('product_images').update({ is_primary: false }).eq('product_id', productId);
  const { error } = await client
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId);
  if (error) throw new Error(error.message);
}

export async function deleteProductImage(image: AdminImageRow): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('product_images').delete().eq('id', image.id);
  if (error) throw new Error(error.message);

  // Best-effort cleanup for files stored inside our Storage bucket
  const isExternalOrLocal =
    image.storage_path.startsWith('http://') ||
    image.storage_path.startsWith('https://') ||
    image.storage_path.startsWith('/');
  if (!isExternalOrLocal) {
    await client.storage.from(PRODUCT_MEDIA_BUCKET).remove([image.storage_path]);
  }
}

// ----------------------------------------------------------------------------
// Inventory
// ----------------------------------------------------------------------------
export async function upsertInventoryRecord(input: {
  id?: string;
  product_id: string;
  variant_id: string | null;
  quantity_on_hand: number;
  quantity_reserved: number;
  low_stock_threshold: number;
}): Promise<AdminInventoryRow> {
  if (input.quantity_on_hand < 0 || input.quantity_reserved < 0 || input.low_stock_threshold < 0) {
    throw new Error('Inventory quantities cannot be negative.');
  }
  if (input.quantity_reserved > input.quantity_on_hand) {
    throw new Error('Reserved quantity cannot exceed quantity on hand.');
  }

  const client = requireClient();
  if (input.id) {
    const { data, error } = await client
      .from('inventory')
      .update({
        quantity_on_hand: input.quantity_on_hand,
        quantity_reserved: input.quantity_reserved,
        low_stock_threshold: input.low_stock_threshold,
      })
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await client
    .from('inventory')
    .insert({
      product_id: input.product_id,
      variant_id: input.variant_id,
      quantity_on_hand: input.quantity_on_hand,
      quantity_reserved: input.quantity_reserved,
      low_stock_threshold: input.low_stock_threshold,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// ----------------------------------------------------------------------------
// Orders & Manual WhatsApp Order Recording
// ----------------------------------------------------------------------------
export interface OrderStatusTransitionResult {
  orderId: string;
  orderReference: string;
  status: OrderStatus;
  stockDeducted: boolean;
  stockAdjusted: boolean;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<OrderStatusTransitionResult> {
  const client = requireClient();
  const { data, error } = await client.rpc('transition_order_status', {
    p_order_id: orderId,
    p_new_status: status,
  });

  if (error) {
    const code = (error as { code?: string }).code ?? '';
    const msg = error.message || 'Unable to update order status.';
    if (
      code === 'PGRST202' ||
      code === '42883' ||
      msg.toLowerCase().includes('could not find the function')
    ) {
      throw new Error(
        'Atomic order status updates require migration 0005_realtime_and_inventory_transactions.sql. Please run it in Supabase SQL Editor.',
      );
    }
    throw new Error(msg);
  }

  const parsed = (data ?? {}) as {
    order_id?: string;
    order_reference?: string;
    status?: OrderStatus;
    stock_deducted?: boolean;
    stock_adjusted?: boolean;
  };

  return {
    orderId: parsed.order_id ?? orderId,
    orderReference: parsed.order_reference ?? '',
    status: parsed.status ?? status,
    stockDeducted: Boolean(parsed.stock_deducted),
    stockAdjusted: Boolean(parsed.stock_adjusted),
  };
}

export async function updateOrderNotes(orderId: string, notes: string | null): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('orders').update({ customer_notes: notes }).eq('id', orderId);
  if (error) throw new Error(error.message);
}

export async function recordManualWhatsAppOrder(input: {
  customerName: string;
  customerPhone: string;
  fulfillmentMethod: FulfillmentMethod;
  deliveryAddress: string | null;
  customerNotes: string | null;
  status: OrderStatus;
  currency: string;
  items: {
    productId?: string | null;
    variantId?: string | null;
    productName: string;
    selectedSize: string | null;
    selectedColor: string | null;
    quantity: number;
    pricingType: PricingType;
    unitPrice: number | null;
  }[];
}): Promise<AdminOrder> {
  const client = requireClient();

  let hasFixed = false;
  let requiresQuotation = false;
  let subtotal = 0;

  const computedItems = input.items.map((item) => {
    if (item.pricingType === 'fixed' && item.unitPrice !== null && Number.isFinite(item.unitPrice)) {
      hasFixed = true;
      const lineTotal = Math.round(item.unitPrice * item.quantity * 100) / 100;
      subtotal += lineTotal;
      return { ...item, lineTotal };
    }
    requiresQuotation = true;
    return { ...item, unitPrice: null, lineTotal: null };
  });

  // Upsert customer record
  const { data: existingCust } = await client
    .from('customers')
    .select('id')
    .eq('phone_whatsapp', input.customerPhone)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let customerId: string;
  if (existingCust?.id) {
    customerId = existingCust.id;
    await client
      .from('customers')
      .update({
        full_name: input.customerName,
        delivery_address: input.deliveryAddress ?? undefined,
      })
      .eq('id', customerId);
  } else {
    const { data: newCust, error: custErr } = await client
      .from('customers')
      .insert({
        full_name: input.customerName,
        phone_whatsapp: input.customerPhone,
        delivery_address: input.deliveryAddress,
      })
      .select('id')
      .single();
    if (custErr) throw new Error(custErr.message);
    customerId = newCust.id;
  }

  const orderReference = generateWhatsAppOrderReference();
  const { data: createdOrder, error: orderErr } = await client
    .from('orders')
    .insert({
      order_reference: orderReference,
      customer_id: customerId,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      delivery_address: input.fulfillmentMethod === 'delivery' ? input.deliveryAddress : null,
      fulfillment_method: input.fulfillmentMethod,
      customer_notes: input.customerNotes,
      channel: 'whatsapp' as OrderChannel,
      status: input.status,
      currency: input.currency.toUpperCase(),
      subtotal_amount: hasFixed ? Math.round(subtotal * 100) / 100 : null,
      requires_quotation: requiresQuotation,
      stock_deducted: false,
    })
    .select('*')
    .single();

  if (orderErr) throw new Error(orderErr.message);

  const { data: createdItems, error: itemsErr } = await client
    .from('order_items')
    .insert(
      computedItems.map((item) => ({
        order_id: createdOrder.id,
        product_id: item.productId ?? null,
        variant_id: item.variantId ?? null,
        product_name: item.productName,
        selected_size: item.selectedSize,
        selected_color: item.selectedColor,
        quantity: item.quantity,
        pricing_type: item.pricingType,
        unit_price: item.unitPrice,
        line_total: item.lineTotal,
      })),
    )
    .select('*');

  if (itemsErr) throw new Error(itemsErr.message);

  return {
    ...createdOrder,
    items: createdItems ?? [],
  };
}

// ----------------------------------------------------------------------------
// Store Settings
// ----------------------------------------------------------------------------
export async function saveStoreSettings(input: {
  business_name: string;
  short_name: string;
  main_slogan: string;
  whatsapp_number: string;
  instagram_handle: string;
  tiktok_handle: string;
  primary_market: string;
  brand_story: string;
}): Promise<AdminStoreSettingsRow> {
  const client = requireClient();
  const { data, error } = await client
    .from('store_settings')
    .upsert({ id: 1, ...input }, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  confirmed: 'Confirmed',
  processing: 'Processing',
  ready_for_collection: 'Ready for Collection',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
