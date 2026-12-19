import { Link } from 'react-router-dom';
import { MessageCircle, Minus, Plus, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatMoney, getDisplayPrice } from '../lib/format';
import { buildCartWhatsAppUrl } from '../lib/whatsapp';
import { BrandImage } from '../components/ui/BrandImage';

export function CartPage() {
  const { items, updateQuantity, removeItem, clearCart } = useCart();

  const hasUnpricedItems = items.some(
    (item) => item.pricingType !== 'fixed' || item.unitPrice === null,
  );
  const currency = items[0]?.currency ?? 'GMD';
  const calculableSubtotal = items.reduce((sum, item) => {
    if (item.pricingType === 'fixed' && typeof item.unitPrice === 'number') {
      return sum + item.unitPrice * item.quantity;
    }
    return sum;
  }, 0);

  const whatsappBagUrl = buildCartWhatsAppUrl(
    items.map((item) => ({
      productName: item.productName,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      priceLabel: getDisplayPrice(item.pricingType, item.unitPrice, item.currency),
    })),
  );

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#222222] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
              Orders
            </p>
            <h1 className="mt-3 font-editorial text-5xl font-medium text-white">Shopping Bag</h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="self-start text-xs font-medium tracking-[0.1em] uppercase text-[#8E8E8E] transition-colors hover:text-white sm:self-auto"
            >
              Clear Bag
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-12 border border-[#262626] bg-[#111111] p-8 sm:p-12">
            <h2 className="font-editorial text-3xl text-white">Your shopping bag is empty</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#C7C7C7]">
              Add available fashion pieces from the catalogue, or explore the NDAM debut lookbook
              and reach us directly on WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/shop"
                className="inline-flex min-h-[48px] items-center gap-2.5 bg-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
              >
                Browse Shop
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/ndam"
                className="inline-flex min-h-[48px] items-center border border-[#333333] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
              >
                View NDAM
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="divide-y divide-[#222222] border-b border-[#222222] lg:col-span-8">
              {items.map((item) => (
                <div key={item.key} className="flex gap-5 py-6">
                  <Link to={`/products/${item.slug}`} className="h-28 w-22 shrink-0 bg-[#121212]">
                    <BrandImage
                      src={item.imageUrl ?? ''}
                      alt={item.productName}
                      fallbackLabel={item.productName}
                      objectPosition="object-top"
                      containerClassName="h-full w-full"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <Link
                          to={`/products/${item.slug}`}
                          className="font-sans text-base font-semibold text-white transition-colors hover:text-[#D6A52D]"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.productName}`}
                          className="p-1 text-[#8E8E8E] transition-colors hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      {(item.size || item.color) && (
                        <p className="mt-1 text-xs text-[#8E8E8E]">
                          {[item.size ? `Size: ${item.size}` : null, item.color ? `Colour: ${item.color}` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center border border-[#2E2E2E] bg-[#111111]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-[#D6A52D]"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-[36px] text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= 99}
                          aria-label="Increase quantity"
                          className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-[#D6A52D] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-sm font-medium tabular-nums text-[#D6A52D]">
                        {item.pricingType === 'fixed' && item.unitPrice !== null
                          ? formatMoney(item.unitPrice * item.quantity, item.currency)
                          : getDisplayPrice(item.pricingType, item.unitPrice, item.currency)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4">
              <div className="border border-[#262626] bg-[#111111] p-6 sm:p-8">
                <h2 className="font-editorial text-2xl text-white">Order Summary</h2>

                <div className="mt-6 flex items-baseline justify-between border-b border-[#242424] pb-4 text-sm">
                  <span className="text-[#C7C7C7]">
                    {hasUnpricedItems ? 'Estimated subtotal' : 'Subtotal'}
                  </span>
                  <span className="font-semibold tabular-nums text-[#D6A52D]">
                    {calculableSubtotal > 0
                      ? `${formatMoney(calculableSubtotal, currency)}${hasUnpricedItems ? ' + quote' : ''}`
                      : 'Quotation required'}
                  </span>
                </div>

                {hasUnpricedItems && (
                  <p className="mt-4 text-xs leading-relaxed text-[#C7C7C7]">
                    One or more items require price confirmation or a custom quotation. Final total
                    will be confirmed before payment or delivery.
                  </p>
                )}

                <Link
                  to="/checkout"
                  className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 bg-[#D6A52D] px-6 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <a
                  href={whatsappBagUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 border border-[#333333] px-6 py-3 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Order Bag on WhatsApp
                </a>

                <p className="mt-4 text-xs leading-relaxed text-[#8E8E8E]">
                  Website checkout saves your order directly in our database with a reference
                  number. Ordering via WhatsApp is independent and does not automatically save an
                  order to the website database.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
