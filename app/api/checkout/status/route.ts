import { NextRequest, NextResponse } from 'next/server';
import { getCheckout } from '@/lib/checkout';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const pedido = request.nextUrl.searchParams.get('pedido');
  if (!pedido) return NextResponse.json({ ok: false, error: 'Falta el pedido.' }, { status: 400 });
  const checkout = await getCheckout(pedido);
  if (!checkout) return NextResponse.json({ ok: false, error: 'Pedido no encontrado.' }, { status: 404 });
  return NextResponse.json({
    ok: true,
    pedido: checkout.id,
    status: checkout.status,
    total: checkout.total,
    lines: checkout.lines.map((l) => ({ title: l.title, quantity: l.quantity })),
    seguimiento: checkout.lg?.urlSeguimiento ?? null,
  });
}
