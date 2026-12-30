'use client';

import { useCallback, useEffect, useState } from 'react';
import ShippingCalculator from '@/components/ShippingCalculator';
import { communes } from '@/lib/communes';
import { formatCLP } from '@/lib/format';
import type { SavedClient } from '@/lib/clients';
import type { Quote, QuoteVarietyId } from '@/lib/quotes';

const VARIETIES: { id: QuoteVarietyId; title: string }[] = [
  { id: 'bentonita', title: 'Bentonita Natural · 6 kg' },
  { id: 'premium', title: 'Bentonita Premium · 6 kg' },
  { id: 'tofu', title: 'Tofu y Cassava · 6 kg' },
];

const INPUT =
  'w-full rounded-xl border border-foreground/25 bg-white px-4 py-2 text-sm placeholder:text-foreground/50 focus:border-foreground/60 focus:outline-none';

const emptyClient = {
  razonSocial: '',
  rut: '',
  giro: '',
  contacto: '',
  telefono: '',
  correo: '',
  direccion: '',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('es-CL', {
    timeZone: 'America/Santiago',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function AdminQuotesPanel() {
  const [clients, setClients] = useState<SavedClient[]>([]);
  const [selectedRut, setSelectedRut] = useState('');

  const [client, setClient] = useState(emptyClient);
  const [region, setRegion] = useState('');
  const [communeId, setCommuneId] = useState<number | null>(null);
  const [quantities, setQuantities] = useState<Record<QuoteVarietyId, string>>({
    bentonita: '',
    premium: '',
    tofu: '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastQuote, setLastQuote] = useState<Quote | null>(null);

  const [savingClient, setSavingClient] = useState(false);
  const [clientMessage, setClientMessage] = useState('');

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const loadQuotes = useCallback(async () => {
    setLoadingList(true);
    const data = await fetch('/api/admin/quotes', { cache: 'no-store' }).then((r) => r.json());
    if (data.ok) setQuotes(data.quotes);
    setLoadingList(false);
  }, []);

  const loadClients = useCallback(async () => {
    const data = await fetch('/api/admin/clients', { cache: 'no-store' }).then((r) => r.json());
    if (data.ok) setClients(data.clients);
  }, []);

  useEffect(() => {
    loadQuotes();
    loadClients();
  }, [loadQuotes, loadClients]);

  function updateClient<K extends keyof typeof emptyClient>(key: K, value: string) {
    setClient((c) => ({ ...c, [key]: value }));
  }

  function resetClientForm() {
    setClient(emptyClient);
    setRegion('');
    setCommuneId(null);
  }

  function handleSelectClient(rut: string) {
    setSelectedRut(rut);
    setClientMessage('');
    if (!rut) {
      resetClientForm();
      return;
    }
    const found = clients.find((c) => c.rut === rut);
    if (!found) return;
    setClient({
      razonSocial: found.razonSocial,
      rut: found.rut,
      giro: found.giro,
      contacto: found.contacto,
      telefono: found.telefono,
      correo: found.correo,
      direccion: found.direccion,
    });
    setRegion(found.region);
    setCommuneId(found.comunaId);
  }

  async function handleSaveClient() {
    setClientMessage('');
    if (!client.razonSocial.trim() || !client.rut.trim()) {
      setClientMessage('Completa al menos la razón social y el RUT para guardar el cliente.');
      return;
    }
    if (communeId === null) {
      setClientMessage('Elige la comuna de despacho del cliente.');
      return;
    }
    const commune = communes.find((c) => c.id === communeId);
    if (!commune) {
      setClientMessage('Comuna inválida.');
      return;
    }

    setSavingClient(true);
    try {
      const response = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...client,
          comunaId: communeId,
          comunaName: commune.name,
          region: commune.region,
        }),
      });
      const data = await response.json();
      if (!data.ok) {
        setClientMessage(data.error ?? 'No se pudo guardar el cliente.');
        return;
      }
      setClientMessage(`Cliente "${data.client.razonSocial}" guardado.`);
      setSelectedRut(data.client.rut);
      loadClients();
    } finally {
      setSavingClient(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (communeId === null) {
      setError('Elige la comuna de despacho del cliente.');
      return;
    }
    const items = VARIETIES.map((v) => ({ varietyId: v.id, quantity: Number(quantities[v.id] || 0) })).filter(
      (i) => i.quantity > 0
    );
    if (items.length === 0) {
      setError('Agrega al menos un producto con cantidad.');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/admin/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client: { ...client, comunaId: communeId }, items }),
      });
      const data = await response.json();
      if (!data.ok) {
        setError(data.error ?? 'No se pudo generar la cotización.');
        return;
      }
      setLastQuote(data.quote);
      setSelectedRut('');
      resetClientForm();
      setQuantities({ bentonita: '', premium: '', tofu: '' });
      loadQuotes();
      loadClients();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div>
          <h2 className="mb-3 text-lg font-black">Cliente</h2>
          <select
            className={`${INPUT} mb-3`}
            value={selectedRut}
            onChange={(e) => handleSelectClient(e.target.value)}
          >
            <option value="">— Cliente nuevo —</option>
            {clients.map((c) => (
              <option key={c.rut} value={c.rut}>
                {c.razonSocial} ({c.rut})
              </option>
            ))}
          </select>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              className={INPUT}
              placeholder="Razón social"
              value={client.razonSocial}
              onChange={(e) => updateClient('razonSocial', e.target.value)}
              required
            />
            <input
              className={INPUT}
              placeholder="RUT de la empresa (ej. 76.543.210-K)"
              value={client.rut}
              onChange={(e) => updateClient('rut', e.target.value)}
            />
            <input
              className={INPUT}
              placeholder="Giro"
              value={client.giro}
              onChange={(e) => updateClient('giro', e.target.value)}
            />
            <input
              className={INPUT}
              placeholder="Nombre de contacto"
              value={client.contacto}
              onChange={(e) => updateClient('contacto', e.target.value)}
              required
            />
            <input
              className={INPUT}
              placeholder="Teléfono"
              value={client.telefono}
              onChange={(e) => updateClient('telefono', e.target.value)}
            />
            <input
              className={INPUT}
              type="email"
              placeholder="Correo"
              value={client.correo}
              onChange={(e) => updateClient('correo', e.target.value)}
            />
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-black">Despacho</h2>
          <div className="flex flex-col gap-3">
            <input
              className={INPUT}
              placeholder="Dirección (calle y número)"
              value={client.direccion}
              onChange={(e) => updateClient('direccion', e.target.value)}
            />
            <ShippingCalculator
              region={region}
              communeId={communeId}
              onRegionChange={(r) => {
                setRegion(r);
                setCommuneId(null);
              }}
              onCommuneChange={setCommuneId}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveClient}
            disabled={savingClient}
            className="btn btn-outline px-4 py-2 text-xs disabled:opacity-50"
          >
            {savingClient ? 'Guardando…' : 'Guardar cliente'}
          </button>
          {clientMessage && <p className="text-xs opacity-70">{clientMessage}</p>}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-black">Productos (precio mayorista automático)</h2>
          <div className="flex flex-col gap-3">
            {VARIETIES.map((v) => (
              <div key={v.id} className="flex items-center gap-3">
                <span className="w-56 text-sm">{v.title}</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Cantidad"
                  value={quantities[v.id]}
                  onChange={(e) => setQuantities((q) => ({ ...q, [v.id]: e.target.value }))}
                  className={`${INPUT} max-w-[140px]`}
                />
              </div>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="btn btn-primary self-start px-6 py-3 disabled:opacity-50">
          {saving ? 'Generando…' : 'Generar cotización'}
        </button>

        {lastQuote && (
          <div className="rounded-card border-2 border-sage bg-sage/10 p-4 text-sm">
            <p className="mb-2 font-bold">Cotización N.º {lastQuote.number} generada por {formatCLP(lastQuote.totals.total)}.</p>
            <a
              href={`/cuenta/cotizaciones/${lastQuote.number}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline px-4 py-2 text-xs"
            >
              Ver / imprimir cotización
            </a>
          </div>
        )}
      </form>

      <div>
        <h2 className="mb-3 text-lg font-black">Historial de cotizaciones</h2>
        {loadingList ? (
          <p className="text-sm opacity-60">Cargando…</p>
        ) : quotes.length === 0 ? (
          <p className="text-sm opacity-60">Todavía no hay cotizaciones generadas.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-foreground/20">
            <table className="w-full text-sm">
              <thead className="bg-tan/40">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2 text-left font-bold">N.º</th>
                  <th className="whitespace-nowrap px-3 py-2 text-left font-bold">Fecha</th>
                  <th className="whitespace-nowrap px-3 py-2 text-left font-bold">Cliente</th>
                  <th className="whitespace-nowrap px-3 py-2 text-left font-bold">Comuna</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-bold">Total</th>
                  <th className="whitespace-nowrap px-3 py-2 text-left font-bold">Acción</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.number} className="border-t border-foreground/20">
                    <td className="whitespace-nowrap px-3 py-2">COT-{q.number}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDate(q.createdAt)}</td>
                    <td className="px-3 py-2">
                      {q.client.razonSocial}
                      <span className="block text-xs opacity-60">{q.client.contacto}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{q.client.comunaName}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums font-bold">
                      {formatCLP(q.totals.total)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <a
                        href={`/cuenta/cotizaciones/${q.number}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Ver
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
