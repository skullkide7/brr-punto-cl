import { getZoneById } from './shipping-zones';

export type ShippingRate = {
  courierName: string;
  serviceName: string;
  /** Precio final en CLP, IVA incluido. */
  price: number;
  days: number;
};

export type ShippingAddress = {
  firstName: string;
  lastName: string;
  street: string;
  number: string;
  complement: string;
  postalCode: string;
  communeId: number;
  communeName: string;
  phone: string;
  email: string;
};

export type ShippingQuoteResult =
  | { ok: true; rates: ShippingRate[] }
  | { ok: false; error: string };

const IVA_RATE = 0.19;

function priceWithIva(priceNet: number): number {
  return Math.round(priceNet * (1 + IVA_RATE));
}

/**
 * L&G Solutions no tiene un endpoint de cotización: el precio de despacho
 * se calcula localmente a partir de las tarifas que entregó L&G/Delucco
 * (lib/shipping-zones.ts), agregando el 19% de IVA.
 */
export function quoteShipping(
  communeId: number,
  totalWeightKg: number,
  options?: { free?: boolean }
): ShippingQuoteResult {
  const zone = getZoneById(communeId);
  if (!zone) {
    return { ok: false, error: 'No tenemos tarifa de despacho para esa comuna.' };
  }

  const kgIndex = Math.min(Math.max(Math.ceil(totalWeightKg), 1), zone.pricesNet.length) - 1;
  const priceNet = zone.pricesNet[kgIndex];

  const rate: ShippingRate =
    zone.tipoEnvio === 'same_day'
      ? {
          courierName: 'BRR',
          serviceName: 'Despacho mismo día (Región Metropolitana)',
          price: priceWithIva(priceNet),
          days: 0,
        }
      : {
          courierName: 'BRR',
          serviceName: 'Despacho a regiones (día siguiente)',
          price: priceWithIva(priceNet),
          days: 1,
        };

  if (options?.free) {
    rate.price = 0;
    rate.serviceName = `${rate.serviceName} · prueba sin costo`;
  }

  return { ok: true, rates: [rate] };
}
