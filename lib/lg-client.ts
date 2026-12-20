import { createHmac, timingSafeEqual } from 'crypto';

const LG_BASE_URL = 'https://lygsolutions.netlify.app/api/v1';

function getApiKey(): string {
  const key = process.env.LG_API_KEY;
  if (!key) throw new Error('LG_API_KEY no está configurada en el servidor.');
  return key;
}

async function lgFetch(path: string, init?: RequestInit) {
  const response = await fetch(`${LG_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getApiKey()}`,
      ...(init?.headers ?? {}),
    },
  });
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}

export type LgDestinatario = {
  nombre: string;
  telefono: string;
  email?: string;
};

export type LgDireccion = {
  calle: string;
  numero?: string;
  depto?: string;
  comuna: string;
  region?: string;
  referencias?: string;
};

export type LgItem = { sku?: string; descripcion: string; cantidad: number };

export type CreateLgOrderInput = {
  referencia: string;
  destinatario: LgDestinatario;
  direccion: LgDireccion;
  bultos?: number;
  peso_kg?: number;
  items?: LgItem[];
  notas?: string;
  fecha_entrega?: string;
  cobrar_al_recibir?: number;
  tipo_envio?: 'same_day' | 'regional';
  latitud?: number;
  longitud?: number;
};

export type LgOrder = {
  id: number;
  referencia: string;
  codigo_seguimiento: string;
  estado: string;
  estado_texto: string;
  tipo_envio?: 'same_day' | 'regional';
  region?: string;
  comuna?: string;
  etiquetas: string[];
  url_etiqueta: string;
  url_etiqueta_pdf: string;
  url_seguimiento: string;
  avisos?: string[];
  /** true cuando se creó con la llave de prueba. */
  prueba?: boolean;
};

export type LgApiError = { ok: false; status: number; error: string; detalles?: string[] };

export async function createLgOrder(
  input: CreateLgOrderInput
): Promise<{ ok: true; status: number; order: LgOrder } | LgApiError> {
  const { ok, status, data } = await lgFetch('/pedidos', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  // 409 = referencia duplicada: el pedido existente viene en data.pedido.
  if (status === 409 && data?.pedido) {
    return { ok: true, status, order: data.pedido as LgOrder };
  }
  if (!ok) {
    return {
      ok: false,
      status,
      error: data?.error ?? 'No se pudo crear el pedido en L&G Solutions.',
      detalles: data?.detalles,
    };
  }
  return { ok: true, status, order: data as LgOrder };
}

export async function getLgOrder(
  referencia: string
): Promise<{ ok: true; order: LgOrder & Record<string, unknown> } | LgApiError> {
  const { ok, status, data } = await lgFetch(`/pedidos/${encodeURIComponent(referencia)}`);
  if (!ok) {
    return { ok: false, status, error: data?.error ?? 'No se pudo consultar el pedido.' };
  }
  return { ok: true, order: data };
}

export async function cancelLgOrder(
  referencia: string,
  motivo?: string
): Promise<{ ok: true } | LgApiError> {
  const { ok, status, data } = await lgFetch(`/pedidos/${encodeURIComponent(referencia)}`, {
    method: 'DELETE',
    body: motivo ? JSON.stringify({ motivo }) : undefined,
  });
  if (!ok) {
    return { ok: false, status, error: data?.error ?? 'No se pudo anular el pedido.' };
  }
  return { ok: true };
}

export async function testLgKey(): Promise<{ ok: boolean; status: number }> {
  const { ok, status } = await lgFetch('/yo');
  return { ok, status };
}

/**
 * Verifica X-LG-Firma: HMAC-SHA256 del cuerpo crudo con el secreto LG_FIRMA
 * (lo entrega L&G junto con la llave, empieza con "lg_firma_").
 * Si LG_FIRMA no está configurada aún, no se puede verificar: se registra
 * una advertencia y se acepta el aviso igual para no bloquear las pruebas.
 */
export function verifyLgWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.LG_FIRMA;
  if (!secret) {
    console.warn('[lg] LG_FIRMA no está configurada: no se verificó la firma del webhook.');
    return true;
  }
  if (!signatureHeader) return false;

  // L&G no documenta el formato exacto: se acepta el HMAC en hex o base64, con o sin prefijo "sha256=".
  const received = signatureHeader.trim().replace(/^sha256=/i, '');
  const digest = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  return [digest.toString('hex'), digest.toString('base64')].some((expected) => safeEqual(expected, received));
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  return aBuf.length === bBuf.length && timingSafeEqual(aBuf, bBuf);
}
