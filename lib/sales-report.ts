import { allProducts, DEMO_PRODUCT } from './products';
import type { Order } from './orders';
import type { SaleDetail } from './sale-details';

export const IVA_RATE = 0.19;

/** Una fila por producto vendido, más una por el despacho y otra por el recargo de medio de pago de cada pedido. */
export type SaleRow = {
  orderId: string;
  pedido: string | null;
  /** ISO, hora UTC. */
  date: string;
  /** Día en Chile, AAAA-MM-DD, para filtrar. */
  day: string;
  kind: 'producto' | 'despacho' | 'recargo';
  /** Pedido de prueba (producto demo): no es una venta real. */
  test: boolean;
  handle: string | null;
  sku: string;
  title: string;
  quantity: number;
  /** Pagado por el cliente, IVA incluido y con el descuento ya restado. */
  paid: number;
  net: number;
  iva: number;
  /** Parte de la comisión de Flow que corresponde a esta fila. null si aún no se conoce. */
  fee: number | null;
  feeTax: number | null;
  paymentType: string | null;
  discountCode: string | null;
  customerName: string | null;
  customerEmail: string | null;
  comuna: string | null;
  region: string | null;
};

export type Variety = { handle: string; sku: string; title: string };

export const varieties: Variety[] = allProducts.map(({ handle, sku, title }) => ({ handle, sku, title }));

const knownProducts = [...allProducts, DEMO_PRODUCT];

/** Reparte un monto entero según los pesos, de modo que las partes sumen exactamente el total. */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map((_, i) => (i === 0 ? total : 0));
  let used = 0;
  let accumulated = 0;
  return weights.map((w) => {
    accumulated += w;
    const upTo = Math.round((total * accumulated) / sum);
    const part = upTo - used;
    used = upTo;
    return part;
  });
}

export function splitIva(gross: number): { net: number; iva: number } {
  const net = Math.round(gross / (1 + IVA_RATE));
  return { net, iva: gross - net };
}

// sv-SE entrega AAAA-MM-DD.
const chileDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' });

const MEDIA_TYPES: Record<string, string> = {
  credit: 'Crédito',
  'crédito': 'Crédito',
  debit: 'Débito',
  'débito': 'Débito',
  prepaid: 'Prepago',
  prepago: 'Prepago',
};

function paymentType(detail: SaleDetail | undefined): string | null {
  const fees = detail?.fees;
  if (!fees) return null;
  const type = fees.mediaType ? MEDIA_TYPES[fees.mediaType.toLowerCase()] ?? fees.mediaType : null;
  return [fees.media, type].filter(Boolean).join(' · ') || null;
}

export function buildSaleRows(order: Order, detail: SaleDetail | undefined): SaleRow[] {
  const products = order.lines.map((line) =>
    knownProducts.find((p) => (line.handle ? p.handle === line.handle : p.title === line.title))
  );
  const gross = order.lines.map((l) => l.price * l.quantity);
  const discounts = allocate(order.discountAmount, gross);
  const paid = gross.map((g, i) => g - discounts[i]);
  const extras: { kind: 'despacho' | 'recargo'; sku: string; title: string }[] = [];
  if (order.shipping > 0) {
    paid.push(order.shipping);
    extras.push({ kind: 'despacho', sku: 'DESPACHO', title: 'Despacho' });
  }
  if (order.surcharge) {
    paid.push(order.surcharge);
    extras.push({ kind: 'recargo', sku: 'RECARGO', title: 'Recargo por medio de pago' });
  }

  const fees = detail?.fees ?? null;
  const fee = fees && allocate(fees.fee, paid);
  const feeTax = fees && allocate(fees.feeTax, paid);
  const testOrder = products.length > 0 && products.every((p) => p?.handle === DEMO_PRODUCT.handle);

  return paid.map((amount, i) => {
    const line = order.lines[i]; // undefined en las filas de despacho y recargo
    const extra = extras[i - order.lines.length];
    const product = products[i];
    return {
      orderId: order.id,
      pedido: order.checkoutId ?? detail?.checkoutId ?? null,
      date: order.createdAt,
      day: chileDay.format(new Date(order.createdAt)),
      kind: line ? 'producto' : extra.kind,
      test: testOrder || product?.handle === DEMO_PRODUCT.handle,
      handle: product?.handle ?? line?.handle ?? null,
      sku: line ? product?.sku ?? '—' : extra.sku,
      title: line ? line.title : extra.title,
      quantity: line ? line.quantity : 1,
      paid: amount,
      ...splitIva(amount),
      fee: fee ? fee[i] : null,
      feeTax: feeTax ? feeTax[i] : null,
      paymentType: paymentType(detail),
      discountCode: order.discountCode,
      customerName: detail?.customerName ?? null,
      customerEmail: order.customerEmail,
      comuna: detail?.comuna ?? null,
      region: detail?.region ?? null,
    };
  });
}
