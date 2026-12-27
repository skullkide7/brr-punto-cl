'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatCLP } from '@/lib/format';
import { varieties, type SaleRow } from '@/lib/sales-report';

function sum(rows: SaleRow[], pick: (row: SaleRow) => number | null): number {
  return rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
}

function totals(rows: SaleRow[]) {
  return {
    quantity: sum(rows, (r) => (r.kind === 'producto' ? r.quantity : 0)),
    paid: sum(rows, (r) => r.paid),
    net: sum(rows, (r) => r.net),
    iva: sum(rows, (r) => r.iva),
    fee: sum(rows, (r) => r.fee),
    feeTax: sum(rows, (r) => r.feeTax),
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('es-CL', {
    timeZone: 'America/Santiago',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function csvCell(value: string | number | null): string {
  if (typeof value === 'number') return String(value);
  let text = value ?? '';
  // Evita que Excel interprete como fórmula un texto escrito por el cliente.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(rows: SaleRow[]) {
  const header = [
    'Fecha', 'Pedido', 'SKU', 'Producto', 'Cantidad', 'Pagado (IVA incl.)', 'Neto', 'IVA',
    'Comisión neta', 'IVA comisión', 'Medio de pago', 'Código descuento', 'Cliente', 'Correo', 'Comuna', 'Región',
  ];
  const lines = rows.map((r) => [
    formatDate(r.date), r.pedido, r.sku, r.title, r.quantity, r.paid, r.net, r.iva,
    r.fee, r.feeTax, r.paymentType, r.discountCode, r.customerName, r.customerEmail, r.comuna, r.region,
  ]);
  // BOM y punto y coma: así Excel en español lo abre con tildes y columnas correctas.
  const csv = '\uFEFF' + [header, ...lines].map((l) => l.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ventas-brr.csv';
  link.click();
  URL.revokeObjectURL(url);
}

const TH = 'whitespace-nowrap px-3 py-2 text-left font-bold';
const TD = 'whitespace-nowrap px-3 py-2 align-top';
const NUM = 'text-right tabular-nums';
const INPUT = 'rounded-full border border-foreground/30 bg-white px-4 py-2 text-sm';

export default function AdminSalesPanel() {
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [handle, setHandle] = useState('');
  const [includeTests, setIncludeTests] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetch('/api/admin/sales', { cache: 'no-store' }).then((res) => res.json());
      if (data.ok) setRows(data.rows);
      else setError(data.error ?? 'No se pudo cargar el reporte de ventas.');
    } catch {
      setError('No se pudo cargar el reporte de ventas.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const inPeriod = useMemo(
    () => rows.filter((r) => (includeTests || !r.test) && (!from || r.day >= from) && (!to || r.day <= to)),
    [rows, includeTests, from, to]
  );
  const visible = useMemo(() => (handle ? inPeriod.filter((r) => r.handle === handle) : inPeriod), [inPeriod, handle]);
  const total = totals(visible);
  const missingFees = new Set(visible.filter((r) => r.fee === null).map((r) => r.orderId)).size;
  const testCount = new Set(rows.filter((r) => r.test).map((r) => r.orderId)).size;

  if (loading && rows.length === 0) {
    return <p className="text-sm opacity-60">Cargando…</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Desde
          <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1">
          Hasta
          <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1">
          Variedad
          <select value={handle} onChange={(e) => setHandle(e.target.value)} className={INPUT}>
            <option value="">Todas, con despacho y recargos</option>
            {varieties.map((v) => (
              <option key={v.handle} value={v.handle}>
                {v.title}
              </option>
            ))}
          </select>
        </label>
        {testCount > 0 && (
          <label className="flex items-center gap-2 py-2">
            <input type="checkbox" checked={includeTests} onChange={(e) => setIncludeTests(e.target.checked)} />
            Incluir compras de prueba ({testCount})
          </label>
        )}
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="rounded-full border border-foreground/30 px-4 py-2 font-bold disabled:opacity-50"
          >
            {loading ? 'Actualizando…' : 'Actualizar'}
          </button>
          <button
            type="button"
            onClick={() => downloadCsv(visible)}
            disabled={visible.length === 0}
            className="rounded-full bg-foreground px-4 py-2 font-bold text-background disabled:opacity-50"
          >
            Descargar Excel (CSV)
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {(
          [
            ['Unidades vendidas', String(total.quantity)],
            ['Pagado por clientes', formatCLP(total.paid)],
            ['Neto', formatCLP(total.net)],
            ['IVA', formatCLP(total.iva)],
            ['Costo de tarjeta (con IVA)', formatCLP(total.fee + total.feeTax)],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="rounded-2xl border-2 border-tan p-4">
            <dt className="text-xs opacity-70">{label}</dt>
            <dd className="text-xl font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {missingFees > 0 && (
        <p className="-mt-5 text-sm opacity-70">
          Falta el costo de tarjeta de {missingFees} {missingFees === 1 ? 'pedido' : 'pedidos'}; no está sumado en el
          total. Pulsa Actualizar para volver a consultarlo en Flow.
        </p>
      )}

      <div>
        <h2 className="mb-3 text-lg font-black">Ventas por variedad</h2>
        <div className="overflow-x-auto rounded-2xl border border-foreground/20">
          <table className="w-full text-sm">
            <thead className="bg-tan/40">
              <tr>
                <th className={TH}>SKU</th>
                <th className={TH}>Producto</th>
                <th className={`${TH} ${NUM}`}>Cantidad</th>
                <th className={`${TH} ${NUM}`}>Pagado</th>
                <th className={`${TH} ${NUM}`}>Neto</th>
                <th className={`${TH} ${NUM}`}>IVA</th>
                <th className={`${TH} ${NUM}`}>Costo tarjeta</th>
              </tr>
            </thead>
            <tbody>
              {varieties.map((v) => {
                const t = totals(inPeriod.filter((r) => r.handle === v.handle));
                return (
                  <tr key={v.handle} className={`border-t border-foreground/10 ${t.quantity === 0 ? 'opacity-50' : ''}`}>
                    <td className={TD}>{v.sku}</td>
                    <td className={TD}>{v.title}</td>
                    <td className={`${TD} ${NUM} font-black`}>{t.quantity}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(t.paid)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(t.net)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(t.iva)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(t.fee + t.feeTax)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-black">Detalle de ventas</h2>
        {visible.length === 0 ? (
          <p className="text-sm opacity-60">No hay ventas con estos filtros.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-foreground/20">
            <table className="w-full text-sm">
              <thead className="bg-tan/40">
                <tr>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>SKU</th>
                  <th className={TH}>Producto</th>
                  <th className={`${TH} ${NUM}`}>Cant.</th>
                  <th className={`${TH} ${NUM}`}>Pagado</th>
                  <th className={`${TH} ${NUM}`}>Neto</th>
                  <th className={`${TH} ${NUM}`}>IVA</th>
                  <th className={`${TH} ${NUM}`}>Costo tarjeta</th>
                  <th className={TH}>Comuna</th>
                  <th className={TH}>Cliente</th>
                  <th className={TH}>Pedido</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r, i) => (
                  <tr
                    key={`${r.orderId}-${i}`}
                    className={
                      visible[i - 1]?.orderId === r.orderId ? '' : 'border-t border-foreground/20'
                    }
                  >
                    <td className={TD}>{formatDate(r.date)}</td>
                    <td className={TD}>{r.sku}</td>
                    <td className={TD}>
                      {r.title}
                      {r.discountCode && r.kind === 'producto' && (
                        <span className="block text-xs text-sage">Código {r.discountCode}</span>
                      )}
                    </td>
                    <td className={`${TD} ${NUM}`}>{r.kind === 'producto' ? r.quantity : ''}</td>
                    <td className={`${TD} ${NUM} font-bold`}>{formatCLP(r.paid)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(r.net)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCLP(r.iva)}</td>
                    <td className={`${TD} ${NUM}`}>
                      {r.fee === null ? 'Pendiente' : formatCLP(r.fee + (r.feeTax ?? 0))}
                      {r.paymentType && <span className="block text-xs opacity-60">{r.paymentType}</span>}
                    </td>
                    <td className={TD}>
                      {r.comuna ?? 'Sin dato'}
                      {r.region && <span className="block text-xs opacity-60">{r.region}</span>}
                    </td>
                    <td className={TD}>
                      {r.customerName ?? 'Sin dato'}
                      {r.customerEmail && <span className="block text-xs opacity-60">{r.customerEmail}</span>}
                    </td>
                    <td className={TD}>{r.pedido ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs opacity-60">
          Los montos pagados incluyen IVA y ya descuentan los códigos. Flow cobra una comisión por pedido, que aquí se
          reparte entre sus productos, el despacho y el recargo según lo pagado por cada uno.
        </p>
      </div>
    </div>
  );
}
