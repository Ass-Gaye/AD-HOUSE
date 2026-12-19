import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatMoney, getDisplayPrice } from '../lib/format';
import { checkoutFormSchema, type CheckoutFormValues, MAX_CART_LINES } from '../lib/validation/order';
import { buildCartWhatsAppUrl } from '../lib/whatsapp';
import {
  generateIdempotencyKey,
  OrderSubmissionError,
  submitWebsiteOrder,
} from '../services/orders';
import { BrandImage } from '../components/ui/BrandImage';

type FieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export function CheckoutPage() {
  const { items, clearCart } = useCart();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'delivery' | 'collection'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Keep one idempotency key per cart signature so accidental double-clicks
  // or network retries return the existing order instead of duplicating it.
  const cartSignature = useMemo(
    () => items.map((i) => `${i.key}:${i.quantity}`).join('|'),
    [items],
  );
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const prevSignatureRef = useRef<string>(cartSignature);

  useEffect(() => {
    if (prevSignatureRef.current !== cartSignature) {
      prevSignatureRef.current = cartSignature;
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, [cartSignature]);

  const hasUnpricedItems = items.some(
    (item) => item.pricingType !== 'fixed' || item.unitPrice === null,
  );
  const hasMixedCurrencies = useMemo(() => {
    const currencies = new Set(items.map((i) => i.currency || 'GMD'));
    return currencies.size > 1;
  }, [items]);

  const currency = items[0]?.currency ?? 'GMD';
  const calculableSubtotal = items.reduce((sum, item) => {
    if (item.pricingType === 'fixed' && typeof item.unitPrice === 'number') {
      return sum + item.unitPrice * item.quantity;
    }
    return sum;
  }, 0);

  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const whatsappBagUrl = buildCartWhatsAppUrl(
    items.map((item) => ({
      productName: item.productName,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      priceLabel: getDisplayPrice(item.pricingType, item.unitPrice, item.currency),
    })),
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    setFieldErrors({});

    if (items.length === 0) {
      setSubmitError('Your shopping bag is empty.');
      return;
    }

    if (items.length > MAX_CART_LINES) {
      setSubmitError(
        `A single website order supports up to ${MAX_CART_LINES} line items. Please split your order or contact us on WhatsApp.`,
      );
      return;
    }

    if (hasMixedCurrencies) {
      setSubmitError(
        'Your bag contains items in different currencies. Please submit separate orders or contact us on WhatsApp.',
      );
      return;
    }

    const parsed = checkoutFormSchema.safeParse({
      fullName,
      phone,
      fulfillmentMethod,
      deliveryAddress,
      notes,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CheckoutFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const summary = await submitWebsiteOrder({
        form: parsed.data,
        items,
        idempotencyKey: idempotencyKeyRef.current,
      });

      clearCart();
      navigate(`/order-confirmation/${encodeURIComponent(summary.orderReference)}`, {
        replace: true,
        state: { confirmation: summary },
      });
    } catch (err: unknown) {
      if (err instanceof OrderSubmissionError) {
        setSubmitError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to submit your order. Please try again or contact us on WhatsApp.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#080808] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[960px] px-5 sm:px-8 lg:px-12">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Website Checkout
          </p>
          <h1 className="mt-3 font-editorial text-5xl font-medium text-white">Your Bag Is Empty</h1>
          <div className="mt-10 border border-[#262626] bg-[#111111] p-8 sm:p-12">
            <p className="max-w-xl text-sm leading-relaxed text-[#C7C7C7]">
              Add published pieces from the AD HOUSE catalogue before proceeding to website
              checkout, or explore the NDAM debut collection.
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
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#080808] py-14 text-white lg:py-20">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <Link
          to="/cart"
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Shopping Bag
        </Link>

        <div className="mt-6 border-b border-[#222222] pb-8">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Direct Website Order
          </p>
          <h1 className="mt-3 font-editorial text-4xl font-medium text-white sm:text-5xl">
            Checkout
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C7C7C7]">
            Submit your order directly to the AD HOUSE store database. Final prices, availability,
            and delivery or collection details are verified by our team before any payment is taken.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Left Checkout Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-8 lg:col-span-7">
            <section className="space-y-6 border-b border-[#222222] pb-8">
              <h2 className="font-editorial text-2xl text-white">1. Contact Details</h2>

              <div>
                <label
                  htmlFor="checkout-full-name"
                  className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                >
                  Full Name *
                </label>
                <input
                  id="checkout-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder="Your full name"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className="mt-2.5 h-12 w-full border border-[#2E2E2E] bg-[#111111] px-4 text-sm text-white placeholder-[#6D6D6D] transition-colors focus:border-[#D6A52D] focus:outline-none"
                />
                {fieldErrors.fullName && (
                  <p className="mt-2 text-xs text-[#F2A6A6]" role="alert">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                >
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="checkout-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="+220 ..."
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="mt-2.5 h-12 w-full border border-[#2E2E2E] bg-[#111111] px-4 text-sm text-white placeholder-[#6D6D6D] transition-colors focus:border-[#D6A52D] focus:outline-none"
                />
                {fieldErrors.phone && (
                  <p className="mt-2 text-xs text-[#F2A6A6]" role="alert">
                    {fieldErrors.phone}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#8E8E8E]">
                  Used strictly to confirm your order and coordinate delivery or collection.
                </p>
              </div>
            </section>

            <section className="space-y-6 border-b border-[#222222] pb-8">
              <h2 className="font-editorial text-2xl text-white">2. Fulfillment</h2>

              <fieldset>
                <legend className="text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]">
                  How would you like to receive your order? *
                </legend>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentMethod('delivery');
                      if (fieldErrors.deliveryAddress) {
                        setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                      }
                    }}
                    aria-pressed={fulfillmentMethod === 'delivery'}
                    className={`flex min-h-[58px] flex-col items-start justify-center border px-5 py-3.5 text-left transition-colors ${
                      fulfillmentMethod === 'delivery'
                        ? 'border-[#D6A52D] bg-[#17130A] text-white'
                        : 'border-[#2E2E2E] bg-[#111111] text-[#C7C7C7] hover:border-[#4A4A4A]'
                    }`}
                  >
                    <span className="text-xs font-semibold tracking-[0.12em] uppercase text-white">
                      Delivery
                    </span>
                    <span className="mt-1 text-xs text-[#8E8E8E]">
                      Coordinate delivery within The Gambia
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentMethod('collection');
                      setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                    }}
                    aria-pressed={fulfillmentMethod === 'collection'}
                    className={`flex min-h-[58px] flex-col items-start justify-center border px-5 py-3.5 text-left transition-colors ${
                      fulfillmentMethod === 'collection'
                        ? 'border-[#D6A52D] bg-[#17130A] text-white'
                        : 'border-[#2E2E2E] bg-[#111111] text-[#C7C7C7] hover:border-[#4A4A4A]'
                    }`}
                  >
                    <span className="text-xs font-semibold tracking-[0.12em] uppercase text-white">
                      Collection
                    </span>
                    <span className="mt-1 text-xs text-[#8E8E8E]">
                      Pickup confirmed with our team
                    </span>
                  </button>
                </div>
              </fieldset>

              {fulfillmentMethod === 'delivery' && (
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                  >
                    Delivery Area / Address / Landmark *
                  </label>
                  <textarea
                    id="checkout-address"
                    name="deliveryAddress"
                    rows={3}
                    required
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      if (fieldErrors.deliveryAddress) {
                        setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                      }
                    }}
                    placeholder="Area, street, compound, or nearest landmark"
                    aria-invalid={Boolean(fieldErrors.deliveryAddress)}
                    className="mt-2.5 w-full border border-[#2E2E2E] bg-[#111111] px-4 py-3 text-sm text-white placeholder-[#6D6D6D] transition-colors focus:border-[#D6A52D] focus:outline-none"
                  />
                  {fieldErrors.deliveryAddress && (
                    <p className="mt-2 text-xs text-[#F2A6A6]" role="alert">
                      {fieldErrors.deliveryAddress}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7]"
                >
                  Order Notes (Optional)
                </label>
                <textarea
                  id="checkout-notes"
                  name="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    if (fieldErrors.notes) setFieldErrors((p) => ({ ...p, notes: undefined }));
                  }}
                  placeholder="Preferred contact time, sizing note, or special instructions"
                  className="mt-2.5 w-full border border-[#2E2E2E] bg-[#111111] px-4 py-3 text-sm text-white placeholder-[#6D6D6D] transition-colors focus:border-[#D6A52D] focus:outline-none"
                />
                {fieldErrors.notes && (
                  <p className="mt-2 text-xs text-[#F2A6A6]" role="alert">
                    {fieldErrors.notes}
                  </p>
                )}
              </div>
            </section>

            {submitError && (
              <div className="border border-[#5A2D2D] bg-[#181010] p-5" role="alert">
                <p className="text-sm font-medium text-[#F5B4B4]">Order could not be submitted</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E3CACA]">{submitError}</p>
              </div>
            )}

            <div className="flex flex-col gap-4 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2.5 bg-[#D6A52D] px-7 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Submitting Order...' : 'Submit Website Order'}
              </button>

              <a
                href={whatsappBagUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-[#333333] px-6 py-3.5 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Order via WhatsApp
              </a>
            </div>

            <div className="flex items-start gap-3 text-xs leading-relaxed text-[#8E8E8E]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A52D]" aria-hidden="true" />
              <p>
                Item prices, stock availability, and totals are re-verified on the store server when
                you submit. Choosing WhatsApp instead opens a separate direct conversation and does
                not create a website order record.
              </p>
            </div>
          </form>

          {/* Right Order Summary */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="border border-[#262626] bg-[#111111] p-6 sm:p-8">
              <div className="flex items-baseline justify-between border-b border-[#242424] pb-4">
                <h2 className="font-editorial text-2xl text-white">Order Summary</h2>
                <span className="font-mono text-xs tabular-nums text-[#8E8E8E]">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              <ul className="divide-y divide-[#222222] border-b border-[#242424]">
                {items.map((item) => (
                  <li key={item.key} className="flex gap-4 py-4">
                    <div className="h-20 w-16 shrink-0 bg-[#171717]">
                      <BrandImage
                        src={item.imageUrl ?? ''}
                        alt={item.productName}
                        fallbackLabel={item.productName}
                        objectPosition="object-top"
                        containerClassName="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{item.productName}</p>
                      {(item.size || item.color) && (
                        <p className="mt-0.5 text-xs text-[#8E8E8E]">
                          {[item.size, item.color].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      <div className="mt-2 flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-mono tabular-nums text-[#8E8E8E]">
                          Qty {item.quantity}
                        </span>
                        <span className="font-medium tabular-nums text-[#D6A52D]">
                          {item.pricingType === 'fixed' && item.unitPrice !== null
                            ? formatMoney(item.unitPrice * item.quantity, item.currency)
                            : getDisplayPrice(item.pricingType, item.unitPrice, item.currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 text-sm">
                <div className="flex items-baseline justify-between">
                  <span className="text-[#C7C7C7]">
                    {hasUnpricedItems ? 'Estimated subtotal' : 'Subtotal'}
                  </span>
                  <span className="font-semibold tabular-nums text-[#D6A52D]">
                    {calculableSubtotal > 0
                      ? `${formatMoney(calculableSubtotal, currency)}${hasUnpricedItems ? ' + quote' : ''}`
                      : 'Quotation required'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between text-xs text-[#8E8E8E]">
                  <span>Fulfillment</span>
                  <span className="uppercase tracking-[0.08em] text-[#C7C7C7]">
                    {fulfillmentMethod === 'delivery' ? 'Delivery' : 'Collection'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between text-xs text-[#8E8E8E]">
                  <span>Payment</span>
                  <span className="text-[#C7C7C7]">Confirmed after review</span>
                </div>
              </div>

              {hasUnpricedItems && (
                <p className="mt-4 border-t border-[#222222] pt-4 text-xs leading-relaxed text-[#C7C7C7]">
                  One or more selected pieces require price confirmation or a quotation. Final total
                  will be shared before payment.
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
