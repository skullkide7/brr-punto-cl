import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { notFound } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getQuote } from '@/lib/quotes';
import { COMPANY } from '@/lib/company';
import { BANK_ACCOUNT } from '@/lib/bank-account';
import { formatCLP } from '@/lib/format';
import PrintQuoteButton from '@/components/account/PrintQuoteButton';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function formatDateCL(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('es-CL', { timeZone: 'America/Santiago' });
}

function validUntilText(iso: string): string {
  const d = new Date(iso);
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return `Hasta ${MESES[next.getUTCMonth()]} de ${next.getUTCFullYear()}.`;
}

function firstName(contacto: string): string {
  return contacto.trim().split(/\s+/)[0] || contacto;
}

const box = 'rounded-xl border border-foreground/20 print:rounded-none';
const th = 'px-3 py-2 text-left text-xs font-bold uppercase tracking-wide';
const td = 'px-3 py-2 align-top';
const num = 'text-right tabular-nums';

export default async function QuotePrintPage({ params }: { params: { number: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isAdmin) return notFound();

  const number = Number(params.number);
  const quote = Number.isFinite(number) ? await getQuote(number) : null;
  if (!quote) return notFound();

  const { client, lines, shipping, totals } = quote;

  return (
    <div className="mx-auto max-w-3xl bg-white px-8 py-10 text-foreground print:max-w-none print:px-1 print:py-0">
      <PrintQuoteButton />

      {/* Página 1 */}
      <section className="break-after-page">
        <header className="mb-6 flex items-start justify-between border-b border-foreground/20 pb-4">
          <div>
            <img src="/images/brr-logo.png" alt="Brr" className="h-28 w-auto" />
          </div>
          <div className="text-right">
            <h1 className="text-3xl font-black">Cotización</h1>
            <p className="text-sm text-foreground/70">Productos sanitarios orgánicos y premium para felinos</p>
            <p className="mt-2 text-sm font-bold">N.º COT-{quote.number}</p>
            <p className="text-xs text-foreground/70">Fecha de emisión: {formatDateCL(quote.createdAt)}</p>
          </div>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-4 print:break-inside-avoid-page">
          <div className={box}>
            <div className="bg-sage/15 px-3 py-2 text-xs font-bold uppercase tracking-wide">Cliente</div>
            <div className="space-y-1 px-3 py-3 text-sm">
              <p>Razón social: {client.razonSocial}</p>
              <p>RUT: {client.rut || ''}</p>
              <p>Giro: {client.giro || ''}</p>
              <p>Contacto: {client.contacto}</p>
              <p>Teléfono / correo: {client.telefono}{client.telefono && client.correo ? ' / ' : ''}{client.correo}</p>
              <p>
                Dirección de despacho: {client.direccion ? `${client.direccion}, ` : ''}
                {client.comunaName}
              </p>
            </div>
          </div>
          <div className={box}>
            <div className="bg-sage/15 px-3 py-2 text-xs font-bold uppercase tracking-wide">Proveedor</div>
            <div className="space-y-1 px-3 py-3 text-sm">
              <p>Razón social: {COMPANY.razonSocial}</p>
              <p>RUT: {COMPANY.rut}</p>
              <p>Marca: {COMPANY.marca}</p>
              <p>Teléfono / WhatsApp: {COMPANY.telefono}</p>
              <p>Correo: {COMPANY.correo}</p>
              <p>
                Web / Instagram: {COMPANY.web} · {COMPANY.instagram}
              </p>
            </div>
          </div>
        </div>

        <p className="mb-4 text-sm">
          Estimado/a {firstName(client.contacto)}:
          <br />
          Junto con saludar, presentamos nuestra cotización mayorista de productos sanitarios orgánicos y premium
          para felinos BRR, para su venta en tiendas y canales de distribución de productos para mascotas.
        </p>

        <h2 className="mb-2 text-lg font-black">Detalle de la cotización</h2>
        <table className="mb-4 w-full overflow-hidden rounded-xl border border-foreground/20 text-sm print:break-inside-avoid-page print:overflow-visible print:rounded-none">
          <thead className="bg-sage/15">
            <tr>
              <th className={th}>Producto</th>
              <th className={th}>Código EAN-13</th>
              <th className={`${th} ${num}`}>Cant.</th>
              <th className={`${th} ${num}`}>Precio unit.</th>
              <th className={`${th} ${num}`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.varietyId} className="border-t border-foreground/20">
                <td className={td}>
                  <span className="font-bold">{line.title}</span>
                  <span className="block text-xs text-foreground/70">{line.subtitle}</span>
                </td>
                <td className={td}>{line.ean || '—'}</td>
                <td className={`${td} ${num}`}>{line.quantity}</td>
                <td className={`${td} ${num}`}>{formatCLP(line.unitPriceNet)}</td>
                <td className={`${td} ${num} font-bold`}>{formatCLP(line.totalNet)}</td>
              </tr>
            ))}
            <tr className="border-t border-foreground/20">
              <td className={td}>{shipping.label}</td>
              <td className={td}>—</td>
              <td className={`${td} ${num}`}>1</td>
              <td className={`${td} ${num}`}>{formatCLP(shipping.net)}</td>
              <td className={`${td} ${num} font-bold`}>{formatCLP(shipping.net)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="border-t border-foreground/20">
              <td colSpan={4} className={`${td} ${num} font-bold`}>Valor neto</td>
              <td className={`${td} ${num} font-bold`}>{formatCLP(totals.net)}</td>
            </tr>
            <tr>
              <td colSpan={4} className={`${td} ${num}`}>IVA (19 %)</td>
              <td className={`${td} ${num}`}>{formatCLP(totals.iva)}</td>
            </tr>
            <tr className="bg-foreground text-background">
              <td colSpan={4} className={`${td} ${num} font-black`}>Total con IVA incluido</td>
              <td className={`${td} ${num} font-black`}>{formatCLP(totals.total)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="mb-6 print:break-inside-avoid-page">
          <h2 className="mb-2 text-lg font-black">Condiciones comerciales</h2>
          <table className="w-full overflow-hidden rounded-xl border border-foreground/20 text-sm print:overflow-visible print:rounded-none">
            <tbody>
              <tr className="border-b border-foreground/20">
                <td className="w-48 px-3 py-2 font-bold">Pedido mínimo</td>
                <td className="px-3 py-2">10 unidades.</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-48 px-3 py-2 font-bold">Vigencia de precios</td>
                <td className="px-3 py-2">{validUntilText(quote.createdAt)}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-48 px-3 py-2 font-bold">Despacho</td>
                <td className="px-3 py-2">
                  {shipping.tipoEnvio === 'same_day'
                    ? 'Despacho mismo día dentro de la Región Metropolitana. Valor indicado en el detalle.'
                    : 'A todo Chile, sujeto a disponibilidad logística. Plazo estimado: 5 días hábiles. Valor indicado en el detalle.'}
                </td>
              </tr>
              <tr>
                <td className="w-48 px-3 py-2 font-bold">Forma de pago</td>
                <td className="px-3 py-2">Transferencia bancaria. El pedido se confirma una vez recibido el pago.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="print:break-inside-avoid-page">
          <h2 className="mb-2 text-lg font-black">Cómo confirmar el pedido</h2>
          <ol className="mb-6 list-decimal space-y-1 pl-5 text-sm">
            <li>
              Responda a {COMPANY.correo} o al WhatsApp {COMPANY.telefono} indicando el número de cotización.
            </li>
            <li>Envíe los datos de facturación y la dirección de despacho.</li>
            <li>Realice la transferencia a la cuenta indicada abajo y envíe el comprobante.</li>
          </ol>
        </div>

        <div className="print:break-inside-avoid-page">
          <h2 className="mb-2 text-lg font-black">Datos para transferencia bancaria</h2>
          <table className="w-full overflow-hidden rounded-xl border border-foreground/20 text-sm print:overflow-visible print:rounded-none">
            <tbody>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">Titular</td>
                <td className="px-3 py-2">{BANK_ACCOUNT.titular}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">RUT</td>
                <td className="px-3 py-2">{BANK_ACCOUNT.rut}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">Banco</td>
                <td className="px-3 py-2">{BANK_ACCOUNT.banco}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">Tipo de cuenta</td>
                <td className="px-3 py-2">{BANK_ACCOUNT.tipo}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">N.º de cuenta</td>
                <td className="px-3 py-2">{BANK_ACCOUNT.numero}</td>
              </tr>
              <tr className="border-b border-foreground/20">
                <td className="w-56 px-3 py-2 font-bold">Correo para comprobante</td>
                <td className="px-3 py-2">{COMPANY.correo}</td>
              </tr>
              <tr>
                <td className="w-56 px-3 py-2 font-bold">Asunto</td>
                <td className="px-3 py-2">N.º de cotización y nombre del cliente</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-sm">Agradecemos su interés en Brr y quedamos atentos a sus consultas.</p>
      </section>

      {/* Página final: características de las arenas, material de referencia que no cambia según la cotización. */}
      <section>
        <h2 className="mb-1 text-lg font-black">Características de nuestras arenas</h2>
        <p className="mb-3 text-sm text-foreground/70 print:mb-2">
          Las tres son aglomerantes, sin fragancias añadidas y vienen en bolsa con asa de 6 kg netos.
        </p>

        {[
          {
            n: '01',
            title: 'Bentonita Natural',
            image: '/images/productos/brr-bent-6kg.png',
            beneficios: [
              'Bentonita natural: un solo material declarado, fórmula simple.',
              'Buena absorción: ayuda a mantener el arenero seco.',
              'Buena aglomeración: grumos compactos; se retira solo la arena usada.',
              'Gránulos seleccionados: textura pareja en la bandeja.',
              'Mínima dispersión: se adhiere menos a las patas.',
              'Sin fragancia: opción neutra para hogares que evitan aromas.',
            ],
            tecnica: [
              'Composición: Bentonita natural (montmorillonita 59 %, cuarzo 41 %)',
              'Granulometría: 1 – 3,5 mm',
              'Color: Gris claro',
              'Fragancia: Sin fragancia',
              'Vida útil: 24 meses',
              'Origen: China · ISO 9001, BSCI',
            ],
          },
          {
            n: '02',
            title: 'Bentonita Premium',
            image: '/images/productos/brr-bent-premium-6kg.png',
            beneficios: [
              'Carbón activado: ayuda a neutralizar los malos olores del arenero.',
              'Aglomeración rápida: grumos firmes que no se deshacen.',
              'Alta absorción: arenero seco por más tiempo.',
              'Bajo polvo: menos polvo al verter.',
              'Sin perfume: sin fragancias añadidas.',
            ],
            tecnica: [
              'Composición: Bentonita sódica + carbón activado',
              'Granulometría: 0,5 – 2 mm',
              'Color: Gris oscuro',
              'Fragancia: Sin perfume',
              'Densidad: 0,80 – 1,00 g/ml',
              'Vida útil: 24 meses',
              'Origen: China · ISO 9001, BSCI, CE',
            ],
          },
          {
            n: '03',
            title: 'Tofu y Cassava',
            image: '/images/productos/brr-tofu-6kg.png',
            beneficios: [
              'Mezcla vegetal: alternativa de origen vegetal a las arenas minerales.',
              'Aglomeración superior: grumos firmes, limpieza rápida.',
              'Control de olores: 100% libre de olores.',
              'Bajo polvo: 100% libre de polvo.',
              'Bajo arrastre: menos arena por la casa.',
              'No se pega a la bandeja: cambio completo más rápido.',
            ],
            tecnica: [
              'Composición: Soja, almidón de maíz y cassava, fibra de guisante, goma guar',
              'Granulometría: 0,5 – 1,5 mm',
              'Color: Blanco natural',
              'Fragancia: Sin perfume',
              'Vida útil: 18 meses',
              'Origen: China · ISO 9001, BSCI, RoHS, CE',
            ],
          },
        ].map((p) => (
          <div key={p.n} className={`mb-3 overflow-hidden print:break-inside-avoid-page print:overflow-visible ${box}`}>
            <div className="bg-foreground px-3 py-1.5 text-sm font-bold text-background">
              {p.n} · {p.title}
            </div>
            <div className="grid grid-cols-[100px_1fr_1fr] gap-3 p-2.5 text-sm print:text-xs">
              <div className="flex items-center justify-center bg-sage/10 p-2">
                <img src={p.image} alt={p.title} className="h-auto max-h-28 w-full object-contain" />
              </div>
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-foreground/70">Beneficios</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {p.beneficios.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-foreground/70">Información técnica</p>
                <ul className="space-y-0.5">
                  {p.tecnica.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
