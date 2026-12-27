import { getPaymentMethodName, isPaymentMethod } from './payment-methods';
import type { Checkout } from './checkout';
import { getProductByHandle } from './products';

/**
 * Correos transaccionales vía Resend (https://resend.com).
 * Variables de entorno:
 *   RESEND_API_KEY  — llave de la cuenta Resend donde está verificado delucco.cl.
 *   EMAIL_FROM      — opcional, por defecto "BRR <contacto@delucco.cl>".
 *   SITE_URL        — para las imágenes y enlaces del correo.
 */

const DEFAULT_FROM = 'BRR <contacto@delucco.cl>';
const REPLY_TO = 'contacto@delucco.cl';

// Colores de la marca (tailwind.config.ts).
const C = {
  cream: '#FAF4EC',
  green: '#3A5238',
  sage: '#6D8B6A',
  tan: '#DCC2A0',
  white: '#FFFFFF',
};

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function siteUrl(): string {
  return (process.env.SITE_URL ?? 'https://www.brr.cl').replace(/\/$/, '');
}

function clp(n: number): string {
  return '$' + Math.round(n).toLocaleString('es-CL');
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function absolute(src: string): string {
  return src.startsWith('http') ? src : `${siteUrl()}${src.startsWith('/') ? '' : '/'}${src}`;
}

export function orderConfirmationHtml(order: Checkout): string {
  const base = siteUrl();
  const a = order.address;
  const font = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;";

  const rows = order.lines
    .map((l) => {
      const img = getProductByHandle(l.handle)?.image;
      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid ${C.tan};width:72px;" valign="middle">
            ${img ? `<img src="${absolute(img)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;object-fit:contain;background:${C.white};border:1px solid ${C.tan};border-radius:12px;">` : ''}
          </td>
          <td style="padding:12px 12px;border-bottom:1px solid ${C.tan};${font}font-size:15px;color:${C.green};" valign="middle">
            <strong>${esc(l.title)}</strong><br>
            <span style="font-size:13px;color:${C.sage};">Cantidad: ${l.quantity}</span>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid ${C.tan};${font}font-size:15px;font-weight:700;color:${C.green};text-align:right;white-space:nowrap;" valign="middle">
            ${clp(l.price * l.quantity)}
          </td>
        </tr>`;
    })
    .join('');

  const totalRow = (label: string, value: string, strong = false) => `
    <tr>
      <td style="padding:4px 0;${font}font-size:${strong ? '18px' : '14px'};color:${C.green};${strong ? 'font-weight:800;' : 'opacity:.8;'}">${label}</td>
      <td style="padding:4px 0;${font}font-size:${strong ? '20px' : '14px'};color:${C.green};text-align:right;${strong ? 'font-weight:800;' : ''}">${value}</td>
    </tr>`;

  const delivery =
    order.tipoEnvio === 'same_day'
      ? 'Despacho el mismo día (Región Metropolitana)'
      : 'Despacho a regiones (día hábil siguiente)';

  const trackingButton = order.lg?.urlSeguimiento
    ? `<tr><td align="center" style="padding:8px 32px 28px;">
         <a href="${order.lg.urlSeguimiento}" style="display:inline-block;background:${C.green};color:${C.cream};${font}font-size:16px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:999px;">Seguir mi despacho</a>
       </td></tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>Tu pedido ${esc(order.id)} está confirmado</title>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;max-height:0;overflow:hidden;">Recibimos tu pago de ${clp(order.total)}. Tu pedido ya está en preparación.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.white};border-radius:24px;overflow:hidden;border:1px solid ${C.tan};">

      <tr><td align="center" style="background:${C.cream};padding:28px 32px 20px;">
        <a href="${base}"><img src="${base}/images/brr-logo.png" width="160" alt="BRR" style="display:block;width:160px;height:auto;border:0;"></a>
      </td></tr>

      <tr><td style="padding:32px 32px 8px;${font}color:${C.green};">
        <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:${C.sage};font-weight:700;">Pedido confirmado</p>
        <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;font-weight:800;">¡Gracias por tu compra, ${esc(a.firstName)}!</h1>
        <p style="margin:0;font-size:15px;line-height:1.6;">Recibimos tu pago y ya estamos preparando tu pedido. Tu gato va a ronronear muy pronto. 🐾</p>
      </td></tr>

      <tr><td style="padding:20px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream};border-radius:16px;">
          <tr><td style="padding:14px 18px;${font}font-size:14px;color:${C.green};">
            N° de pedido<br><strong style="font-size:16px;">${esc(order.id)}</strong>
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="padding:16px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
      </td></tr>

      <tr><td style="padding:16px 32px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${totalRow('Subtotal', clp(order.subtotal))}
          ${order.discountAmount > 0 ? totalRow(`Descuento${order.discountCode ? ` (${esc(order.discountCode)})` : ''}`, '-' + clp(order.discountAmount)) : ''}
          ${totalRow('Envío', order.shipping === 0 ? 'Gratis' : clp(order.shipping))}
          ${order.surcharge && isPaymentMethod(order.paymentMethod) ? totalRow(`Recargo por pago con ${getPaymentMethodName(order.paymentMethod)}`, clp(order.surcharge)) : ''}
          <tr><td colspan="2" style="padding-top:8px;border-top:2px solid ${C.green};"></td></tr>
          ${totalRow('Total pagado', clp(order.total), true)}
        </table>
      </td></tr>

      <tr><td style="padding:0 32px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.tan};border-radius:16px;">
          <tr><td style="padding:16px 18px;${font}font-size:14px;line-height:1.6;color:${C.green};">
            <strong style="font-size:15px;">Despacho</strong><br>
            ${esc(`${a.firstName} ${a.lastName}`)}<br>
            ${esc(`${a.street} ${a.number}`)}${a.complement ? `, ${esc(a.complement)}` : ''}<br>
            ${esc(order.comuna)}, ${esc(order.region)}<br>
            <span style="color:${C.sage};">${delivery}</span>
          </td></tr>
        </table>
      </td></tr>

      ${trackingButton}

      <tr><td style="background:${C.green};padding:24px 32px;${font}font-size:13px;line-height:1.6;color:${C.cream};" align="center">
        ¿Dudas con tu pedido? Responde este correo o escríbenos a
        <a href="mailto:${REPLY_TO}" style="color:${C.cream};font-weight:700;">${REPLY_TO}</a>.<br>
        <span style="opacity:.75;">BRR · Detalles que lo hacen ronronear · <a href="${base}" style="color:${C.cream};">brr.cl</a></span>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function orderConfirmationText(order: Checkout): string {
  const lines = order.lines.map((l) => `- ${l.quantity} x ${l.title}: ${clp(l.price * l.quantity)}`).join('\n');
  return [
    `¡Gracias por tu compra, ${order.address.firstName}!`,
    `Pedido ${order.id}`,
    '',
    lines,
    `Envío: ${order.shipping === 0 ? 'Gratis' : clp(order.shipping)}`,
    ...(order.surcharge && isPaymentMethod(order.paymentMethod) ? [`Recargo por pago con ${getPaymentMethodName(order.paymentMethod)}: ${clp(order.surcharge)}`] : []),
    `Total pagado: ${clp(order.total)}`,
    order.lg?.urlSeguimiento ? `\nSigue tu despacho: ${order.lg.urlSeguimiento}` : '',
    `\n¿Dudas? Escríbenos a ${REPLY_TO}`,
  ].join('\n');
}

export async function sendOrderConfirmation(order: Checkout): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: 'RESEND_API_KEY no está configurada.' };

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      // Evita correos duplicados si el aviso de Flow llega dos veces.
      'Idempotency-Key': `order-confirmation-${order.id}`,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? DEFAULT_FROM,
      to: [order.email],
      reply_to: REPLY_TO,
      subject: `Tu pedido ${order.id} está confirmado 🐾`,
      html: orderConfirmationHtml(order),
      text: orderConfirmationText(order),
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    return { ok: false, error: data?.message ?? `Resend respondió ${response.status}` };
  }
  return { ok: true };
}

/** Avisa al equipo que un cliente subió el comprobante de una transferencia directa. */
export async function sendTransferNotice(order: Checkout): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: 'RESEND_API_KEY no está configurada.' };
  const a = order.address;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? DEFAULT_FROM,
      to: [REPLY_TO],
      reply_to: order.email,
      subject: `Transferencia por confirmar: ${order.id} por ${clp(order.total)}`,
      text: [
        `Pedido ${order.id} por ${clp(order.total)}`,
        ...order.lines.map((l) => `- ${l.quantity} x ${l.title}`),
        '',
        `${a.firstName} ${a.lastName} · ${a.phone} · ${order.email}`,
        `${a.street} ${a.number}${a.complement ? `, ${a.complement}` : ''}, ${order.comuna}, ${order.region}`,
        '',
        `Revisa el comprobante y confirma el pago en ${siteUrl()}/cuenta, pestaña Transferencias.`,
      ].join('\n'),
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    return { ok: false, error: data?.message ?? `Resend respondió ${response.status}` };
  }
  return { ok: true };
}
