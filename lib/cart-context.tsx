'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Product, getProductByHandle } from './products';

export type CartLine = {
  handle: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
};

// Lo que se guarda en el navegador: solo qué producto y cuántas unidades.
// Precio, título e imagen se leen siempre del catálogo (lib/products.ts),
// así cualquier cambio de precio se refleja de inmediato en carritos existentes.
type StoredLine = {
  handle: string;
  quantity: number;
};

export type AppliedDiscount = {
  code: string;
  percentage: number;
};

type CartContextValue = {
  lines: CartLine[];
  isOpen: boolean;
  itemCount: number;
  subtotal: number;
  appliedDiscount: AppliedDiscount | null;
  discountAmount: number;
  total: number;
  openCart: () => void;
  closeCart: () => void;
  /** Agrega al carrito. Abre el panel lateral salvo que se pase { openCart: false }. */
  addItem: (product: Product, quantity?: number, options?: { openCart?: boolean }) => void;
  updateQuantity: (handle: string, quantity: number) => void;
  removeItem: (handle: string) => void;
  applyDiscountCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeDiscount: () => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = 'brr-cart';
const DISCOUNT_STORAGE_KEY = 'brr-discount';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<StoredLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<AppliedDiscount | null>(null);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        // Acepta también carritos con el formato antiguo (con precio, imagen, variantId):
        // solo se conserva handle y cantidad.
        const stored: StoredLine[] = JSON.parse(raw);
        setItems(
          stored
            .filter((l) => getProductByHandle(l.handle) && l.quantity > 0)
            .map((l) => ({ handle: l.handle, quantity: l.quantity }))
        );
      } catch {
        // ignore malformed cart data
      }
    }
    const rawDiscount = window.localStorage.getItem(DISCOUNT_STORAGE_KEY);
    if (rawDiscount) {
      try {
        setAppliedDiscount(JSON.parse(rawDiscount));
      } catch {
        // ignore malformed discount data
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const lines = useMemo<CartLine[]>(
    () =>
      items.flatMap((item) => {
        const product = getProductByHandle(item.handle);
        if (!product) return [];
        return [
          {
            handle: product.handle,
            title: product.title,
            price: product.price,
            image: product.image,
            quantity: item.quantity,
          },
        ];
      }),
    [items]
  );

  useEffect(() => {
    if (!hydrated) return;
    if (appliedDiscount) {
      window.localStorage.setItem(DISCOUNT_STORAGE_KEY, JSON.stringify(appliedDiscount));
    } else {
      window.localStorage.removeItem(DISCOUNT_STORAGE_KEY);
    }
  }, [appliedDiscount, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: Product, quantity = 1, options?: { openCart?: boolean }) => {
    setItems((prev) => {
      const existing = prev.find((l) => l.handle === product.handle);
      if (existing) {
        return prev.map((l) =>
          l.handle === product.handle ? { ...l, quantity: l.quantity + quantity } : l
        );
      }
      return [...prev, { handle: product.handle, quantity }];
    });
    if (options?.openCart !== false) setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((handle: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((l) => l.handle !== handle);
      }
      return prev.map((l) => (l.handle === handle ? { ...l, quantity } : l));
    });
  }, []);

  const removeItem = useCallback((handle: string) => {
    setItems((prev) => prev.filter((l) => l.handle !== handle));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedDiscount(null);
  }, []);

  const applyDiscountCode = useCallback(async (code: string) => {
    try {
      const response = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();
      if (!data.ok) {
        return { ok: false, error: data.error ?? 'Código inválido.' };
      }
      setAppliedDiscount({ code: data.code, percentage: data.percentage });
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se pudo validar el código. Intenta nuevamente.' };
    }
  }, []);

  const removeDiscount = useCallback(() => setAppliedDiscount(null), []);

  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((sum, l) => sum + l.price * l.quantity, 0), [lines]);
  const discountAmount = useMemo(
    () => (appliedDiscount ? Math.round((subtotal * appliedDiscount.percentage) / 100) : 0),
    [subtotal, appliedDiscount]
  );
  const total = subtotal - discountAmount;

  const value: CartContextValue = {
    lines,
    isOpen,
    itemCount,
    subtotal,
    appliedDiscount,
    discountAmount,
    total,
    openCart,
    closeCart,
    addItem,
    updateQuantity,
    removeItem,
    applyDiscountCode,
    removeDiscount,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
