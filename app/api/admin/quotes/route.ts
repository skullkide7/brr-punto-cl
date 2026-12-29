import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { createQuote, listQuotes, QUOTE_VARIETIES, type QuoteVarietyId } from '@/lib/quotes';

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }
  const quotes = await listQuotes();
  return NextResponse.json({ ok: true, quotes });
}

function isVarietyId(value: unknown): value is QuoteVarietyId {
  return typeof value === 'string' && value in QUOTE_VARIETIES;
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }

  const body = await request.json();
  const client = body.client;
  const items = body.items;

  if (!client || typeof client !== 'object') {
    return NextResponse.json({ ok: false, error: 'Faltan los datos del cliente.' }, { status: 400 });
  }
  const { razonSocial, rut, giro, contacto, telefono, correo, direccion, comunaId } = client;
  if (
    typeof razonSocial !== 'string' ||
    !razonSocial.trim() ||
    typeof contacto !== 'string' ||
    !contacto.trim() ||
    typeof comunaId !== 'number'
  ) {
    return NextResponse.json(
      { ok: false, error: 'Completa al menos la razón social, el contacto y la comuna de despacho.' },
      { status: 400 }
    );
  }
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ ok: false, error: 'Agrega al menos un producto con cantidad.' }, { status: 400 });
  }
  for (const item of items) {
    if (!isVarietyId(item?.varietyId) || typeof item?.quantity !== 'number') {
      return NextResponse.json({ ok: false, error: 'Hay un producto o cantidad inválida.' }, { status: 400 });
    }
  }

  try {
    const quote = await createQuote({
      client: {
        razonSocial: String(razonSocial).trim(),
        rut: typeof rut === 'string' ? rut.trim() : '',
        giro: typeof giro === 'string' ? giro.trim() : '',
        contacto: String(contacto).trim(),
        telefono: typeof telefono === 'string' ? telefono.trim() : '',
        correo: typeof correo === 'string' ? correo.trim() : '',
        direccion: typeof direccion === 'string' ? direccion.trim() : '',
        comunaId,
      },
      items,
    });
    return NextResponse.json({ ok: true, quote });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'No se pudo generar la cotización.' },
      { status: 500 }
    );
  }
}
