import { type FormEvent, useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { formatMoney } from '../../lib/format';
import { manualWhatsAppOrderSchema } from '../../lib/validation/admin';
import {
  ORDER_STATUS_LABELS,
  recordManualWhatsAppOrder,
  updateOrderNotes,
  updateOrderStatus,
  type AdminOrder,
  type AdminProduct,
} from '../../services/admin';
import type { FulfillmentMethod, OrderStatus, PricingType } from '../../lib/supabase/database.types';

interface OrdersTabProps {
  orders: AdminOrder[];
  products: AdminProduct[];
  onRefresh: () => Promise<void>;
}

const ALL_STATUSES: OrderStatus[] = [
  'new',
  'contacted',
  'confirmed',
  'processing',
  'ready_for_collection',
  'delivered',
  'cancelled',
];

interface DraftOrderItem {
  key: string;
  productId: string;
  variantId: string;
  productName: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  pricingType: PricingType;
  unitPrice: string;
}

function createEmptyLine(): DraftOrderItem {
  return {
    key: crypto.randomUUID(),
    productId: '',
    variantId: '',
    productName: '',
    selectedSize: '',
    selectedColor: '',
    quantity: 1,
    pricingType: 'fixed',
    unitPrice: '',
  };
}

export function OrdersTab({ orders, products, onRefresh }: OrdersTabProps) {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'website' | 'whatsapp'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);
  const [detailFeedback, setDetailFeedback] = useState<string | null>(null);

  const [showManualModal, setShowManualModal] = useState(false);
  const [waName, setWaName] = useState('');
  const [waPhone, setWaPhone] = useState('');
  const [waMethod, setWaMethod] = useState<FulfillmentMethod>('delivery');
  const [waAddress, setWaAddress] = useState('');
  const [waNotes, setWaNotes] = useState('');
  const [waStatus, setWaStatus] = useState<OrderStatus>('confirmed');
  const [waCurrency, setWaCurrency] = useState('GMD');
  const [waItems, setWaItems] = useState<DraftOrderItem[]>([createEmptyLine()]);
  const [waError, setWaError] = useState<string | null>(null);
  const [waSaving, setWaSaving] = useState(false);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (channelFilter !== 'all' && order.channel !== channelFilter) return false;
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.order_reference.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.customer_phone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, channelFilter, statusFilter]);

  const openOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    setNotesDraft(order.customer_notes ?? '');
    setDetailFeedback(null);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setSavingDetail(true);
    setDetailFeedback(null);
    try {
      const result = await updateOrderStatus(orderId, nextStatus);
      await onRefresh();
      setSelectedOrder((prev) =>
        prev && prev.id === orderId
          ? { ...prev, status: result.status, stock_deducted: result.stockDeducted }
          : prev,
      );
      if (result.stockAdjusted) {
        setDetailFeedback(
          result.stockDeducted
            ? 'Status updated and quantity-tracked stock deducted atomically.'
            : 'Order cancelled and previously deducted stock restored atomically.',
        );
      } else {
        setDetailFeedback('Order status updated.');
      }
    } catch (err: unknown) {
      setDetailFeedback(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setSavingDetail(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedOrder) return;
    setSavingDetail(true);
    setDetailFeedback(null);
    try {
      await updateOrderNotes(selectedOrder.id, notesDraft.trim() || null);
      await onRefresh();
      setSelectedOrder((prev) =>
        prev ? { ...prev, customer_notes: notesDraft.trim() || null } : prev,
      );
      setDetailFeedback('Order notes saved.');
    } catch (err: unknown) {
      setDetailFeedback(err instanceof Error ? err.message : 'Unable to save notes.');
    } finally {
      setSavingDetail(false);
    }
  };

  const handlePickProduct = (lineKey: string, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    setWaItems((prev) =>
      prev.map((item) => {
        if (item.key !== lineKey) return item;
        if (!prod) {
          return { ...item, productId: '', variantId: '' };
        }
        return {
          ...item,
          productId: prod.id,
          variantId: '',
          productName: prod.name,
          pricingType: prod.pricing_type,
          unitPrice: prod.base_price !== null ? String(prod.base_price) : '',
        };
      }),
    );
  };

  const handleManualSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (waSaving) return;
    setWaError(null);

    const parsed = manualWhatsAppOrderSchema.safeParse({
      customerName: waName,
      customerPhone: waPhone,
      fulfillmentMethod: waMethod,
      deliveryAddress: waAddress,
      customerNotes: waNotes,
      status: waStatus,
      currency: waCurrency,
      items: waItems.map((i) => ({
        productId: i.productId || null,
        variantId: i.variantId || null,
        productName: i.productName,
        selectedSize: i.selectedSize,
        selectedColor: i.selectedColor,
        quantity: i.quantity,
        pricingType: i.pricingType,
        unitPrice: i.unitPrice,
      })),
    });

    if (!parsed.success) {
      setWaError(parsed.error.issues[0]?.message ?? 'Please review the highlighted fields.');
      return;
    }

    setWaSaving(true);
    try {
      await recordManualWhatsAppOrder({
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        fulfillmentMethod: parsed.data.fulfillmentMethod,
        deliveryAddress: parsed.data.deliveryAddress || null,
        customerNotes: parsed.data.customerNotes || null,
        status: parsed.data.status,
        currency: parsed.data.currency,
        items: parsed.data.items.map((item) => ({
          productId: item.productId ?? null,
          variantId: item.variantId ?? null,
          productName: item.productName,
          selectedSize: item.selectedSize || null,
          selectedColor: item.selectedColor || null,
          quantity: item.quantity,
          pricingType: item.pricingType,
          unitPrice: item.pricingType === 'fixed' ? Number(item.unitPrice) : null,
        })),
      });

      setShowManualModal(false);
      setWaName('');
      setWaPhone('');
      setWaMethod('delivery');
      setWaAddress('');
      setWaNotes('');
      setWaStatus('confirmed');
      setWaItems([createEmptyLine()]);
      await onRefresh();
    } catch (err: unknown) {
      setWaError(err instanceof Error ? err.message : 'Unable to record WhatsApp order.');
    } finally {
      setWaSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#222222] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Order Management
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
            Orders
          </h2>
          <p className="mt-2 text-xs text-[#8E8E8E]">
            Website orders appear automatically here. WhatsApp chats are not auto-synced — use
            &ldquo;Record WhatsApp Order&rdquo; to log confirmed WhatsApp orders manually.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWaError(null);
            setShowManualModal(true);
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 bg-[#D6A52D] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Record WhatsApp Order
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6F6F6F]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, customer name, or phone..."
            className="h-11 w-full border border-[#2E2E2E] bg-[#111111] pr-4 pl-10 text-sm text-white placeholder-[#6D6D6D] focus:border-[#D6A52D] focus:outline-none"
          />
        </div>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value as 'all' | 'website' | 'whatsapp')}
          aria-label="Filter by channel"
          className="h-11 border border-[#2E2E2E] bg-[#111111] px-3 text-xs uppercase tracking-[0.08em] text-white focus:border-[#D6A52D] focus:outline-none sm:col-span-3"
        >
          <option value="all">All Channels</option>
          <option value="website">Website Orders</option>
          <option value="whatsapp">Manual WhatsApp</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          aria-label="Filter by status"
          className="h-11 border border-[#2E2E2E] bg-[#111111] px-3 text-xs uppercase tracking-[0.08em] text-white focus:border-[#D6A52D] focus:outline-none sm:col-span-3"
        >
          <option value="all">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filteredOrders.length === 0 ? (
        <div className="border border-[#262626] bg-[#111111] p-10 text-center text-sm text-[#8E8E8E]">
          No matching orders found.
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-[#222222]">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#222222] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#8E8E8E]">
                <th className="py-3.5 pr-4">Reference</th>
                <th className="py-3.5 pr-4">Customer</th>
                <th className="py-3.5 pr-4">Channel</th>
                <th className="py-3.5 pr-4">Fulfillment</th>
                <th className="py-3.5 pr-4">Status</th>
                <th className="py-3.5 pr-4 text-right">Amount</th>
                <th className="py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F1F1F]">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#101010]">
                  <td className="py-4 pr-4 font-mono text-xs text-[#D6A52D]">
                    {order.order_reference}
                  </td>
                  <td className="py-4 pr-4">
                    <p className="text-sm font-medium text-white">{order.customer_name}</p>
                    <p className="font-mono text-xs text-[#8E8E8E]">{order.customer_phone}</p>
                  </td>
                  <td className="py-4 pr-4 text-xs uppercase tracking-[0.08em] text-[#C7C7C7]">
                    {order.channel === 'whatsapp' ? 'WhatsApp (Manual)' : 'Website'}
                  </td>
                  <td className="py-4 pr-4 text-xs capitalize text-[#C7C7C7]">
                    {order.fulfillment_method}
                  </td>
                  <td className="py-4 pr-4 text-xs text-white">
                    {ORDER_STATUS_LABELS[order.status]}
                  </td>
                  <td className="py-4 pr-4 text-right tabular-nums text-white">
                    {order.subtotal_amount !== null
                      ? `${formatMoney(order.subtotal_amount, order.currency)}${order.requires_quotation ? ' + quote' : ''}`
                      : 'Quote'}
                  </td>
                  <td className="py-4 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(order)}
                      className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] hover:text-[#E5B742]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
        >
          <div className="max-h-[90vh] w-full max-w-[680px] overflow-y-auto border border-[#333333] bg-[#111111] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#242424] pb-5">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D6A52D]">
                  {selectedOrder.channel === 'whatsapp' ? 'Manual WhatsApp Order' : 'Website Order'}
                </p>
                <h3 id="order-detail-title" className="mt-1 font-mono text-2xl text-white">
                  {selectedOrder.order_reference}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="p-1 text-[#8E8E8E] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-[0.1em] text-[#8E8E8E]">Customer</dt>
                <dd className="mt-1 text-white">{selectedOrder.customer_name}</dd>
                <dd className="font-mono text-xs text-[#C7C7C7]">{selectedOrder.customer_phone}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.1em] text-[#8E8E8E]">Fulfillment</dt>
                <dd className="mt-1 capitalize text-white">{selectedOrder.fulfillment_method}</dd>
                {selectedOrder.delivery_address && (
                  <dd className="text-xs text-[#C7C7C7]">{selectedOrder.delivery_address}</dd>
                )}
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.1em] text-[#8E8E8E]">Inventory Sync</dt>
                <dd className="mt-1 text-xs text-[#C7C7C7]">
                  {selectedOrder.stock_deducted
                    ? 'Stock deducted (restores automatically if cancelled)'
                    : 'Not deducted'}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-[#242424] pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8E8E8E]">
                Line Items
              </p>
              <ul className="mt-3 divide-y divide-[#222222]">
                {selectedOrder.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm">
                    <div>
                      <span className="text-white">{item.product_name}</span>
                      {(item.selected_size || item.selected_color) && (
                        <span className="ml-2 text-xs text-[#8E8E8E]">
                          {[item.selected_size, item.selected_color].filter(Boolean).join(' · ')}
                        </span>
                      )}
                      <span className="ml-2 font-mono text-xs text-[#8E8E8E]">
                        × {item.quantity}
                      </span>
                    </div>
                    <span className="tabular-nums text-[#D6A52D]">
                      {item.line_total !== null
                        ? formatMoney(item.line_total, selectedOrder.currency)
                        : 'Quote'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#242424] pt-5">
              <div>
                <label
                  htmlFor="detail-status"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#C7C7C7]"
                >
                  Order Status
                </label>
                <select
                  id="detail-status"
                  value={selectedOrder.status}
                  disabled={savingDetail}
                  onChange={(e) =>
                    void handleStatusChange(selectedOrder.id, e.target.value as OrderStatus)
                  }
                  className="mt-2 h-11 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-notes"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#C7C7C7]"
                >
                  Notes
                </label>
                <textarea
                  id="detail-notes"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="mt-2 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => void handleSaveNotes()}
                  className="mt-3 inline-flex min-h-[42px] items-center bg-[#D6A52D] px-5 py-2 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] hover:bg-[#E5B742] disabled:opacity-60"
                >
                  Save Notes
                </button>
              </div>

              {detailFeedback && (
                <p className="text-xs text-[#D6A52D]" role="status">
                  {detailFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual WhatsApp Order Modal */}
      {showManualModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-wa-title"
        >
          <div className="max-h-[92vh] w-full max-w-[760px] overflow-y-auto border border-[#333333] bg-[#111111] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#242424] pb-5">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D6A52D]">
                  Channel: WhatsApp (Manual Entry)
                </p>
                <h3 id="manual-wa-title" className="mt-1 font-editorial text-3xl text-white">
                  Record WhatsApp Order
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                aria-label="Close modal"
                className="p-1 text-[#8E8E8E] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={waName}
                    onChange={(e) => setWaName(e.target.value)}
                    className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                    WhatsApp / Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    placeholder="+220 ..."
                    className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                    Fulfillment
                  </label>
                  <select
                    value={waMethod}
                    onChange={(e) => setWaMethod(e.target.value as FulfillmentMethod)}
                    className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  >
                    <option value="delivery">Delivery</option>
                    <option value="collection">Collection</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Status
                    </label>
                    <select
                      value={waStatus}
                      onChange={(e) => setWaStatus(e.target.value as OrderStatus)}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-2 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {ORDER_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                      Currency
                    </label>
                    <input
                      type="text"
                      value={waCurrency}
                      onChange={(e) => setWaCurrency(e.target.value.toUpperCase())}
                      maxLength={6}
                      className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {waMethod === 'delivery' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                    Delivery Address *
                  </label>
                  <input
                    type="text"
                    value={waAddress}
                    onChange={(e) => setWaAddress(e.target.value)}
                    placeholder="Area, street, or landmark"
                    className="mt-1.5 h-10 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                  />
                </div>
              )}

              <div className="border-t border-[#242424] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D6A52D]">
                    Items
                  </p>
                  <button
                    type="button"
                    onClick={() => setWaItems((prev) => [...prev, createEmptyLine()])}
                    className="text-xs font-semibold uppercase tracking-[0.1em] text-white hover:text-[#D6A52D]"
                  >
                    + Add Line
                  </button>
                </div>

                <div className="mt-3 space-y-4">
                  {waItems.map((line) => (
                    <div key={line.key} className="space-y-3 border border-[#242424] bg-[#0C0C0C] p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] uppercase tracking-[0.1em] text-[#8E8E8E]">
                            Link Catalogue Product (Optional)
                          </label>
                          <select
                            value={line.productId}
                            onChange={(e) => handlePickProduct(line.key, e.target.value)}
                            className="mt-1 h-9 w-full border border-[#2E2E2E] bg-[#111111] px-2 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                          >
                            <option value="">Custom / Off-catalogue item</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-6">
                          <label className="block text-[10px] uppercase tracking-[0.1em] text-[#8E8E8E]">
                            Item Name *
                          </label>
                          <input
                            type="text"
                            value={line.productName}
                            onChange={(e) =>
                              setWaItems((prev) =>
                                prev.map((it) =>
                                  it.key === line.key ? { ...it, productName: e.target.value } : it,
                                ),
                              )
                            }
                            className="mt-1 h-9 w-full border border-[#2E2E2E] bg-[#111111] px-2.5 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                          />
                        </div>

                        <div className="flex items-end justify-end sm:col-span-1">
                          {waItems.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove item line"
                              onClick={() =>
                                setWaItems((prev) => prev.filter((it) => it.key !== line.key))
                              }
                              className="p-2 text-[#8E8E8E] hover:text-white"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        <input
                          type="text"
                          placeholder="Size"
                          value={line.selectedSize}
                          onChange={(e) =>
                            setWaItems((prev) =>
                              prev.map((it) =>
                                it.key === line.key ? { ...it, selectedSize: e.target.value } : it,
                              ),
                            )
                          }
                          className="h-9 border border-[#2E2E2E] bg-[#111111] px-2.5 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Colour"
                          value={line.selectedColor}
                          onChange={(e) =>
                            setWaItems((prev) =>
                              prev.map((it) =>
                                it.key === line.key ? { ...it, selectedColor: e.target.value } : it,
                              ),
                            )
                          }
                          className="h-9 border border-[#2E2E2E] bg-[#111111] px-2.5 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                        />
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={line.quantity}
                          onChange={(e) =>
                            setWaItems((prev) =>
                              prev.map((it) =>
                                it.key === line.key
                                  ? { ...it, quantity: Math.max(1, Number(e.target.value) || 1) }
                                  : it,
                              ),
                            )
                          }
                          className="h-9 border border-[#2E2E2E] bg-[#111111] px-2.5 text-xs tabular-nums text-white focus:border-[#D6A52D] focus:outline-none"
                        />
                        <select
                          value={line.pricingType}
                          onChange={(e) =>
                            setWaItems((prev) =>
                              prev.map((it) =>
                                it.key === line.key
                                  ? { ...it, pricingType: e.target.value as PricingType }
                                  : it,
                              ),
                            )
                          }
                          className="h-9 border border-[#2E2E2E] bg-[#111111] px-2 text-xs text-white focus:border-[#D6A52D] focus:outline-none"
                        >
                          <option value="fixed">Fixed</option>
                          <option value="price_on_request">On Request</option>
                          <option value="quotation">Quotation</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          disabled={line.pricingType !== 'fixed'}
                          placeholder={line.pricingType === 'fixed' ? 'Unit price' : 'N/A'}
                          value={line.pricingType === 'fixed' ? line.unitPrice : ''}
                          onChange={(e) =>
                            setWaItems((prev) =>
                              prev.map((it) =>
                                it.key === line.key ? { ...it, unitPrice: e.target.value } : it,
                              ),
                            )
                          }
                          className="h-9 border border-[#2E2E2E] bg-[#111111] px-2.5 text-xs tabular-nums text-white focus:border-[#D6A52D] focus:outline-none disabled:opacity-40"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#C7C7C7]">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={waNotes}
                  onChange={(e) => setWaNotes(e.target.value)}
                  className="mt-1.5 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-3 py-2 text-sm text-white focus:border-[#D6A52D] focus:outline-none"
                />
              </div>

              {waError && (
                <div className="border border-[#5A2D2D] bg-[#181010] px-4 py-3 text-xs text-[#F5B4B4]" role="alert">
                  {waError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-[#242424] pt-5">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="min-h-[44px] border border-[#333333] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:border-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={waSaving}
                  className="min-h-[44px] bg-[#D6A52D] px-6 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742] disabled:opacity-60"
                >
                  {waSaving ? 'Saving...' : 'Save WhatsApp Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
