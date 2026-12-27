import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { listTransfers } from '@/lib/direct-transfers';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, transfers: await listTransfers() });
  } catch (err) {
    console.error('[transferencia] No se pudo cargar la lista', err);
    return NextResponse.json({ ok: false, error: 'No se pudieron cargar las transferencias.' }, { status: 500 });
  }
}
