import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { listClients, saveClient } from '@/lib/clients';

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }
  const clients = await listClients();
  return NextResponse.json({ ok: true, clients });
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }

  const body = await request.json();
  const { razonSocial, rut, giro, contacto, telefono, correo, direccion, comunaId, comunaName, region } = body ?? {};

  if (typeof razonSocial !== 'string' || !razonSocial.trim()) {
    return NextResponse.json({ ok: false, error: 'Falta la razón social.' }, { status: 400 });
  }
  if (typeof rut !== 'string' || !rut.trim()) {
    return NextResponse.json({ ok: false, error: 'Falta el RUT: es el identificador único del cliente.' }, { status: 400 });
  }
  if (typeof comunaId !== 'number' || typeof comunaName !== 'string' || typeof region !== 'string') {
    return NextResponse.json({ ok: false, error: 'Elige la comuna de despacho del cliente.' }, { status: 400 });
  }

  try {
    const client = await saveClient({
      razonSocial: razonSocial.trim(),
      rut: rut.trim(),
      giro: typeof giro === 'string' ? giro.trim() : '',
      contacto: typeof contacto === 'string' ? contacto.trim() : '',
      telefono: typeof telefono === 'string' ? telefono.trim() : '',
      correo: typeof correo === 'string' ? correo.trim() : '',
      direccion: typeof direccion === 'string' ? direccion.trim() : '',
      comunaId,
      comunaName,
      region,
    });
    return NextResponse.json({ ok: true, client });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'No se pudo guardar el cliente.' },
      { status: 500 }
    );
  }
}
