import { createHmac } from 'crypto';

/**
 * Integración con Flow (www.flow.cl). Flow muestra su propia página de pago
 * (Webpay, transferencia, etc.): los datos de la tarjeta nunca pasan por brr.cl.
 *
 * Variables de entorno:
 *   FLOW_API_KEY, FLOW_SECRET_KEY  — credenciales de la cuenta Flow de BRR.
 *   FLOW_ENV=production            — cobra de verdad. Cualquier otro valor usa sandbox.flow.cl.
 *
 * Docs: https://developers.flow.cl/api
 */

const SANDBOX_BASE = 'https://sandbox.flow.cl/api';
const PRODUCTION_BASE = 'https://www.flow.cl/api';

export const FLOW_STATUS = { PENDING: 1, PAID: 2, REJECTED: 3, CANCELED: 4 } as const;

export function flowConfigured(): boolean {
  return Boolean(process.env.FLOW_API_KEY && process.env.FLOW_SECRET_KEY);
}

function baseUrl(): string {
  return process.env.FLOW_ENV === 'production' ? PRODUCTION_BASE : SANDBOX_BASE;
}

/** Firma de Flow: parámetros ordenados por nombre, "nombrevalor" concatenados, HMAC-SHA256 con el secretKey. */
function sign(params: Record<string, string>): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}${params[k]}`)
    .join('');
  return createHmac('sha256', process.env.FLOW_SECRET_KEY as string).update(toSign).digest('hex');
}

async function flowRequest<T>(method: 'GET' | 'POST', path: string, params: Record<string, string | number>) {
  const apiKey = process.env.FLOW_API_KEY;
  if (!apiKey || !process.env.FLOW_SECRET_KEY) {
    throw new Error('Flow no está configurado (FLOW_API_KEY / FLOW_SECRET_KEY).');
  }
  const all: Record<string, string> = { apiKey };
  for (const [k, v] of Object.entries(params)) all[k] = String(v);
  all.s = sign(all);

  const url = new URL(`${baseUrl()}${path}`);
  let response: Response;
  if (method === 'GET') {
    for (const [k, v] of Object.entries(all)) url.searchParams.set(k, v);
    response = await fetch(url, { cache: 'no-store' });
  } else {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(all),
      cache: 'no-store',
    });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message ?? `Flow respondió ${response.status}`);
  }
  return data as T;
}

export async function createFlowPayment(input: {
  commerceOrder: string;
  subject: string;
  amount: number;
  email: string;
  /** Identificador del medio en Flow (ver lib/payment-methods.ts). */
  paymentMethodId: number;
  urlConfirmation: string;
  urlReturn: string;
}): Promise<{ redirectUrl: string; token: string; flowOrder: number }> {
  const data = await flowRequest<{ url: string; token: string; flowOrder: number }>('POST', '/payment/create', {
    commerceOrder: input.commerceOrder,
    subject: input.subject,
    currency: 'CLP',
    amount: input.amount,
    email: input.email,
    paymentMethod: input.paymentMethodId,
    urlConfirmation: input.urlConfirmation,
    urlReturn: input.urlReturn,
  });
  return { redirectUrl: `${data.url}?token=${data.token}`, token: data.token, flowOrder: data.flowOrder };
}

export type FlowPaymentStatus = {
  flowOrder: number;
  commerceOrder: string;
  status: number;
  amount: number;
  currency: string;
  payer: string;
};

/** Estado real del pago, consultado a Flow. Nunca confiar solo en el aviso: este solo trae el token. */
export async function getFlowPaymentStatus(token: string): Promise<FlowPaymentStatus> {
  return flowRequest<FlowPaymentStatus>('GET', '/payment/getStatus', { token });
}

export type FlowPaymentFees = {
  /** Comisión neta de Flow (sin IVA). */
  fee: number;
  /** IVA de la comisión. */
  feeTax: number;
  /** Lo que Flow deposita: monto - comisión - IVA de la comisión. */
  balance: number;
  media: string | null;
  mediaType: string | null;
  transferDate: string | null;
};

/** Comisión cobrada por Flow en un pago. null si Flow todavía no la informa. */
export async function getFlowPaymentFees(flowOrder: number): Promise<FlowPaymentFees | null> {
  const data = await flowRequest<{ paymentData?: Record<string, string | number | null> }>(
    'GET',
    '/payment/getStatusByFlowOrderExtended',
    { flowOrder }
  );
  const p = data.paymentData;
  // Flow manda algunos montos como texto ("11.00").
  if (!p || p.fee == null || p.balance == null) return null;
  const text = (v: string | number | null | undefined) => (v == null || v === '' ? null : String(v));
  return {
    fee: Math.round(Number(p.fee)),
    feeTax: Math.round(Number(p.taxes ?? 0)),
    balance: Math.round(Number(p.balance)),
    media: text(p.media),
    mediaType: text(p.mediaType),
    transferDate: text(p.transferDate),
  };
}
