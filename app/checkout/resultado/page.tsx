'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/lib/cart-context';
import { formatCLP } from '@/lib/format';

type Status = {
  ok: boolean;
  pedido: string;
  status: 'pendiente' | 'pagado' | 'rechazado' | 'anulado';
  total: number;
  lines: { title: string; quantity: number }[];
  seguimiento: string | null;
};

function Resultado() {
  const pedido = useSearchParams().get('pedido');
  const { clearCart } = useCart();
  const [data, setData] = useState<Status | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!pedido) {
      setError('No encontramos tu pedido.');
      return;
    }
    let cancelled = false;
    let attempts = 0;
    async function load() {
      const res = await fetch(`/api/checkout/status?pedido=${encodeURIComponent(pedido as string)}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (cancelled) return;
      if (!json?.ok) {
        setError(json?.error ?? 'No encontramos tu pedido.');
        return;
      }
      setData(json);
      // El aviso de Flow puede tardar unos segundos: reintenta mientras siga pendiente.
      if (json.status === 'pendiente' && attempts++ < 10) setTimeout(load, 3000);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [pedido]);

  useEffect(() => {
    if (data?.status === 'pagado') clearCart();
  }, [data?.status, clearCart]);

  if (error) {
    return (
      <>
        <h1 className="text-3xl font-black">Algo no salió bien</h1>
        <p className="opacity-70">{error}</p>
        <Link href="/checkout" className="btn btn-primary">Volver al checkout</Link>
      </>
    );
  }
  if (!data) return <p className="opacity-70">Confirmando tu pago…</p>;

  if (data.status === 'pagado') {
    return (
      <>
        <h1 className="text-3xl font-black">¡Gracias por tu compra!</h1>
        <p className="opacity-70">
          Tu pedido <strong>{data.pedido}</strong> por {formatCLP(data.total)} está confirmado. Te enviaremos los
          detalles del despacho a tu correo.
        </p>
        <ul className="text-sm opacity-70">
          {data.lines.map((l) => (
            <li key={l.title}>{l.quantity} × {l.title}</li>
          ))}
        </ul>
        {data.seguimiento && (
          <a href={data.seguimiento} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2">
            Seguir mi despacho
          </a>
        )}
        <Link href="/" className="btn btn-primary">Seguir comprando</Link>
      </>
    );
  }

  if (data.status === 'pendiente') {
    return (
      <>
        <h1 className="text-3xl font-black">Estamos confirmando tu pago</h1>
        <p className="opacity-70">
          Tu pedido <strong>{data.pedido}</strong> aún figura como pendiente. Si ya pagaste, se actualizará en unos
          minutos.
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-black">El pago no se completó</h1>
      <p className="opacity-70">
        El pago del pedido <strong>{data.pedido}</strong> fue {data.status}. No se hizo ningún cobro; tu carrito sigue
        guardado.
      </p>
      <Link href="/checkout" className="btn btn-primary">Intentar nuevamente</Link>
    </>
  );
}

export default function ResultadoPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <Suspense fallback={<p className="opacity-70">Cargando…</p>}>
        <Resultado />
      </Suspense>
    </div>
  );
}
