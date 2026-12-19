import { AD_HOUSE_BRAND } from '../config/brand';
import type { PricingType } from '../types/domain';

export interface ProductWhatsAppParams {
  productName: string;
  size?: string;
  color?: string;
  quantity?: number;
}

export interface CartWhatsAppItem {
  productName: string;
  size?: string | null;
  color?: string | null;
  quantity: number;
  priceLabel?: string;
}

export interface CustomEnquiryWhatsAppParams {
  serviceType: string;
  details?: string;
  quantity?: string;
  contactName?: string;
}

export function buildWhatsAppUrl(message: string, phoneDigits: string = AD_HOUSE_BRAND.whatsappDigits): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralWhatsAppUrl(phoneDigits: string = AD_HOUSE_BRAND.whatsappDigits): string {
  return buildWhatsAppUrl(
    `Hello AD HOUSE!\n\nI would like to enquire about your available fashion pieces and ordering details.`,
    phoneDigits,
  );
}

export function buildProductWhatsAppUrl({
  productName,
  size,
  color,
  quantity = 1,
}: ProductWhatsAppParams): string {
  const lines = [
    'Hello AD HOUSE!',
    '',
    'I would like to order:',
    '',
    `Product: ${productName}`,
  ];

  if (size) lines.push(`Size: ${size}`);
  if (color) lines.push(`Colour: ${color}`);
  lines.push(`Quantity: ${quantity}`);
  lines.push('', 'Please confirm availability and ordering details.');

  return buildWhatsAppUrl(lines.join('\n'));
}

export function buildCartWhatsAppUrl(items: CartWhatsAppItem[]): string {
  if (items.length === 0) {
    return buildGeneralWhatsAppUrl();
  }

  const lines = ['Hello AD HOUSE!', '', 'I would like to order the following items:', ''];

  items.forEach((item, index) => {
    const meta = [
      item.size ? `Size: ${item.size}` : null,
      item.color ? `Colour: ${item.color}` : null,
      `Qty: ${item.quantity}`,
      item.priceLabel ? `Price: ${item.priceLabel}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    lines.push(`${index + 1}. ${item.productName}${meta ? ` (${meta})` : ''}`);
  });

  lines.push('', 'Please confirm availability, total cost, and delivery or collection details.');

  return buildWhatsAppUrl(lines.join('\n'));
}

export function buildCustomProductionWhatsAppUrl({
  serviceType,
  details,
  quantity,
  contactName,
}: CustomEnquiryWhatsAppParams): string {
  const lines = [
    'Hello AD HOUSE!',
    '',
    'I would like to enquire about custom production / printing:',
    '',
    `Service: ${serviceType}`,
  ];

  if (contactName) lines.push(`Name: ${contactName}`);
  if (quantity) lines.push(`Estimated Quantity: ${quantity}`);
  if (details) lines.push(`Details: ${details}`);
  lines.push('', 'Please share quotation and timeline information.');

  return buildWhatsAppUrl(lines.join('\n'));
}

export interface OrderReferenceWhatsAppParams {
  orderReference: string;
  customerName: string;
  fulfillmentMethod: 'delivery' | 'collection';
  itemCount: number;
  subtotalLabel: string;
}

export function buildOrderReferenceWhatsAppUrl({
  orderReference,
  customerName,
  fulfillmentMethod,
  itemCount,
  subtotalLabel,
}: OrderReferenceWhatsAppParams): string {
  const lines = [
    'Hello AD HOUSE!',
    '',
    `I just submitted website order ${orderReference}.`,
    `Name: ${customerName}`,
    `Fulfillment: ${fulfillmentMethod === 'delivery' ? 'Delivery' : 'Collection'}`,
    `Items: ${itemCount}`,
    `Summary: ${subtotalLabel}`,
    '',
    'Please confirm availability and next steps.',
  ];
  return buildWhatsAppUrl(lines.join('\n'));
}

export function getPricingLabel(pricingType: PricingType): string {
  if (pricingType === 'price_on_request') return 'Price on request';
  if (pricingType === 'quotation') return 'Quotation based';
  return 'Fixed price';
}
