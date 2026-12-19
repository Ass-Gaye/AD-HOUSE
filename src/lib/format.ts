import type { PricingType } from '../types/domain';

export function formatMoney(amount: number, currency = 'GMD'): string {
  const safeCurrency = currency || 'GMD';
  try {
    return `${safeCurrency} ${new Intl.NumberFormat('en-GM', {
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  } catch {
    return `${safeCurrency} ${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
  }
}

export function getDisplayPrice(
  pricingType: PricingType,
  amount: number | null | undefined,
  currency = 'GMD',
): string {
  if (pricingType === 'price_on_request') {
    return 'Price on request';
  }
  if (pricingType === 'quotation') {
    return 'Quotation required';
  }
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return formatMoney(amount, currency);
  }
  return 'Price on request';
}
