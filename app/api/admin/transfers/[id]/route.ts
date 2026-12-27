import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { confirmTransfer, rejectTransfer } from '@/lib/direct-transfers';

export const maxDuration = 60;

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (body?.action !== 'confirmar' && body?.action !== 'rechazar') {
    return NextResponse.json({ ok: false, error: 'Acción inválida.' }, { status: 400 });
  }
  try {
    const result = await (body.action === 'confirmar' ? confirmTransfer(params.id) : rejectTransfer(params.id));
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    console.error('[transferencia] No se pudo actualizar', params.id, err);
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar el pedido.' }, { status: 500 });
  }
}
