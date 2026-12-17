import { NextRequest, NextResponse } from 'next/server';
import { syncCheckoutWithFlow } from '@/lib/checkout';

/** Aviso servidor a servidor de Flow (urlConfirmation): llega un POST con el token del pago. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const token = form?.get('token');
  if (typeof token !== 'string' || !token) {
    return NextResponse.json({ ok: false, error: 'Falta el token.' }, { status: 400 });
  }
  try {
    await syncCheckoutWithFlow(token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[flow] Error procesando la confirmación', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
