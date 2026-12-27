import type { CheckoutRequest } from './checkout';

const REQUIRED_ADDRESS_FIELDS = ['firstName', 'lastName', 'street', 'number', 'phone'] as const;

/** Valida lo que manda el formulario del checkout. null si faltan datos de contacto o despacho. */
export function parseCheckoutRequest(data: unknown): Omit<CheckoutRequest, 'paymentMethod'> | null {
  const body = data as Partial<CheckoutRequest> | null;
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
    return null;
  }
  return {
    email,
    communeId: body.communeId,
    items: body.items,
    discountCode: body.discountCode ?? null,
    address: {
      firstName: address.firstName,
      lastName: address.lastName,
      street: address.street,
      number: address.number,
      complement: address.complement ?? '',
      postalCode: address.postalCode ?? '',
      phone: address.phone,
    },
  };
}
