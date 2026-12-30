import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { recalculateShippingLabels } from '@/lib/quotes';

export async function POST() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const result = await recalculateShippingLabels();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'No se pudo actualizar el despacho.' },
      { status: 500 }
    );
  }
}
