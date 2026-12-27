import { NextRequest, NextResponse } from 'next/server';
import { attachFlowPayment, buildCheckout, type CheckoutRequest } from '@/lib/checkout';
import { createFlowPayment, flowConfigured } from '@/lib/flow';
import { getFlowMethodId, isPaymentMethod } from '@/lib/payment-methods';
import { getSiteUrl } from '@/lib/site-url';

const REQUIRED_ADDRESS_FIELDS = ['firstName', 'lastName', 'street', 'number', 'phone'] as const;

export async function POST(request: NextRequest) {
  if (!flowConfigured()) {
    return NextResponse.json({ ok: false, error: 'El pago no está disponible en este momento.' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as CheckoutRequest | null;
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const address = body?.address;
  if (
    !body ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof body.communeId !== 'number' ||
    !Array.isArray(body.items) ||
    !address ||
    REQUIRED_ADDRESS_FIELDS.some((f) => typeof address[f] !== 'string' || address[f].trim() === '')
  ) {
    return NextResponse.json({ ok: false, error: 'Revisa tu correo y tus datos de despacho.' }, { status: 400 });
  }

  const { paymentMethod } = body;
  if (!isPaymentMethod(paymentMethod)) {
    return NextResponse.json(
      { ok: false, error: 'Los medios de pago cambiaron. Recarga la página e intenta de nuevo.' },
      { status: 400 }
    );
  }

  const built = await buildCheckout({
    email,
    communeId: body.communeId,
    items: body.items,
    discountCode: body.discountCode ?? null,
    paymentMethod,
    address: {
      firstName: address.firstName,
      lastName: address.lastName,
      street: address.street,
      number: address.number,
      complement: address.complement ?? '',
      postalCode: address.postalCode ?? '',
      phone: address.phone,
    },
  }).catch((err: Error) => ({ ok: false as const, error: err.message }));
  if (!built.ok) {
    return NextResponse.json({ ok: false, error: built.error }, { status: 400 });
  }

  const { checkout } = built;
  const siteUrl = getSiteUrl(request);
  try {
    const payment = await createFlowPayment({
      commerceOrder: checkout.id,
      subject: `Pedido ${checkout.id} - BRR`,
      amount: checkout.total,
      email: checkout.email,
      paymentMethodId: getFlowMethodId(paymentMethod),
      urlConfirmation: `${siteUrl}/api/flow/confirm`,
      urlReturn: `${siteUrl}/api/flow/return`,
    });
    await attachFlowPayment(checkout.id, payment.token, payment.flowOrder);
    return NextResponse.json({ ok: true, url: payment.redirectUrl, pedido: checkout.id });
  } catch (err) {
    console.error('[flow] No se pudo crear el pago', checkout.id, err);
    if (err instanceof Error && /userEmail/i.test(err.message)) {
      return NextResponse.json(
        { ok: false, error: 'Flow no aceptó tu correo electrónico. Revisa que esté bien escrito.' },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: false, error: 'No se pudo iniciar el pago. Intenta nuevamente.' }, { status: 502 });
  }
}
