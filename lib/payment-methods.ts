import { formatCLP } from './format';

/** Medios de pago que el cliente elige en brr.cl; cada uno lleva directo a ese medio en Flow. */
export type PaymentMethod = 'tarjeta' | 'transferencia' | 'onepay';

const IVA = 1.19;

type MethodConfig = {
  /** Columna Id en flow.cl → Medios de pago. */
  flowId: number;
  /** Como se nombra en los textos: "Pagar con ...". */
  name: string;
  /** Tarifa neta de Flow (abono al tercer día hábil): comisión y costo fijo. */
  rate: number;
  fixed: number;
};

/**
 * Si una tarifa cambia en flow.cl hay que actualizarla aquí: de esto sale el recargo
 * que se avisa y se cobra al cliente.
 */
const METHODS: Record<PaymentMethod, MethodConfig> = {
  tarjeta: { flowId: 1, name: 'tarjeta', rate: 0.0289, fixed: 0 }, // Webpay
  transferencia: { flowId: 22, name: 'transferencia', rate: 0.0099, fixed: 100 }, // Khipu
  onepay: { flowId: 5, name: 'Onepay', rate: 0.0289, fixed: 0 },
};

export const paymentMethods = Object.keys(METHODS) as PaymentMethod[];

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return paymentMethods.includes(value as PaymentMethod);
}

export function getPaymentMethodName(method: PaymentMethod): string {
  return METHODS[method].name;
}

export function getFlowMethodId(method: PaymentMethod): number {
  return METHODS[method].flowId;
}

/** Lo que descuenta Flow de un pago, IVA incluido. Flow redondea la comisión y su IVA por separado. */
export function getFlowCost(method: PaymentMethod, amountPaid: number): number {
  const { rate, fixed } = METHODS[method];
  const fee = amountPaid * rate + fixed;
  return Math.round(fee) + Math.round(fee * (IVA - 1));
}

/**
 * Recargo en pesos, IVA incluido, sobre el total del pedido (productos - descuento + envío).
 * Flow también cobra comisión sobre el recargo, así que se calcula para que, descontado
 * todo, el comercio reciba el total del pedido completo.
 */
export function getSurcharge(method: PaymentMethod, baseTotal: number): number {
  const { rate, fixed } = METHODS[method];
  let surcharge = Math.floor(((baseTotal * rate + fixed) * IVA) / (1 - rate * IVA));
  while (surcharge < getFlowCost(method, baseTotal + surcharge)) surcharge += 1; // redondeos
  return surcharge;
}

/** Recargo como se le explica al cliente: "3,56%" o "1,19% + $120". El monto exacto se muestra al lado. */
export function describeSurcharge(method: PaymentMethod): string {
  const { rate, fixed } = METHODS[method];
  const grossUp = IVA / (1 - rate * IVA);
  const percent = (rate * grossUp * 100).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return fixed > 0 ? `${percent}% + ${formatCLP(Math.round(fixed * grossUp))}` : `${percent}%`;
}
