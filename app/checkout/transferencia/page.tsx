'use client';

import { Suspense, useEffect, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/lib/cart-context';
import { formatCLP } from '@/lib/format';
import { BANK_ACCOUNT, DIRECT_TRANSFER_NOTE, MAX_PROOF_BYTES } from '@/lib/bank-account';

type Transfer = { pedido: string; status: string; total: number; seguimiento: string | null; hasProof: boolean };

/** Convierte cualquier imagen a JPEG y la achica hasta que quepa en el límite. */
async function toJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    for (const [maxSide, quality] of [[1800, 0.85], [1400, 0.75], [1000, 0.65]]) {
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) break;
      context.fillStyle = '#fff'; // el JPEG no tiene transparencia
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= MAX_PROOF_BYTES) return blob;
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  throw new Error('No se pudo procesar la imagen.');
}

function TransferDetails() {
  const pedido = useSearchParams().get('pedido') ?? '';
  const { clearCart } = useCart();
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/checkout/transferencia?pedido=${encodeURIComponent(pedido)}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => (data.ok ? setTransfer(data) : setLoadError(data.error)))
      .catch(() => setLoadError('No se pudo cargar tu pedido. Recarga la página.'));
  }, [pedido]);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const jpeg = await toJpeg(file).catch(() => {
        throw new Error('No pudimos leer ese archivo. Sube una captura o foto del comprobante.');
      });
      const res = await fetch(`/api/checkout/transferencia/comprobante?pedido=${encodeURIComponent(pedido)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: jpeg,
      });
      const data = await res.json().catch(() => null);
      if (!data?.ok) throw new Error(data?.error ?? 'No se pudo subir el comprobante. Intenta nuevamente.');
      setTransfer((t) => t && { ...t, hasProof: true });
      clearCart();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo subir el comprobante.');
    }
    setUploading(false);
  }

  if (loadError) {
    return (
      <>
        <h1 className="text-3xl font-black">Algo no salió bien</h1>
        <p className="opacity-70">{loadError}</p>
        <Link href="/checkout" className="btn btn-primary">Volver al checkout</Link>
      </>
    );
  }
  if (!transfer) return <p className="opacity-70">Cargando…</p>;

  if (transfer.status !== 'pendiente') {
    return (
      <>
        <h1 className="text-3xl font-black">
          {transfer.status === 'pagado' ? '¡Transferencia confirmada!' : 'No pudimos confirmar tu transferencia'}
        </h1>
        <p className="opacity-70">
          Pedido <strong>{transfer.pedido}</strong> por {formatCLP(transfer.total)}.{' '}
          {transfer.status === 'pagado'
            ? 'Te enviaremos la confirmación a tu correo.'
            : 'Escríbenos por WhatsApp al +56949610802 para revisarlo.'}
        </p>
        {transfer.seguimiento && (
          <a href={transfer.seguimiento} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2">
            Seguir mi despacho
          </a>
        )}
      </>
    );
  }

  const details: [string, string][] = [
    ['Titular', BANK_ACCOUNT.titular],
    ['RUT', BANK_ACCOUNT.rut],
    ['Banco', BANK_ACCOUNT.banco],
    ['Tipo de cuenta', BANK_ACCOUNT.tipo],
    ['Número de cuenta', BANK_ACCOUNT.numero],
    ['Monto', formatCLP(transfer.total)],
    ['Mensaje', transfer.pedido],
  ];

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(details.map(([label, value]) => `${label}: ${value}`).join('\n'));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-black">
        {transfer.hasProof ? '¡Recibimos tu comprobante!' : 'Transfiere a esta cuenta'}
      </h1>
      {!transfer.hasProof && (
        <p className="opacity-70">Transfiere el monto exacto, sin recargo, y luego sube la captura del comprobante.</p>
      )}

      <dl className="w-full rounded-card border-2 border-tan p-6 text-left">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-tan/40 py-2 last:border-0">
            <dt className="opacity-70">{label}</dt>
            <dd className="text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={copyDetails} className="text-sm font-bold underline underline-offset-2">
        {copied ? 'Datos copiados' : 'Copiar datos'}
      </button>

      <label
        className={`btn btn-primary w-full cursor-pointer text-center focus-within:ring-2 focus-within:ring-sage ${
          uploading ? 'pointer-events-none opacity-50' : ''
        }`}
      >
        {uploading ? 'Subiendo…' : transfer.hasProof ? 'Cambiar comprobante' : 'Subir captura del comprobante'}
        <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="sr-only" />
      </label>
      {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}

      <p className="text-sm opacity-80">{DIRECT_TRANSFER_NOTE}</p>
      {transfer.hasProof && (
        <Link href="/" className="font-bold underline underline-offset-2">Volver a la tienda</Link>
      )}
    </>
  );
}

export default function TransferenciaPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <Suspense fallback={<p className="opacity-70">Cargando…</p>}>
        <TransferDetails />
      </Suspense>
    </div>
  );
}
