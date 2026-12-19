import { isSupabaseConfigured, supabase } from '../lib/supabase/client';
import type { CartItem } from '../context/CartContext';
import type { CheckoutFormValues } from '../lib/validation/order';
import { getDisplayPrice } from '../lib/format';
import type { OrderConfirmationSummary } from '../types/domain';
import type { Json } from '../lib/supabase/database.types';

const CONFIRMATION_STORAGE_PREFIX = 'ad_house_order_confirmation_';

export class OrderSubmissionError extends Error {
  readonly code: 'not_configured' | 'rpc_missing' | 'validation' | 'unavailable' | 'unknown';

  constructor(
    message: string,
    code: 'not_configured' | 'rpc_missing' | 'validation' | 'unavailable' | 'unknown',
  ) {
    super(message);
    this.name = 'OrderSubmissionError';
    this.code = code;
  }
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `adh-web-${crypto.randomUUID()}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `adh-web-${hex}`;
}

interface RawRpcResponse {
  order_reference?: string;
  status?: string;
  channel?: string;
  fulfillment_method?: 'delivery' | 'collection';
  currency?: string;
  subtotal_amount?: number | string | null;
  requires_quotation?: boolean;
  item_count?: number;
  created_at?: string;
  duplicate?: boolean;
}

export async function submitWebsiteOrder(params: {
  form: CheckoutFormValues;
  items: CartItem[];
  idempotencyKey: string;
}): Promise<OrderConfirmationSummary> {
  if (!isSupabaseConfigured || !supabase) {
    throw new OrderSubmissionError(
      'Online checkout is not connected to the store database right now. You can still place your order directly on WhatsApp.',
      'not_configured',
    );
  }

  if (params.items.length === 0) {
    throw new OrderSubmissionError('Your shopping bag is empty.', 'validation');
  }

  // Send only authoritative identifiers & quantities.
  // Prices, names, totals, statuses, and channel are always computed on the database server.
  const payloadItems: Json = params.items.map((item) => ({
    product_id: item.productId,
    variant_id: item.variantId,
    quantity: item.quantity,
  }));

  const { data, error } = await supabase.rpc('submit_website_order', {
    p_customer_name: params.form.fullName.trim(),
    p_customer_phone: params.form.phone.trim(),
    p_fulfillment_method: params.form.fulfillmentMethod,
    p_delivery_address:
      params.form.fulfillmentMethod === 'delivery' ? params.form.deliveryAddress.trim() : null,
    p_customer_notes: params.form.notes.trim() || null,
    p_items: payloadItems,
    p_idempotency_key: params.idempotencyKey,
  });

  if (error) {
    const code = (error as { code?: string }).code ?? '';
    const msg = error.message || 'Unable to submit your order right now.';

    if (
      code === 'PGRST202' ||
      code === '42883' ||
      msg.toLowerCase().includes('could not find the function')
    ) {
      throw new OrderSubmissionError(
        'Website order submission has not been enabled on the database yet. Please run migration 0003_order_submission_rpc.sql in Supabase SQL Editor, or place your order directly on WhatsApp.',
        'rpc_missing',
      );
    }

    if (code === '22023') {
      throw new OrderSubmissionError(msg, 'validation');
    }

    if (code === 'P0001' || code === 'P0002') {
      throw new OrderSubmissionError(msg, 'unavailable');
    }

    throw new OrderSubmissionError(
      'We could not submit your website order at this moment. Please try again or reach us on WhatsApp.',
      'unknown',
    );
  }

  const parsed = (data ?? {}) as RawRpcResponse;
  if (!parsed.order_reference) {
    throw new OrderSubmissionError(
      'Order response was incomplete. Please contact AD HOUSE on WhatsApp before re-ordering.',
      'unknown',
    );
  }

  const subtotal =
    parsed.subtotal_amount === null || parsed.subtotal_amount === undefined
      ? null
      : Number(parsed.subtotal_amount);

  const summary: OrderConfirmationSummary = {
    orderReference: parsed.order_reference,
    status: parsed.status ?? 'new',
    channel: 'website',
    fulfillmentMethod: parsed.fulfillment_method ?? params.form.fulfillmentMethod,
    currency: parsed.currency ?? params.items[0]?.currency ?? 'GMD',
    subtotalAmount: subtotal !== null && Number.isFinite(subtotal) ? subtotal : null,
    requiresQuotation: Boolean(parsed.requires_quotation),
    itemCount:
      typeof parsed.item_count === 'number'
        ? parsed.item_count
        : params.items.reduce((sum, i) => sum + i.quantity, 0),
    createdAt: parsed.created_at ?? new Date().toISOString(),
    duplicate: Boolean(parsed.duplicate),
    customerName: params.form.fullName.trim(),
    customerPhone: params.form.phone.trim(),
    deliveryAddress:
      params.form.fulfillmentMethod === 'delivery' ? params.form.deliveryAddress.trim() : null,
    items: params.items.map((item) => ({
      productName: item.productName,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      priceLabel: getDisplayPrice(item.pricingType, item.unitPrice, item.currency),
    })),
  };

  saveOrderConfirmation(summary);
  return summary;
}

export function saveOrderConfirmation(summary: OrderConfirmationSummary): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${CONFIRMATION_STORAGE_PREFIX}${summary.orderReference}`,
      JSON.stringify(summary),
    );
  } catch {
    // Ignore storage limits
  }
}

export function loadOrderConfirmation(reference: string): OrderConfirmationSummary | null {
  if (typeof window === 'undefined' || !reference.trim()) return null;
  try {
    const raw = window.sessionStorage.getItem(`${CONFIRMATION_STORAGE_PREFIX}${reference.trim()}`);
    if (!raw) return null;
    return JSON.parse(raw) as OrderConfirmationSummary;
  } catch {
    return null;
  }
}
