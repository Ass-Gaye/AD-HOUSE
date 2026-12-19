import { useState } from 'react';
import {
  updateProductFlags,
  upsertInventoryRecord,
  type AdminInventoryRow,
  type AdminProduct,
} from '../../services/admin';

interface InventoryTabProps {
  products: AdminProduct[];
  inventory: AdminInventoryRow[];
  onRefresh: () => Promise<void>;
}

export function InventoryTab({ products, inventory, onRefresh }: InventoryTabProps) {
  const [drafts, setDrafts] = useState<
    Record<string, { onHand: string; reserved: string; threshold: string }>
  >({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const inventoryMap = new Map<string, AdminInventoryRow>();
  inventory.forEach((row) => {
    inventoryMap.set(`${row.product_id}::${row.variant_id ?? 'base'}`, row);
  });

  const quantityProducts = products.filter((p) => p.inventory_mode === 'quantity');
  const manualProducts = products.filter((p) => p.inventory_mode === 'manual');

  const getDraft = (key: string, existing?: AdminInventoryRow) =>
    drafts[key] ?? {
      onHand: String(existing?.quantity_on_hand ?? 0),
      reserved: String(existing?.quantity_reserved ?? 0),
      threshold: String(existing?.low_stock_threshold ?? 3),
    };

  const handleSaveQty = async (
    productId: string,
    variantId: string | null,
    existing?: AdminInventoryRow,
  ) => {
    const key = `${productId}::${variantId ?? 'base'}`;
    const d = getDraft(key, existing);
    setFeedback(null);
    setSavingKey(key);
    try {
      await upsertInventoryRecord({
        id: existing?.id,
        product_id: productId,
        variant_id: variantId,
        quantity_on_hand: Math.max(0, Math.floor(Number(d.onHand) || 0)),
        quantity_reserved: Math.max(0, Math.floor(Number(d.reserved) || 0)),
        low_stock_threshold: Math.max(0, Math.floor(Number(d.threshold) || 0)),
      });
      await onRefresh();
      setFeedback('Inventory updated.');
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save inventory.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-10">
      <div className="border-b border-[#222222] pb-6">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D6A52D]">
          Stock Control
        </p>
        <h2 className="mt-2 font-editorial text-3xl font-medium text-white sm:text-4xl">
          Inventory
        </h2>
        <p className="mt-2 text-xs text-[#8E8E8E]">
          Products in quantity mode are validated atomically during website checkout to prevent
          overselling.
        </p>
      </div>

      {feedback && (
        <div className="border border-[#3A3118] bg-[#17130A] px-4 py-3 text-xs text-[#E5C25C]" role="status">
          {feedback}
        </div>
      )}

      <section className="space-y-4">
        <h3 className="font-editorial text-2xl text-white">Quantity-Tracked Products</h3>
        {quantityProducts.length === 0 ? (
          <p className="text-sm text-[#8E8E8E]">
            No products are currently set to quantity tracking. Switch a product&apos;s inventory
            mode in the Products tab to track stock counts.
          </p>
        ) : (
          <div className="space-y-3">
            {quantityProducts.map((product) => {
              const rows =
                product.variants.length > 0
                  ? product.variants.map((v) => ({
                      variantId: v.id,
                      label: `${product.name} — ${[v.size, v.color].filter(Boolean).join(' / ') || 'Variant'}`,
                    }))
                  : [{ variantId: null, label: product.name }];

              return rows.map(({ variantId, label }) => {
                const key = `${product.id}::${variantId ?? 'base'}`;
                const existing = inventoryMap.get(key);
                const d = getDraft(key, existing);
                const available =
                  Math.max(0, Number(d.onHand) || 0) - Math.max(0, Number(d.reserved) || 0);

                return (
                  <div
                    key={key}
                    className="grid grid-cols-1 items-center gap-3 border border-[#262626] bg-[#111111] p-4 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-4">
                      <p className="text-sm text-white">{label}</p>
                      <p className="font-mono text-xs tabular-nums text-[#8E8E8E]">
                        Available: {available}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:col-span-6">
                      <label className="text-[10px] uppercase text-[#8E8E8E]">
                        On Hand
                        <input
                          type="number"
                          min={0}
                          value={d.onHand}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, onHand: e.target.value },
                            }))
                          }
                          className="mt-1 h-9 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-2 text-xs tabular-nums text-white"
                        />
                      </label>
                      <label className="text-[10px] uppercase text-[#8E8E8E]">
                        Reserved
                        <input
                          type="number"
                          min={0}
                          value={d.reserved}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, reserved: e.target.value },
                            }))
                          }
                          className="mt-1 h-9 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-2 text-xs tabular-nums text-white"
                        />
                      </label>
                      <label className="text-[10px] uppercase text-[#8E8E8E]">
                        Low Alert
                        <input
                          type="number"
                          min={0}
                          value={d.threshold}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, threshold: e.target.value },
                            }))
                          }
                          className="mt-1 h-9 w-full border border-[#2E2E2E] bg-[#0B0B0B] px-2 text-xs tabular-nums text-white"
                        />
                      </label>
                    </div>
                    <div className="sm:col-span-2 sm:text-right">
                      <button
                        type="button"
                        disabled={savingKey === key}
                        onClick={() => void handleSaveQty(product.id, variantId, existing)}
                        className="min-h-[38px] w-full bg-[#D6A52D] px-4 text-xs font-semibold uppercase tracking-[0.1em] text-[#080808] hover:bg-[#E5B742] sm:w-auto"
                      >
                        {savingKey === key ? '...' : 'Save'}
                      </button>
                    </div>
                  </div>
                );
              });
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h3 className="font-editorial text-2xl text-white">Manual Availability Products</h3>
        {manualProducts.length === 0 ? (
          <p className="text-sm text-[#8E8E8E]">No products are using manual availability mode.</p>
        ) : (
          <ul className="divide-y divide-[#222222] border-t border-[#222222]">
            {manualProducts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                <span className="text-white">{p.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    void updateProductFlags(p.id, { manual_available: !p.manual_available }).then(
                      onRefresh,
                    )
                  }
                  className={`border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] ${
                    p.manual_available
                      ? 'border-[#D6A52D] text-[#D6A52D]'
                      : 'border-[#333333] text-[#8E8E8E]'
                  }`}
                >
                  {p.manual_available ? 'Available' : 'Unavailable'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
