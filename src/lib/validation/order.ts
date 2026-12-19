import { z } from 'zod';

export const checkoutFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name (at least 2 characters).')
      .max(120, 'Full name cannot exceed 120 characters.'),
    phone: z
      .string()
      .trim()
      .max(32, 'Phone / WhatsApp number is too long.')
      .refine((value) => {
        const digits = value.replace(/[^0-9]/g, '');
        return digits.length >= 7 && digits.length <= 18;
      }, 'Please enter a valid phone or WhatsApp number (include country code if outside The Gambia).'),
    fulfillmentMethod: z.enum(['delivery', 'collection']),
    deliveryAddress: z
      .string()
      .trim()
      .max(400, 'Delivery address cannot exceed 400 characters.'),
    notes: z
      .string()
      .trim()
      .max(1000, 'Order notes cannot exceed 1000 characters.'),
  })
  .superRefine((values, ctx) => {
    if (values.fulfillmentMethod === 'delivery' && values.deliveryAddress.trim().length < 5) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: 'Please enter a delivery area, street, or landmark for delivery orders.',
      });
    }
  });

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const MAX_LINE_QUANTITY = 99;
export const MAX_CART_LINES = 40;
