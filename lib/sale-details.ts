import { getRedis } from './redis';
import type { Checkout } from './checkout';
import type { Order } from './orders';
import type { FlowPaymentFees } from './flow';

/**
 * Datos de cada venta que solo ve el administrador (destino y comisión de Flow).
 * Van aparte de brr:orders porque esas ventas también se muestran al cliente, y sin
 * vencimiento, porque los checkouts se borran a los 180 días.
 */
export type SaleDetail = {
  checkoutId: string | null;
  customerName: string | null;
  comuna: string | null;
  region: string | null;
  flowOrder: number | null;
  fees: FlowPaymentFees | null;
};

const DETAILS_KEY = 'brr:sale-details';

export function saleDetailFromCheckout(c: Checkout): SaleDetail {
  return {
    checkoutId: c.id,
    customerName: `${c.address.firstName} ${c.address.lastName}`.trim(),
    comuna: c.comuna,
    region: c.region,
    flowOrder: c.flowOrder ?? null,
    // La transferencia directa no pasa por Flow: no tiene comisión.
    fees:
      c.paymentMethod === 'transferencia_directa'
        ? { fee: 0, feeTax: 0, balance: c.total, media: 'Transferencia directa', mediaType: null, transferDate: null }
        : null,
  };
}

export async function saveSaleDetail(orderId: string, detail: SaleDetail): Promise<void> {
  await getRedis()?.hset(DETAILS_KEY, { [orderId]: detail });
}

export async function getSaleDetails(): Promise<Record<string, SaleDetail>> {
  return (await getRedis()?.hgetall<Record<string, SaleDetail>>(DETAILS_KEY)) ?? {};
}

/** Todos los checkouts pagados que siguen guardados. Solo se usa para completar ventas sin detalle. */
export async function listPaidCheckouts(): Promise<Checkout[]> {
  const redis = getRedis();
  if (!redis) return [];
  const paid: Checkout[] = [];
  let cursor = '0';
  do {
    const [next, keys] = await redis.scan(cursor, { match: 'brr:checkout:*', count: 500 });
    cursor = String(next);
    if (keys.length > 0) {
      const found = await redis.mget<(Checkout | null)[]>(...keys);
      paid.push(...found.filter((c): c is Checkout => c?.status === 'pagado'));
    }
  } while (cursor !== '0');
  return paid;
}

const MATCH_WINDOW_MS = 2 * 60 * 1000;

/**
 * Checkout que originó una venta. Las ventas antiguas no guardaban el número de pedido:
 * se reconocen por correo, total y hora de pago (la venta se registra segundos después).
 */
export function findCheckoutForOrder(order: Order, checkouts: Checkout[]): Checkout | null {
  if (order.checkoutId) return checkouts.find((c) => c.id === order.checkoutId) ?? null;
  const soldAt = Date.parse(order.createdAt);
  const candidates = checkouts.filter(
    (c) =>
      c.email === order.customerEmail &&
      c.total === order.total &&
      c.paidAt &&
      Math.abs(soldAt - Date.parse(c.paidAt)) <= MATCH_WINDOW_MS
  );
  // Si hay más de uno posible, es mejor no mostrar nada que mostrar el destino equivocado.
  return candidates.length === 1 ? candidates[0] : null;
}
