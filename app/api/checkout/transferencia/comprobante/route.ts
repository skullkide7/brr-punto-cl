import { NextRequest, NextResponse } from 'next/server';
import { MAX_PROOF_BYTES } from '@/lib/bank-account';
import { saveProof } from '@/lib/direct-transfers';
import { sendTransferNotice } from '@/lib/email';

/** Recibe el comprobante como JPEG: el navegador convierte y comprime cualquier imagen antes de enviarla. */
export async function POST(request: NextRequest) {
  const pedido = request.nextUrl.searchParams.get('pedido') ?? '';
  if (Number(request.headers.get('content-length') ?? 0) > MAX_PROOF_BYTES) {
    return NextResponse.json({ ok: false, error: 'La imagen es demasiado pesada.' }, { status: 413 });
  }
  const jpeg = Buffer.from(await request.arrayBuffer());
  if (jpeg.length > MAX_PROOF_BYTES) {
    return NextResponse.json({ ok: false, error: 'La imagen es demasiado pesada.' }, { status: 413 });
  }
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg[2] !== 0xff) {
    return NextResponse.json({ ok: false, error: 'El comprobante debe ser una imagen.' }, { status: 400 });
  }
  try {
    const result = await saveProof(pedido, jpeg);
    if (!result.ok) return NextResponse.json(result, { status: 400 });
    // El comprobante ya quedó en el panel: si el aviso falla, el cliente no debe ver un error.
    const notice = await sendTransferNotice(result.checkout).catch((err: Error) => ({ ok: false, error: err.message }));
    if (!notice.ok) console.error('[transferencia] No se pudo avisar por correo', pedido, notice.error);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[transferencia] No se pudo guardar el comprobante', pedido, err);
    return NextResponse.json({ ok: false, error: 'No se pudo subir el comprobante. Intenta nuevamente.' }, { status: 500 });
  }
}
