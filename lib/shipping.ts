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
 * Sobre 3 bolsas de 6kg (18kg) un pedido a una comuna de despacho mismo día (RM)
 * deja de cotizarse con la tarifa plana por comuna y pasa a una tarifa única por
 * peso, igual para las 46 comunas: 20-60kg, 60-100kg y sobre 100kg.
 */
const BULK_SAME_DAY_THRESHOLD_KG = 18;
const BULK_SAME_DAY_TIERS: { maxKg: number; priceNet: number }[] = [
  { maxKg: 60, priceNet: 3500 },
  { maxKg: 100, priceNet: 3900 },
  { maxKg: Infinity, priceNet: 5000 },
];

function bulkSameDayPriceNet(totalWeightKg: number): number {
  const tier = BULK_SAME_DAY_TIERS.find((t) => totalWeightKg <= t.maxKg);
  return (tier ?? BULK_SAME_DAY_TIERS[BULK_SAME_DAY_TIERS.length - 1]).priceNet;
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

  const isBulkSameDay = zone.tipoEnvio === 'same_day' && totalWeightKg > BULK_SAME_DAY_THRESHOLD_KG;

  let priceNet: number;
  if (isBulkSameDay) {
    priceNet = bulkSameDayPriceNet(totalWeightKg);
  } else {
    const kgIndex = Math.min(Math.max(Math.ceil(totalWeightKg), 1), zone.pricesNet.length) - 1;
    priceNet = zone.pricesNet[kgIndex];
  }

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
