import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { flowConfigured, getFlowPaymentFees } from '@/lib/flow';
import { listOrders } from '@/lib/orders';
import {
  findCheckoutForOrder,
  getSaleDetails,
  listPaidCheckouts,
  saleDetailFromCheckout,
  saveSaleDetail,
} from '@/lib/sale-details';
import { buildSaleRows } from '@/lib/sales-report';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Comisiones que se piden a Flow por carga; las que falten se completan al actualizar. */
const MAX_FEE_LOOKUPS = 40;
const FEE_CONCURRENCY = 8;

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 });
  }
  try {
    const [orders, details] = await Promise.all([listOrders(), getSaleDetails()]);

    const withoutDetail = orders.filter((o) => !details[o.id]);
    if (withoutDetail.length > 0) {
      const checkouts = await listPaidCheckouts();
      await Promise.all(
        withoutDetail.map(async (order) => {
          const checkout = findCheckoutForOrder(order, checkouts);
          if (!checkout) return;
          details[order.id] = saleDetailFromCheckout(checkout);
          await saveSaleDetail(order.id, details[order.id]);
        })
      );
    }

    if (flowConfigured()) {
      const pending = orders
        .filter((o) => details[o.id]?.flowOrder && !details[o.id].fees)
        .slice(0, MAX_FEE_LOOKUPS);
      for (let i = 0; i < pending.length; i += FEE_CONCURRENCY) {
        await Promise.all(
          pending.slice(i, i + FEE_CONCURRENCY).map(async ({ id }) => {
            try {
              const fees = await getFlowPaymentFees(details[id].flowOrder as number);
              if (!fees) return;
              details[id] = { ...details[id], fees };
              await saveSaleDetail(id, details[id]);
            } catch (err) {
              console.error('[ventas] No se pudo leer la comisión de Flow', id, err);
            }
          })
        );
      }
    }

    return NextResponse.json({ ok: true, rows: orders.flatMap((o) => buildSaleRows(o, details[o.id])) });
  } catch (err) {
    console.error('[ventas] No se pudo armar el reporte', err);
    return NextResponse.json({ ok: false, error: 'No se pudo cargar el reporte de ventas.' }, { status: 500 });
  }
}
