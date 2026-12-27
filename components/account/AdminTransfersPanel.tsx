'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatCLP } from '@/lib/format';
import type { Checkout } from '@/lib/checkout';

const STATUS: Record<Checkout['status'], string> = {
  pendiente: 'Por confirmar',
  pagado: 'Confirmada',
  rechazado: 'Rechazada',
  anulado: 'Anulada',
};

type Action = { id: string; action: 'confirmar' | 'rechazar' };

export default function AdminTransfersPanel() {
  const [transfers, setTransfers] = useState<Checkout[]>([]);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  /** Acción que espera un segundo clic, para no confirmar ni rechazar por error. */
  const [asking, setAsking] = useState<Action | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetch('/api/admin/transfers', { cache: 'no-store' }).then((res) => res.json());
      if (data.ok) setTransfers(data.transfers);
      else setError(data.error);
    } catch {
      setError('No se pudieron cargar las transferencias.');
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function apply(request: Action) {
    setSaving(true);
    setError('');
    try {
      const data = await fetch(`/api/admin/transfers/${request.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: request.action }),
      }).then((res) => res.json());
      if (!data.ok) setError(data.error);
    } catch {
      setError('No se pudo actualizar el pedido.');
    }
    setAsking(null);
    await load();
    setSaving(false);
  }

  if (!loaded) return <p className="text-sm opacity-60">Cargando…</p>;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-70">
        Antes de confirmar, revisa en Mercado Pago que el dinero haya llegado: el comprobante por sí solo no lo asegura.
        Al confirmar se registra la venta, se crea el despacho en L&amp;G con los datos del cliente y se le envía el
        correo de confirmación. Antes de eso no se manda nada a L&amp;G.
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {transfers.length === 0 && !error && <p className="text-sm opacity-60">Aún no hay transferencias directas.</p>}
      <ul className="flex flex-col gap-3">
        {transfers.map((t) => {
          const a = t.address;
          return (
            <li key={t.id} className="flex flex-col gap-2 rounded-2xl border border-foreground/20 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black">{t.id}</span>
                <span className="font-bold">{STATUS[t.status]}</span>
                <span className="text-lg font-black">{formatCLP(t.total)}</span>
              </div>
              <p className="opacity-70">
                {new Date(t.createdAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}
              </p>
              <p>{t.lines.map((l) => `${l.quantity}× ${l.title}`).join(', ')}</p>
              <p>
                {a.firstName} {a.lastName} · {a.phone} · {t.email}
                <br />
                {a.street} {a.number}
                {a.complement && `, ${a.complement}`}, {t.comuna}, {t.region}
              </p>
              {t.proofAt ? (
                <a
                  href={`/api/admin/transfers/${t.id}/proof`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-fit font-bold underline underline-offset-2"
                >
                  Ver comprobante
                </a>
              ) : (
                <p className="opacity-60">Sin comprobante todavía</p>
              )}
              {t.lg && (
                <p>
                  Despacho L&amp;G {t.lg.codigoSeguimiento}
                  {t.lg.prueba && ' (de prueba)'} ·{' '}
                  <a href={t.lg.urlSeguimiento} target="_blank" rel="noreferrer" className="font-bold underline">
                    Seguimiento
                  </a>{' '}
                  ·{' '}
                  <a href={t.lg.urlEtiquetaPdf} target="_blank" rel="noreferrer" className="font-bold underline">
                    Etiqueta
                  </a>
                </p>
              )}
              {t.lgSkipped && <p className="opacity-60">Producto de prueba: no se crea despacho en L&amp;G.</p>}
              {t.emailSent && <p className="opacity-60">Correo de confirmación enviado.</p>}
              {t.status === 'pagado' && !t.lg && !t.lgSkipped && (
                <p className="text-red-700">No se pudo crear el despacho en L&amp;G{t.lgError && `: ${t.lgError}`}</p>
              )}
              {t.status === 'pagado' && (t.lg || t.lgSkipped) && !t.emailSent && (
                <p className="text-red-700">No se pudo enviar el correo{t.emailError && `: ${t.emailError}`}</p>
              )}
              {t.status === 'pagado' && ((!t.lg && !t.lgSkipped) || !t.emailSent) && (
                <button
                  type="button"
                  onClick={() => apply({ id: t.id, action: 'confirmar' })}
                  disabled={saving}
                  className="w-fit rounded-full bg-foreground px-4 py-2 font-bold text-background disabled:opacity-50"
                >
                  {saving ? 'Procesando…' : 'Reintentar lo que falta'}
                </button>
              )}
              {t.status === 'pendiente' &&
                (asking?.id === t.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {asking.action === 'confirmar' ? '¿El dinero ya está en la cuenta?' : '¿Rechazar este pedido?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => apply(asking)}
                      disabled={saving}
                      className="rounded-full bg-foreground px-4 py-2 font-bold text-background disabled:opacity-50"
                    >
                      {saving ? 'Procesando…' : asking.action === 'confirmar' ? 'Sí, confirmar y despachar' : 'Sí, rechazar'}
                    </button>
                    <button type="button" onClick={() => setAsking(null)} disabled={saving} className="px-3 py-2">
                      Volver
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAsking({ id: t.id, action: 'confirmar' })}
                      className="rounded-full bg-foreground px-4 py-2 font-bold text-background"
                    >
                      Confirmar pago
                    </button>
                    <button
                      type="button"
                      onClick={() => setAsking({ id: t.id, action: 'rechazar' })}
                      className="rounded-full border border-foreground/30 px-4 py-2 font-bold"
                    >
                      Rechazar
                    </button>
                  </div>
                ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
