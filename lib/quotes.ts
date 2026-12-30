import { getRedis } from './redis';
import { getZoneById } from './shipping-zones';
import { quoteShipping } from './shipping';
import { saveClient } from './clients';

const IVA_RATE = 0.19;

export type QuoteVarietyId = 'bentonita' | 'premium' | 'tofu';

type VarietyInfo = {
  title: string;
  subtitle: string;
  sku: string;
  /** Código de barras EAN-13. Vacío si todavía no lo tenemos: se muestra "—" en la cotización. */
  ean: string;
  /** Precio mayorista neto (sin IVA) por bolsa de 6kg, solo para cotizaciones. */
  wholesaleUnitPriceNet: number;
};

/**
 * Precios exclusivos para cotizaciones mayoristas: no se derivan del precio de catálogo
 * (que es el precio al público del pack de 18kg) para que una futura alza en la página
 * no suba también el precio al por mayor, ni viceversa. Se fijan a mano acá.
 */
export const QUOTE_VARIETIES: Record<QuoteVarietyId, VarietyInfo> = {
  bentonita: {
    title: 'Bentonita Natural',
    subtitle: 'Bentonita natural · 6 kg',
    sku: 'BRR-BENT-06',
    ean: '0762083586061',
    wholesaleUnitPriceNet: 4193,
  },
  premium: {
    title: 'Bentonita Premium',
    subtitle: 'Bentonita sódica + carbón activado · 6 kg',
    sku: 'BRR-CARB-06',
    ean: '0762083586078',
    wholesaleUnitPriceNet: 5454,
  },
  tofu: {
    title: 'Tofu y Cassava',
    subtitle: 'Mezcla de tofu y cassava · 6 kg',
    sku: 'BRR-TOFU-06',
    ean: '', // Falta el código EAN-13 de esta variedad: agrégalo aquí cuando lo tengas.
    wholesaleUnitPriceNet: 8395,
  },
};

export function getWholesaleUnitPriceNet(varietyId: QuoteVarietyId): number {
  return QUOTE_VARIETIES[varietyId].wholesaleUnitPriceNet;
}

export type QuoteClient = {
  razonSocial: string;
  rut: string;
  giro: string;
  contacto: string;
  telefono: string;
  correo: string;
  direccion: string;
  comunaId: number;
  comunaName: string;
  region: string;
};

export type QuoteLine = {
  varietyId: QuoteVarietyId;
  title: string;
  subtitle: string;
  sku: string;
  ean: string;
  quantity: number;
  unitPriceNet: number;
  totalNet: number;
};

export type Quote = {
  number: number;
  createdAt: string;
  client: QuoteClient;
  lines: QuoteLine[];
  shipping: { label: string; net: number; tipoEnvio: 'same_day' | 'regional' };
  totals: { net: number; iva: number; total: number };
};

export type QuoteInput = {
  client: Omit<QuoteClient, 'comunaName' | 'region'>;
  items: { varietyId: QuoteVarietyId; quantity: number }[];
};

const QUOTES_KEY = 'brr:quotes';
const COUNTER_KEY = 'brr:quote-counter';
/** La última cotización emitida a mano (en PDF) fue la N.º 83: la primera de aquí en más es la 84. */
const LAST_MANUAL_QUOTE_NUMBER = 83;

function requireQuotesRedis() {
  const redis = getRedis();
  if (!redis) throw new Error('El almacenamiento de cotizaciones no está configurado en el servidor.');
  return redis;
}

async function nextQuoteNumber(): Promise<number> {
  const redis = requireQuotesRedis();
  await redis.setnx(COUNTER_KEY, LAST_MANUAL_QUOTE_NUMBER);
  return redis.incr(COUNTER_KEY);
}

export async function createQuote(input: QuoteInput): Promise<Quote> {
  const zone = getZoneById(input.client.comunaId);
  if (!zone) throw new Error('No tenemos tarifa de despacho para esa comuna.');

  const lines: QuoteLine[] = [];
  let weightKg = 0;
  let totalBags = 0;
  for (const item of input.items) {
    const quantity = Math.floor(Number(item.quantity));
    if (!Number.isFinite(quantity) || quantity <= 0) continue;
    const variety = QUOTE_VARIETIES[item.varietyId];
    if (!variety) continue;
    const unitPriceNet = getWholesaleUnitPriceNet(item.varietyId);
    lines.push({
      varietyId: item.varietyId,
      title: variety.title,
      subtitle: variety.subtitle,
      sku: variety.sku,
      ean: variety.ean,
      quantity,
      unitPriceNet,
      totalNet: unitPriceNet * quantity,
    });
    weightKg += 6 * quantity;
    totalBags += quantity;
  }
  if (lines.length === 0) throw new Error('Agrega al menos un producto con cantidad.');

  const shippingQuote = quoteShipping(input.client.comunaId, weightKg);
  if (!shippingQuote.ok) throw new Error(shippingQuote.error);
  const shippingGross = shippingQuote.rates[0].price;
  const shippingNet = Math.round(shippingGross / (1 + IVA_RATE));

  const net = lines.reduce((sum, l) => sum + l.totalNet, 0) + shippingNet;
  const iva = Math.round(net * IVA_RATE);
  const total = net + iva;

  const client = { ...input.client, comunaName: zone.comuna, region: zone.region };

  const number = await nextQuoteNumber();
  const quote: Quote = {
    number,
    createdAt: new Date().toISOString(),
    client,
    lines,
    shipping: {
      label: `Despacho a ${zone.comuna} de ${totalBags} bolsa${totalBags === 1 ? '' : 's'} por ${weightKg} kg`,
      net: shippingNet,
      tipoEnvio: zone.tipoEnvio,
    },
    totals: { net, iva, total },
  };

  await requireQuotesRedis().hset(QUOTES_KEY, { [String(number)]: quote });
  // Guarda o actualiza el cliente (identificado por su RUT) para que quede seleccionable en la próxima cotización.
  await saveClient(client);
  return quote;
}

export async function listQuotes(): Promise<Quote[]> {
  const redis = getRedis();
  if (!redis) return [];
  const all = await redis.hgetall<Record<string, Quote>>(QUOTES_KEY);
  if (!all) return [];
  return Object.values(all).sort((a, b) => b.number - a.number);
}

export async function getQuote(number: number): Promise<Quote | null> {
  const redis = getRedis();
  if (!redis) return null;
  const quote = await redis.hget<Quote>(QUOTES_KEY, String(number));
  return quote ?? null;
}

/**
 * Recalcula la etiqueta de despacho ("Despacho a <comuna> de N bolsas por M kg") de las
 * cotizaciones ya guardadas, para las que se crearon antes de que ese formato existiera.
 * No vuelve a cotizar el despacho (su precio no cambia): solo reescribe el texto, a partir
 * de las cantidades que ya tiene guardadas la propia cotización.
 */
export async function recalculateShippingLabels(): Promise<{ updated: number; total: number }> {
  const quotes = await listQuotes();
  const redis = requireQuotesRedis();
  let updated = 0;

  for (const quote of quotes) {
    const totalBags = quote.lines.reduce((sum, l) => sum + l.quantity, 0);
    const weightKg = totalBags * 6;
    const newLabel = `Despacho a ${quote.client.comunaName} de ${totalBags} bolsa${totalBags === 1 ? '' : 's'} por ${weightKg} kg`;
    if (quote.shipping.label === newLabel) continue;

    await redis.hset(QUOTES_KEY, {
      [String(quote.number)]: { ...quote, shipping: { ...quote.shipping, label: newLabel } },
    });
    updated += 1;
  }

  return { updated, total: quotes.length };
}
