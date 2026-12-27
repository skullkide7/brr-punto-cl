import {
  fulfillPaidCheckout,
  getCheckout,
  isFulfilled,
  lockKey,
  requireRedis,
  saveCheckout,
  type Checkout,
} from './checkout';

/**
 * Pedidos pagados por transferencia directa a la cuenta del comercio (sin Flow).
 * El cliente sube el comprobante y un administrador confirma que el dinero llegó.
 */
const TRANSFERS_KEY = 'brr:direct-transfers';
const proofKey = (id: string) => `brr:transfer-proof:${id}`;
const PROOF_TTL_SECONDS = 60 * 60 * 24 * 180;
const MAX_UPLOADS = 5;

export async function registerTransfer(checkout: Checkout): Promise<void> {
  await requireRedis().zadd(TRANSFERS_KEY, { score: Date.now(), member: checkout.id });
}

export async function getTransfer(id: string): Promise<Checkout | null> {
  const checkout = await getCheckout(id);
  return checkout?.paymentMethod === 'transferencia_directa' ? checkout : null;
}

export async function listTransfers(): Promise<Checkout[]> {
  const redis = requireRedis();
  const ids = await redis.zrange<string[]>(TRANSFERS_KEY, 0, 199, { rev: true });
  if (ids.length === 0) return [];
  const found = await redis.mget<(Checkout | null)[]>(...ids.map((id) => `brr:checkout:${id}`));
  return found.filter((c): c is Checkout => c !== null);
}

type Result = { ok: true; checkout: Checkout } | { ok: false; error: string };

/** Evita que dos acciones simultáneas sobre un pedido se pisen (p. ej. confirmar dos veces). */
async function withLock(id: string, action: (checkout: Checkout) => Promise<Result>): Promise<Result> {
  const redis = requireRedis();
  if (!(await redis.set(lockKey(id), '1', { nx: true, ex: 60 }))) {
    return { ok: false, error: 'Este pedido se está procesando. Intenta en unos segundos.' };
  }
  try {
    const checkout = await getTransfer(id);
    if (!checkout) return { ok: false, error: 'Pedido no encontrado.' };
    return await action(checkout);
  } finally {
    await redis.del(lockKey(id));
  }
}

export function saveProof(id: string, jpeg: Buffer): Promise<Result> {
  return withLock(id, async (checkout) => {
    if (checkout.status !== 'pendiente') return { ok: false, error: 'Este pedido ya fue revisado.' };
    const uploads = checkout.proofUploads ?? 0;
    if (uploads >= MAX_UPLOADS) {
      return { ok: false, error: 'Ya subiste varios comprobantes. Escríbenos por WhatsApp para ayudarte.' };
    }
    await requireRedis().set(proofKey(id), jpeg.toString('base64'), { ex: PROOF_TTL_SECONDS });
    const updated: Checkout = { ...checkout, proofUploads: uploads + 1, proofAt: new Date().toISOString() };
    await saveCheckout(updated);
    return { ok: true, checkout: updated };
  });
}

export async function getProof(id: string): Promise<Buffer | null> {
  const data = await requireRedis().get<string>(proofKey(id));
  return data ? Buffer.from(data, 'base64') : null;
}

/**
 * El administrador vio el dinero en la cuenta: registra la venta, crea el despacho en L&G y
 * envía el correo al cliente. Antes de esto no se manda nada a L&G. Si algún paso falla,
 * volver a llamarla retoma solo lo que falta.
 */
export function confirmTransfer(id: string): Promise<Result> {
  return withLock(id, async (checkout) => {
    if (checkout.status === 'rechazado' || isFulfilled(checkout)) {
      return { ok: false, error: 'Este pedido ya fue revisado.' };
    }
    return { ok: true, checkout: await fulfillPaidCheckout(checkout, { emailAfterDispatch: true }) };
  });
}

export function rejectTransfer(id: string): Promise<Result> {
  return withLock(id, async (checkout) => {
    if (checkout.status !== 'pendiente') return { ok: false, error: 'Este pedido ya fue revisado.' };
    const rejected: Checkout = { ...checkout, status: 'rechazado' };
    await saveCheckout(rejected);
    return { ok: true, checkout: rejected };
  });
}
