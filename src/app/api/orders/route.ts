import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { getSiteSettings, mapOrderRow } from '@/lib/data';
import { buildWhatsAppLink, buildWhatsAppOrderMessage } from '@/lib/format';
import {
  checkCheckoutRateLimit,
  extractClientIp,
  recordCheckoutRateHit,
  verifyCheckoutChallenge,
} from '@/lib/checkout-guard';
import type { OrderCartItem } from '@/types/studio';
import type { Json } from '@/types/database';

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, 'Nama pemesan wajib diisi.').max(120),
  customer_phone: z.string().trim().min(7, 'Nomor WhatsApp tidak valid.').max(30),
  brand_name: z.string().trim().max(120).optional().default(''),
  drive_link: z.string().trim().max(500).optional().default(''),
  deadline: z.string().trim().max(100).optional().default('Normal (5–7 Hari Kerja)'),
  brief_notes: z.string().trim().max(2000).optional().default(''),
  verification_token: z.string().trim().min(10, 'Verifikasi keamanan diperlukan.').max(2000),
  verification_answer: z.string().trim().min(1, 'Jawaban verifikasi wajib diisi.').max(32),
  company_website: z.string().optional().default(''),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        qty: z.coerce.number().int().min(1).max(99),
      })
    )
    .min(1, 'Minimal pilih 1 layanan di keranjang.'),
});

function generateOrderCode(): { id: string; orderCode: string } {
  const num = Math.floor(2500 + Math.random() * 7499);
  const suffix = Date.now().toString(36).slice(-2).toUpperCase();
  const orderCode = `#AND-${num}${suffix}`;
  const id = `and-${num}${suffix.toLowerCase()}`;
  return { id, orderCode };
}

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { searchParams } = new URL(request.url);
  const stage = searchParams.get('stage');
  const queryText = searchParams.get('q')?.trim().toLowerCase() ?? '';

  let dbQuery = guard.supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (stage && stage !== 'all') {
    dbQuery = dbQuery.eq('workflow_stage', stage);
  }

  const { data, error } = await dbQuery;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let mapped = (data ?? []).map(mapOrderRow);
  if (queryText) {
    mapped = mapped.filter(
      (o) =>
        o.customer_name.toLowerCase().includes(queryText) ||
        o.service_summary.toLowerCase().includes(queryText) ||
        o.order_code.toLowerCase().includes(queryText) ||
        o.customer_phone.toLowerCase().includes(queryText)
    );
  }

  return NextResponse.json({ orders: mapped });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Mohon lengkapi data pemesanan dengan benar.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // 1. Reject bot submissions that filled invisible honeypot field
  if (d.company_website && d.company_website.trim().length > 0) {
    return NextResponse.json(
      { error: 'Permintaan tidak valid.' },
      { status: 400 }
    );
  }

  // 2. Enforce burst cooldown & rolling rate limit per IP / phone number
  const clientIp = extractClientIp(request);
  const rateCheck = checkCheckoutRateLimit(clientIp, d.customer_phone);
  if (!rateCheck.ok) {
    return NextResponse.json(
      { error: rateCheck.error, retry_after: rateCheck.retryAfterSec },
      {
        status: 429,
        headers: { 'Retry-After': String(rateCheck.retryAfterSec) },
      }
    );
  }

  // 3. Verify server-signed single-use human challenge token (HMAC-SHA256 + timing + replay protection)
  const challengeCheck = verifyCheckoutChallenge(d.verification_token, d.verification_answer);
  if (!challengeCheck.ok) {
    return NextResponse.json(
      { error: challengeCheck.error, code: 'CHALLENGE_FAILED' },
      { status: challengeCheck.status }
    );
  }

  const supabase = await createClient();

  // Fetch authoritative service catalog from Supabase so pricing cannot be spoofed client-side
  const requestedIds = Array.from(new Set(d.items.map((item) => item.id)));
  const { data: catalogRows, error: catalogError } = await supabase
    .from('services')
    .select('id, title, package, price, original_price, is_active')
    .in('id', requestedIds)
    .eq('is_active', true);

  if (catalogError) {
    return NextResponse.json({ error: catalogError.message }, { status: 500 });
  }

  const catalogMap = new Map((catalogRows ?? []).map((row) => [row.id, row]));
  const verifiedItems: OrderCartItem[] = [];

  for (const item of d.items) {
    const svc = catalogMap.get(item.id);
    if (!svc) {
      return NextResponse.json(
        { error: `Layanan "${item.id}" tidak tersedia atau sudah nonaktif.` },
        { status: 400 }
      );
    }
    const sellingPrice = Number(svc.price);
    const origPrice =
      svc.original_price !== null &&
      svc.original_price !== undefined &&
      Number(svc.original_price) > sellingPrice
        ? Number(svc.original_price)
        : null;
    verifiedItems.push({
      id: svc.id,
      name: svc.package || svc.title,
      price: sellingPrice,
      original_price: origPrice,
      qty: item.qty,
    });
  }

  const total = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const normalSubtotal = verifiedItems.reduce(
    (sum, item) => sum + (item.original_price && item.original_price > item.price ? item.original_price : item.price) * item.qty,
    0
  );
  const discount = Math.max(0, normalSubtotal - total);
  const subtotal = normalSubtotal;
  const settings = await getSiteSettings();
  const dpPercent = settings.pages_copy.checkout_dp_percent ?? 50;
  const dpAmount = Math.round(total * (dpPercent / 100));
  const serviceSummary = verifiedItems
    .map((item) => (item.qty > 1 ? `${item.name} (${item.qty}x)` : item.name))
    .join(' + ');

  const { id, orderCode } = generateOrderCode();
  const whatsappMessage = buildWhatsAppOrderMessage({
    orderCode,
    items: verifiedItems,
    totalAmount: total,
    dpAmount,
    dpPercent,
    customerName: d.customer_name,
    driveLink: d.drive_link,
    customerPhone: d.customer_phone,
    deadline: d.deadline,
    notes: d.brief_notes,
  });

  // Note: intentionally omit .select() so anon INSERT works strictly under RLS without granting anon SELECT on orders
  const { error: insertError } = await supabase.from('orders').insert({
    id,
    order_code: orderCode,
    customer_name: d.customer_name,
    customer_phone: d.customer_phone,
    brand_name: d.brand_name || null,
    deadline: d.deadline,
    reference_link: d.drive_link || null,
    drive_link: d.drive_link,
    brief_notes: d.brief_notes || null,
    service_summary: serviceSummary,
    whatsapp_message: whatsappMessage,
    items: verifiedItems as unknown as NonNullable<Json>,
    subtotal,
    discount,
    total,
    dp_amount: dpAmount,
    status: 'pending_wa',
    status_label: 'Menunggu DP',
    workflow_stage: 'Menunggu DP',
  });

  if (insertError) {
    return NextResponse.json(
      { error: 'Gagal menyimpan pesanan ke database: ' + insertError.message },
      { status: 500 }
    );
  }

  recordCheckoutRateHit(clientIp, d.customer_phone);
  const whatsappUrl = buildWhatsAppLink(settings.wa_number, whatsappMessage);

  return NextResponse.json(
    {
      order: {
        id,
        order_code: orderCode,
        customer_name: d.customer_name,
        service_summary: serviceSummary,
        subtotal,
        dp_amount: dpAmount,
        total,
        workflow_stage: 'Menunggu DP',
      },
      whatsapp_message: whatsappMessage,
      whatsapp_url: whatsappUrl,
    },
    { status: 201 }
  );
}
