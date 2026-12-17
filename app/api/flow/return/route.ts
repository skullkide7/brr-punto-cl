import { NextRequest, NextResponse } from 'next/server';
import { syncCheckoutWithFlow } from '@/lib/checkout';
import { getSiteUrl } from '@/lib/site-url';

/**
 * Flow devuelve al cliente aquí (urlReturn) con un POST que trae el token.
 * Se sincroniza el estado (por si el aviso de confirmación aún no llega) y se
 * redirige a la página de resultado.
 */
async function handle(request: NextRequest, token: string | null) {
  const siteUrl = getSiteUrl(request);
  let pedido = '';
  if (token) {
    try {
      const checkout = await syncCheckoutWithFlow(token);
      pedido = checkout?.id ?? '';
    } catch (err) {
      console.error('[flow] Error al volver de Flow', err);
    }
  }
  const target = pedido ? `${siteUrl}/checkout/resultado?pedido=${encodeURIComponent(pedido)}` : `${siteUrl}/checkout/resultado`;
  return NextResponse.redirect(target, 303);
}

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const token = form?.get('token');
  return handle(request, typeof token === 'string' ? token : null);
}

export async function GET(request: NextRequest) {
  return handle(request, request.nextUrl.searchParams.get('token'));
}
