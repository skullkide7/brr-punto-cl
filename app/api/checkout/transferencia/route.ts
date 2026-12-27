import { NextRequest, NextResponse } from 'next/server';
import { buildCheckout } from '@/lib/checkout';
import { parseCheckoutRequest } from '@/lib/checkout-request';
import { getTransfer, registerTransfer } from '@/lib/direct-transfers';

export const dynamic = 'force-dynamic';

/** Crea un pedido que se paga transfiriendo directo a la cuenta del comercio, sin recargo. */
export async function POST(request: NextRequest) {
  const parsed = parseCheckoutRequest(await request.json().catch(() => null));
  if (!parsed) {
    return NextResponse.json({ ok: false, error: 'Revisa tu correo y tus datos de despacho.' }, { status: 400 });
  }
  try {
    const built = await buildCheckout({ ...parsed, paymentMethod: 'transferencia_directa' });
    if (!built.ok) return NextResponse.json({ ok: false, error: built.error }, { status: 400 });
    await registerTransfer(built.checkout);
    return NextResponse.json({ ok: true, url: `/checkout/transferencia?pedido=${built.checkout.id}` });
  } catch (err) {
    console.error('[transferencia] No se pudo crear el pedido', err);
    return NextResponse.json({ ok: false, error: 'No se pudo crear tu pedido. Intenta nuevamente.' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const checkout = await getTransfer(request.nextUrl.searchParams.get('pedido') ?? '');
  if (!checkout) return NextResponse.json({ ok: false, error: 'No encontramos tu pedido.' }, { status: 404 });
  return NextResponse.json({
    ok: true,
    pedido: checkout.id,
    status: checkout.status,
    total: checkout.total,
    seguimiento: checkout.lg?.urlSeguimiento ?? null,
    hasProof: Boolean(checkout.proofAt),
  });
}
