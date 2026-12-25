import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/server';
import { mapOrderRow } from '@/lib/data';
import { generateOrderInvoicePdf } from '@/lib/invoice-pdf';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await context.params;
  const { data, error } = await guard.supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  }

  const order = mapOrderRow(data);

  // Enrich order items with live original_price from services catalog when not stored on legacy orders
  const itemIds = Array.from(new Set(order.items.map((it) => it.id).filter(Boolean)));
  if (itemIds.length > 0) {
    const { data: svcRows } = await guard.supabase
      .from('services')
      .select('id, price, original_price')
      .in('id', itemIds);

    if (svcRows && svcRows.length > 0) {
      const svcMap = new Map(svcRows.map((s) => [s.id, s]));
      order.items = order.items.map((item) => {
        if (item.original_price && item.original_price > item.price) {
          return item;
        }
        const svc = svcMap.get(item.id);
        const orig =
          svc?.original_price !== null &&
          svc?.original_price !== undefined &&
          Number(svc.original_price) > item.price
            ? Number(svc.original_price)
            : null;
        return { ...item, original_price: orig };
      });

      const computedNormalSubtotal = order.items.reduce(
        (sum, it) =>
          sum +
          (it.original_price && it.original_price > it.price ? it.original_price : it.price) *
            it.qty,
        0
      );
      const computedDiscount = Math.max(0, computedNormalSubtotal - order.total);
      if (computedDiscount > 0 && order.discount === 0) {
        order.subtotal = computedNormalSubtotal;
        order.discount = computedDiscount;
      }
    }
  }

  const pdfBytes = await generateOrderInvoicePdf(order);

  const safeCode = (order.order_code || order.id).replace(/[^a-zA-Z0-9-_]/g, '');
  const safeCustomer = (order.customer_name || 'Klien')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const filename = `INVOICE-${safeCode}${safeCustomer ? `-${safeCustomer}` : ''}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
