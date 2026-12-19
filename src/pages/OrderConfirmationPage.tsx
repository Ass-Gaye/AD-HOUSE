import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MessageCircle, Printer } from 'lucide-react';
import { loadOrderConfirmation } from '../services/orders';
import { formatMoney } from '../lib/format';
import { buildOrderReferenceWhatsAppUrl } from '../lib/whatsapp';
import type { OrderConfirmationSummary } from '../types/domain';

interface LocationState {
  confirmation?: OrderConfirmationSummary;
}

export function OrderConfirmationPage() {
  const { reference = '' } = useParams<{ reference: string }>();
  const location = useLocation();
  const stateConfirmation = (location.state as LocationState | null)?.confirmation ?? null;

  const decodedRef = decodeURIComponent(reference);
  const confirmation =
    stateConfirmation && stateConfirmation.orderReference === decodedRef
      ? stateConfirmation
      : loadOrderConfirmation(decodedRef);

  const subtotalLabel = confirmation
    ? confirmation.subtotalAmount !== null
      ? `${formatMoney(confirmation.subtotalAmount, confirmation.currency)}${confirmation.requiresQuotation ? ' + quotation items' : ''}`
      : 'Quotation required'
    : 'Pending confirmation';

  const whatsappFollowUpUrl = confirmation
    ? buildOrderReferenceWhatsAppUrl({
        orderReference: confirmation.orderReference,
        customerName: confirmation.customerName,
        fulfillmentMethod: confirmation.fulfillmentMethod,
        itemCount: confirmation.itemCount,
        subtotalLabel,
      })
    : null;

  const formattedDate = confirmation
    ? new Intl.DateTimeFormat('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(confirmation.createdAt))
    : null;

  return (
    <div className="bg-[#080808] py-16 text-white lg:py-24">
      <div className="mx-auto max-w-[820px] px-5 sm:px-8 lg:px-12">
        <div className="border border-[#2E2614] bg-[#111111] p-8 sm:p-12">
          <div className="flex items-center gap-3 text-[#D6A52D]">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold tracking-[0.2em] uppercase">
              Website Order Received
            </p>
          </div>

          <h1 className="mt-4 font-editorial text-4xl font-medium text-white sm:text-5xl">
            Thank you for ordering with AD HOUSE
          </h1>

          <div className="mt-8 border-y border-[#262626] py-6">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8E8E8E]">
              Order Reference
            </p>
            <p className="mt-2 font-mono text-2xl font-medium tracking-[0.06em] tabular-nums text-[#D6A52D] sm:text-3xl">
              {decodedRef || 'Pending'}
            </p>
            {confirmation?.duplicate && (
              <p className="mt-2 text-xs text-[#C7C7C7]">
                This submission matched your earlier request, so no duplicate order was created.
              </p>
            )}
          </div>

          {confirmation ? (
            <>
              <dl className="mt-8 grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs tracking-[0.12em] uppercase text-[#8E8E8E]">Customer</dt>
                  <dd className="mt-1.5 text-white">{confirmation.customerName}</dd>
                  <dd className="mt-0.5 font-mono text-xs tabular-nums text-[#C7C7C7]">
                    {confirmation.customerPhone}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs tracking-[0.12em] uppercase text-[#8E8E8E]">
                    Fulfillment
                  </dt>
                  <dd className="mt-1.5 capitalize text-white">
                    {confirmation.fulfillmentMethod}
                  </dd>
                  {confirmation.deliveryAddress && (
                    <dd className="mt-0.5 text-xs text-[#C7C7C7]">
                      {confirmation.deliveryAddress}
                    </dd>
                  )}
                </div>

                <div>
                  <dt className="text-xs tracking-[0.12em] uppercase text-[#8E8E8E]">Submitted</dt>
                  <dd className="mt-1.5 text-white">{formattedDate}</dd>
                </div>

                <div>
                  <dt className="text-xs tracking-[0.12em] uppercase text-[#8E8E8E]">
                    Verified Total
                  </dt>
                  <dd className="mt-1.5 font-semibold tabular-nums text-[#D6A52D]">
                    {subtotalLabel}
                  </dd>
                </div>
              </dl>

              {confirmation.items.length > 0 && (
                <div className="mt-8 border-t border-[#242424] pt-6">
                  <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#8E8E8E]">
                    Ordered Items ({confirmation.itemCount})
                  </p>
                  <ul className="mt-4 divide-y divide-[#222222]">
                    {confirmation.items.map((item, idx) => (
                      <li
                        key={`${item.productName}-${idx}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"
                      >
                        <div>
                          <span className="font-medium text-white">{item.productName}</span>
                          {(item.size || item.color) && (
                            <span className="ml-2 text-xs text-[#8E8E8E]">
                              {[item.size, item.color].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          <span className="ml-2 font-mono text-xs tabular-nums text-[#8E8E8E]">
                            × {item.quantity}
                          </span>
                        </div>
                        <span className="tabular-nums text-[#C7C7C7]">{item.priceLabel}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-8 text-xs leading-relaxed text-[#C7C7C7]">
                Please keep this reference number. Our team reviews every website order before
                confirming final availability, payment, and delivery or collection timing.
              </p>

              <div className="mt-8 flex flex-wrap gap-3 print:hidden">
                {whatsappFollowUpUrl && (
                  <a
                    href={whatsappFollowUpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[48px] items-center gap-2.5 bg-[#D6A52D] px-6 py-3 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Share Reference on WhatsApp
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[48px] items-center gap-2 border border-[#333333] px-6 py-3 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print Summary
                </button>
              </div>
            </>
          ) : (
            <div className="mt-8 space-y-4 text-sm leading-relaxed text-[#C7C7C7]">
              <p>
                Your order reference is recorded above. For customer privacy, full order details are
                only displayed inside the browser session that submitted the order and inside the
                private AD HOUSE owner dashboard.
              </p>
              <p className="text-xs text-[#8E8E8E]">
                If you need to confirm or update this order, share your reference number with our
                team on WhatsApp.
              </p>
            </div>
          )}

          <div className="mt-10 border-t border-[#242424] pt-6 print:hidden">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C7C7C7] transition-colors hover:text-[#D6A52D]"
            >
              Continue Browsing Shop
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
