import { randomBytes } from 'crypto';
import { getRedis } from './redis';
import { getProductByHandle, getProductWeightKg, isTestOnlyCart } from './products';
import { getDiscountCode } from './discounts';
import { quoteShipping } from './shipping';
import { getZoneById } from './shipping-zones';
import { recordOrder } from './orders';
import { saleDetailFromCheckout, saveSaleDetail } from './sale-details';
import { createLgOrder } from './lg-client';
import { getSurcharge, type PaymentMethod } from './payment-methods';
import { FLOW_STATUS, getFlowPaymentStatus } from './flow';
import { emailConfigured, sendOrderConfirmation } from './email';

export type CheckoutAddress = {
  firstName: string;
  lastName: string;
  street: string;
  number: string;
  complement: string;
  postalCode: string;
  phone: string;
};

export type CheckoutLine = { handle: string; title: string; quantity: number; price: number };

/** Medios de Flow, más la transferencia directa a la cuenta del comercio (sin Flow ni recargo). */
export type CheckoutPaymentMethod = PaymentMethod | 'transferencia_directa';

export type CheckoutStatus = 'pendiente' | 'pagado' | 'rechazado' | 'anulado';

export type Checkout = {
  id: string;
  createdAt: string;
  status: CheckoutStatus;
  email: string;
  address: CheckoutAddress;
  communeId: number;
  comuna: string;
  region: string;
  tipoEnvio: 'same_day' | 'regional';
  lines: CheckoutLine[];
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shipping: number;
  /** Medio elegido en brr.cl y su recargo (IVA incluido, ya sumado en total). Faltan en pedidos antiguos. */
  paymentMethod?: CheckoutPaymentMethod;
  surcharge?: number;
  /** Solo transferencia directa: último comprobante subido y cuántas veces se ha subido. */
  proofAt?: string;
  proofUploads?: number;
  total: number;
  weightKg: number;
  flowToken?: string;
  flowOrder?: number;
  paidAt?: string;
  /** true cuando ya se guardó en el registro de ventas (brr:orders). */
  recorded?: boolean;
  lg?: { codigoSeguimiento: string; urlSeguimiento: string; urlEtiquetaPdf: string; prueba?: boolean };
  lgError?: string;
  /** Pedido solo con el producto de prueba: no se crea despacho en L&G (sería un retiro real sin nada que llevar). */
  lgSkipped?: boolean;
  /** true cuando ya se envió el correo de confirmación al cliente. */
  emailSent?: boolean;
  emailError?: string;
};

const key = (id: string) => `brr:checkout:${id}`;
export const lockKey = (id: string) => `brr:checkout-lock:${id}`;
const TTL_SECONDS = 60 * 60 * 24 * 180;

export function requireRedis() {
  const redis = getRedis();
  if (!redis) throw new Error('El almacenamiento de pedidos (Redis) no está configurado en el servidor.');
  return redis;
}

export async function getCheckout(id: string): Promise<Checkout | null> {
  const redis = getRedis();
  if (!redis) return null;
  return (await redis.get<Checkout>(key(id))) ?? null;
}

export async function saveCheckout(checkout: Checkout) {
  await requireRedis().set(key(checkout.id), checkout, { ex: TTL_SECONDS });
}

export type CheckoutRequest = {
  email: string;
  communeId: number;
  address: CheckoutAddress;
  items: { handle: string; quantity: number }[];
  discountCode?: string | null;
  paymentMethod: CheckoutPaymentMethod;
};

/**
 * Arma el pedido con precios, descuento y envío calculados en el servidor
 * (nunca se confía en los montos que manda el navegador) y lo guarda como pendiente.
 */
export async function buildCheckout(
  req: CheckoutRequest
): Promise<{ ok: true; checkout: Checkout } | { ok: false; error: string }> {
  const zone = getZoneById(req.communeId);
  if (!zone) return { ok: false, error: 'No despachamos a esa comuna.' };

  const lines: CheckoutLine[] = [];
  let weightKg = 0;
  for (const item of req.items) {
    const product = getProductByHandle(item.handle);
    const quantity = Math.floor(Number(item.quantity));
    if (!product || !Number.isFinite(quantity) || quantity <= 0) continue;
    lines.push({ handle: product.handle, title: product.title, quantity, price: product.price });
    weightKg += getProductWeightKg(product) * quantity;
  }
  if (lines.length === 0) return { ok: false, error: 'El carrito está vacío.' };

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  let discountCode: string | null = null;
  let discountAmount = 0;
  if (req.discountCode) {
    const discount = await getDiscountCode(req.discountCode);
    if (!discount) return { ok: false, error: 'El código de descuento ya no es válido. Quítalo e intenta de nuevo.' };
    discountCode = discount.code;
    discountAmount = Math.round((subtotal * discount.percentage) / 100);
  }

  const quote = quoteShipping(req.communeId, weightKg, { free: isTestOnlyCart(lines.map((l) => l.handle)) });
  if (!quote.ok || quote.rates.length === 0) return { ok: false, error: 'No se pudo calcular el envío.' };
  const shipping = quote.rates[0].price;

  const baseTotal = subtotal - discountAmount + shipping;
  const surcharge = req.paymentMethod === 'transferencia_directa' ? 0 : getSurcharge(req.paymentMethod, baseTotal);

  const a = req.address;
  const checkout: Checkout = {
    id: `BRR-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`,
    createdAt: new Date().toISOString(),
    status: 'pendiente',
    email: req.email.trim().toLowerCase(),
    address: {
      firstName: a.firstName.trim(),
      lastName: a.lastName.trim(),
      street: a.street.trim(),
      number: a.number.trim(),
      complement: a.complement.trim(),
      postalCode: a.postalCode.trim(),
      phone: a.phone.trim(),
    },
    communeId: zone.id,
    comuna: zone.comuna,
    region: zone.region,
    tipoEnvio: zone.tipoEnvio,
    lines,
    subtotal,
    discountCode,
    discountAmount,
    shipping,
    paymentMethod: req.paymentMethod,
    surcharge,
    total: baseTotal + surcharge,
    weightKg,
  };
  await saveCheckout(checkout);
  return { ok: true, checkout };
}

export async function attachFlowPayment(id: string, flowToken: string, flowOrder: number) {
  const checkout = await getCheckout(id);
  if (!checkout) return;
  await saveCheckout({ ...checkout, flowToken, flowOrder });
}

/**
 * Consulta a Flow el estado del pago y, si está pagado, registra la venta y
 * crea el despacho en L&G. Es seguro llamarla varias veces (aviso de Flow y
 * retorno del cliente llegan casi juntos): cada paso se hace una sola vez.
 */
export async function syncCheckoutWithFlow(token: string): Promise<Checkout | null> {
  const payment = await getFlowPaymentStatus(token);
  const checkout = await getCheckout(payment.commerceOrder);
  if (!checkout) {
    console.error('[flow] Pago para un pedido desconocido', payment.commerceOrder);
    return null;
  }

  if (payment.status !== FLOW_STATUS.PAID) {
    if (checkout.status === 'pendiente') {
      const status: CheckoutStatus =
        payment.status === FLOW_STATUS.REJECTED ? 'rechazado' : payment.status === FLOW_STATUS.CANCELED ? 'anulado' : 'pendiente';
      if (status !== 'pendiente') await saveCheckout({ ...checkout, status });
      return { ...checkout, status };
    }
    return checkout;
  }

  if (Math.round(Number(payment.amount)) !== checkout.total) {
    console.error('[flow] Monto pagado no coincide', checkout.id, payment.amount, checkout.total);
    return checkout;
  }

  if (isFulfilled(checkout)) return checkout;

  // Evita que dos llamadas simultáneas registren la venta dos veces.
  const redis = requireRedis();
  const gotLock = await redis.set(lockKey(checkout.id), '1', { nx: true, ex: 60 });
  if (!gotLock) return checkout;

  try {
    return await fulfillPaidCheckout((await getCheckout(checkout.id)) ?? checkout);
  } finally {
    await redis.del(lockKey(checkout.id));
  }
}

/** true cuando ya no queda nada por hacer: venta registrada, despacho creado y correo enviado. */
export function isFulfilled(checkout: Checkout): boolean {
  return Boolean(
    checkout.recorded && (checkout.lg || checkout.lgSkipped) && (checkout.emailSent || !emailConfigured())
  );
}

/**
 * Registra la venta, crea el despacho en L&G y envía el correo de confirmación. Solo debe
 * llamarse con el pago ya confirmado (por Flow o por un administrador) y con el candado del
 * pedido tomado. Se puede repetir: cada paso se hace una sola vez.
 */
export async function fulfillPaidCheckout(
  checkout: Checkout,
  options: { /** No envía el correo mientras el despacho no exista. */ emailAfterDispatch?: boolean } = {}
): Promise<Checkout> {
  let current: Checkout = { ...checkout, status: 'pagado', paidAt: checkout.paidAt ?? new Date().toISOString() };

  if (!current.recorded) {
    const order = await recordOrder({
      checkoutId: current.id,
      customerEmail: current.email,
      lines: current.lines.map((l) => ({ handle: l.handle, title: l.title, quantity: l.quantity, price: l.price })),
      subtotal: current.subtotal,
      discountCode: current.discountCode,
      discountAmount: current.discountAmount,
      shipping: current.shipping,
      ...(current.surcharge ? { surcharge: current.surcharge } : {}),
      total: current.total,
    });
    current = { ...current, recorded: true };
    await saveCheckout(current);
    // Si falla, el reporte lo recupera después desde el checkout: no debe frenar el despacho.
    await saveSaleDetail(order.id, saleDetailFromCheckout(current)).catch((err) =>
      console.error('[ventas] No se pudo guardar el detalle', current.id, err)
    );
  }

  if (!current.lg && !current.lgSkipped && isTestOnlyCart(current.lines.map((l) => l.handle))) {
    current = { ...current, lgSkipped: true };
    await saveCheckout(current);
  }

  if (!current.lg && !current.lgSkipped) {
    const a = current.address;
    const result = await createLgOrder({
      referencia: current.id,
      destinatario: { nombre: `${a.firstName} ${a.lastName}`.trim(), telefono: a.phone, email: current.email },
      direccion: {
        calle: a.street,
        numero: a.number,
        depto: a.complement || undefined,
        comuna: current.comuna,
        region: current.region,
      },
      bultos: current.lines.reduce((sum, l) => sum + l.quantity, 0),
      peso_kg: current.weightKg,
      items: current.lines.map((l) => ({ sku: l.handle, descripcion: l.title, cantidad: l.quantity })),
      tipo_envio: current.tipoEnvio,
    }).catch((err: Error) => ({ ok: false as const, status: 0, error: err.message, detalles: undefined }));
    if (result.ok) {
      current = {
        ...current,
        lg: {
          codigoSeguimiento: result.order.codigo_seguimiento,
          urlSeguimiento: result.order.url_seguimiento,
          urlEtiquetaPdf: result.order.url_etiqueta_pdf,
          prueba: result.order.prueba,
        },
        lgError: undefined,
      };
    } else {
      console.error('[lg] No se pudo crear el despacho', current.id, result);
      current = { ...current, lgError: [result.error, ...(result.detalles ?? [])].join(' · ') };
    }
    await saveCheckout(current);
  }

  // Va después de L&G para incluir el enlace de seguimiento en el correo.
  const waitForDispatch = options.emailAfterDispatch && !current.lg && !current.lgSkipped;
  if (!current.emailSent && emailConfigured() && !waitForDispatch) {
    const sent = await sendOrderConfirmation(current).catch((err: Error) => ({ ok: false, error: err.message }));
    if (sent.ok) {
      current = { ...current, emailSent: true, emailError: undefined };
    } else {
      console.error('[email] No se pudo enviar la confirmación', current.id, sent.error);
      current = { ...current, emailError: sent.error };
    }
    await saveCheckout(current);
  }
  return current;
}
