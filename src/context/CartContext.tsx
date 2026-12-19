import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PricingType } from '../types/domain';

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  productName: string;
  imageUrl: string | null;
  variantId: string | null;
  size: string | null;
  color: string | null;
  quantity: number;
  pricingType: PricingType;
  unitPrice: number | null;
  currency: string;
}

interface AddToCartInput {
  productId: string;
  slug: string;
  productName: string;
  imageUrl: string | null;
  variantId: string | null;
  size: string | null;
  color: string | null;
  quantity: number;
  pricingType: PricingType;
  unitPrice: number | null;
  currency: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'ad_house_cart_v1';
const MAX_QUANTITY = 99;

const CartContext = createContext<CartContextValue | null>(null);

function clampQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(qty)));
}

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as CartItem[])
      .filter((item) => item && typeof item.productId === 'string' && typeof item.key === 'string')
      .map((item) => ({ ...item, quantity: clampQuantity(item.quantity) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [items]);

  const addItem = (input: AddToCartInput) => {
    const key = [
      input.productId,
      input.variantId ?? 'base',
      input.size ?? 'none',
      input.color ?? 'none',
    ].join('::');

    setItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.key === key);
      if (existingIndex === -1) {
        return [...prev, { ...input, key, quantity: clampQuantity(input.quantity) }];
      }
      return prev.map((item, idx) =>
        idx === existingIndex
          ? { ...item, quantity: clampQuantity(item.quantity + clampQuantity(input.quantity)) }
          : item,
      );
    });
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item)),
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => setItems([]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
