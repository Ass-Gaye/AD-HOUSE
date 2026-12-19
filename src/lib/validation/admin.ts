import { z } from 'zod';

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function isSafeImageUrlOrPath(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  if (/^[a-zA-Z0-9._\-/]+$/.test(value) && !value.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const productFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name is required.').max(140),
    slug: z
      .string()
      .trim()
      .min(2, 'URL slug is required.')
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
    description: z.string().trim().max(2000),
    categoryId: z.string().uuid().nullable().or(z.literal('')),
    collectionId: z.string().uuid().nullable().or(z.literal('')),
    pricingType: z.enum(['fixed', 'price_on_request', 'quotation']),
    basePrice: z.string().trim(),
    currency: z.string().trim().min(3).max(6).default('GMD'),
    inventoryMode: z.enum(['manual', 'quantity']),
    manualAvailable: z.boolean(),
    isFeatured: z.boolean(),
    isPublished: z.boolean(),
  })
  .superRefine((vals, ctx) => {
    if (vals.pricingType === 'fixed') {
      const parsed = Number(vals.basePrice);
      if (!vals.basePrice || !Number.isFinite(parsed) || parsed < 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['basePrice'],
          message: 'Enter a valid non-negative price for fixed-price products.',
        });
      }
    }
  });

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(80),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
  description: z.string().trim().max(500),
  displayOrder: z.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

export const collectionFormSchema = z.object({
  name: z.string().trim().min(2, 'Collection name is required.').max(80),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
  slogan: z.string().trim().max(120),
  description: z.string().trim().max(1000),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
});

export const manualWhatsAppOrderSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Customer name is required.').max(120),
    customerPhone: z
      .string()
      .trim()
      .max(32)
      .refine((v) => {
        const digits = v.replace(/[^0-9]/g, '');
        return digits.length >= 7 && digits.length <= 18;
      }, 'Enter a valid phone / WhatsApp number.'),
    fulfillmentMethod: z.enum(['delivery', 'collection']),
    deliveryAddress: z.string().trim().max(400),
    customerNotes: z.string().trim().max(1000),
    status: z.enum([
      'new',
      'contacted',
      'confirmed',
      'processing',
      'ready_for_collection',
      'delivered',
      'cancelled',
    ]),
    currency: z.string().trim().min(3).max(6),
    items: z
      .array(
        z.object({
          productId: z.string().uuid().nullable().optional(),
          variantId: z.string().uuid().nullable().optional(),
          productName: z.string().trim().min(1, 'Item name is required.').max(140),
          selectedSize: z.string().trim().max(40),
          selectedColor: z.string().trim().max(40),
          quantity: z.number().int().min(1).max(999),
          pricingType: z.enum(['fixed', 'price_on_request', 'quotation']),
          unitPrice: z.string().trim(),
        }),
      )
      .min(1, 'Add at least one order item.'),
  })
  .superRefine((vals, ctx) => {
    if (vals.fulfillmentMethod === 'delivery' && vals.deliveryAddress.trim().length < 3) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: 'Enter a delivery area or address for delivery orders.',
      });
    }
    vals.items.forEach((item, idx) => {
      if (item.pricingType === 'fixed') {
        const num = Number(item.unitPrice);
        if (!item.unitPrice || !Number.isFinite(num) || num < 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['items', idx, 'unitPrice'],
            message: 'Enter a valid non-negative unit price.',
          });
        }
      }
    });
  });

export const storeSettingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  shortName: z.string().trim().min(2).max(60),
  mainSlogan: z.string().trim().min(2).max(120),
  whatsappNumber: z.string().trim().min(6).max(40),
  instagramHandle: z.string().trim().min(2).max(80),
  tiktokHandle: z.string().trim().min(2).max(80),
  primaryMarket: z.string().trim().min(2).max(80),
  brandStory: z.string().trim().min(10).max(2000),
});
