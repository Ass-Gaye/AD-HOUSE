import { ArrowRight } from 'lucide-react';
import { formatMoney } from '../../lib/format';
import { ORDER_STATUS_LABELS, type AdminSnapshot } from '../../services/admin';

interface OverviewTabProps {
  data: AdminSnapshot;
  onNavigateTab: (tab: 'orders' | 'products' | 'taxonomy' | 'inventory' | 'settings') => void;
}

export function OverviewTab({ data, onNavigateTab }: OverviewTabProps) {
  const publishedCount = data.products.filter((p) => p.is_published).length;
  const draftCount = data.products.length - publishedCount;
  const newOrdersCount = data.orders.filter((o) => o.status === 'new').length;
  const websiteOrdersCount = data.orders.filter((o) => o.channel === 'website').length;
  const whatsappOrdersCount = data.orders.filter((o) => o.channel === 'whatsapp').length;

  const lowStockRows = data.inventory.filter(
    (inv) => inv.quantity_on_hand - inv.quantity_reserved <= inv.low_stock_threshold,
  );
  const productById = new Map(data.products.map((p) => [p.id, p]));

  const recentOrders = data.orders.slice(0, 6);

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#222222] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
            Store Snapshot
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
            Overview
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#D6A52D] px-5 py-2 text-xs font-semibold tracking-[0.1em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
          >
            Manage Products
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex min-h-[42px] items-center gap-2 border border-[#333333] px-5 py-2 text-xs font-semibold tracking-[0.1em] uppercase text-white transition-colors hover:border-[#D6A52D] hover:text-[#D6A52D]"
          >
            View Orders
          </button>
        </div>
      </div>

      {/* Hairline KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-[#262626] bg-[#111111] p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
            Published Products
          </p>
          <p className="mt-3 font-editorial text-4xl font-medium tabular-nums text-white">
            {publishedCount}
          </p>
          <p className="mt-1 text-xs text-[#8E8E8E]">
            {draftCount} {draftCount === 1 ? 'draft' : 'drafts'} · {data.products.length} total
          </p>
        </div>

        <div className="border border-[#262626] bg-[#111111] p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
            New Orders
          </p>
          <p className="mt-3 font-editorial text-4xl font-medium tabular-nums text-[#D6A52D]">
            {newOrdersCount}
          </p>
          <p className="mt-1 text-xs text-[#8E8E8E]">{data.orders.length} recorded total</p>
        </div>

        <div className="border border-[#262626] bg-[#111111] p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
            Order Channels
          </p>
          <p className="mt-3 font-editorial text-4xl font-medium tabular-nums text-white">
            {websiteOrdersCount}
            <span className="mx-2 text-xl text-[#4A4A4A]">/</span>
            {whatsappOrdersCount}
          </p>
          <p className="mt-1 text-xs text-[#8E8E8E]">Website / Manual WhatsApp</p>
        </div>

        <div className="border border-[#262626] bg-[#111111] p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#8E8E8E]">
            Low Stock Alerts
          </p>
          <p className="mt-3 font-editorial text-4xl font-medium tabular-nums text-white">
            {lowStockRows.length}
          </p>
          <p className="mt-1 text-xs text-[#8E8E8E]">
            {data.categories.length} categories · {data.collections.length} collections
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#222222] pb-3">
            <h3 className="font-editorial text-2xl text-white">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] hover:text-[#E5B742]"
            >
              All Orders
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="border-b border-[#222222] py-10 text-sm text-[#8E8E8E]">
              No website or manual WhatsApp orders have been recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#222222] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#8E8E8E]">
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Channel</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1F1F]">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="text-xs sm:text-sm">
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#D6A52D]">
                        {order.order_reference}
                      </td>
                      <td className="py-3.5 pr-4 text-white">{order.customer_name}</td>
                      <td className="py-3.5 pr-4 text-xs uppercase tracking-[0.08em] text-[#C7C7C7]">
                        {order.channel === 'whatsapp' ? 'WhatsApp' : 'Website'}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#C7C7C7]">
                        {ORDER_STATUS_LABELS[order.status]}
                      </td>
                      <td className="py-3.5 text-right tabular-nums text-white">
                        {order.subtotal_amount !== null
                          ? `${formatMoney(order.subtotal_amount, order.currency)}${order.requires_quotation ? '+' : ''}`
                          : 'Quote'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock */}
        <section className="lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#222222] pb-3">
            <h3 className="font-editorial text-2xl text-white">Low Stock</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6A52D] hover:text-[#E5B742]"
            >
              Inventory
            </button>
          </div>

          {lowStockRows.length === 0 ? (
            <div className="border-b border-[#222222] py-10 text-sm text-[#8E8E8E]">
              No quantity-tracked items are currently below their low-stock threshold.
            </div>
          ) : (
            <ul className="divide-y divide-[#1F1F1F]">
              {lowStockRows.slice(0, 6).map((inv) => {
                const product = productById.get(inv.product_id);
                const available = inv.quantity_on_hand - inv.quantity_reserved;
                return (
                  <li key={inv.id} className="flex items-baseline justify-between gap-3 py-3.5 text-sm">
                    <span className="truncate text-white">{product?.name ?? 'Product'}</span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-[#E0A458]">
                      {available} left
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
