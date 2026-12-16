import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { mapInquiryRow } from '@/lib/data';
import { SERVICE_INQUIRY_LABELS } from '@/lib/format';

const createInquirySchema = z.object({
  first_name: z.string().trim().min(1, 'Nama depan wajib diisi.').max(80),
  last_name: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().email('Alamat email tidak valid.').max(140),
  whatsapp: z.string().trim().max(30).optional().default(''),
  brand_name: z.string().trim().max(120).optional().default(''),
  service_needed: z.string().trim().max(60).optional().default('edit-video'),
  project_details: z.string().trim().max(2000).optional().default(''),
  source_page: z.string().trim().max(100).optional().default('/'),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { data, error } = await guard.supabase
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ inquiries: (data ?? []).map(mapInquiryRow) });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Mohon periksa kembali data formulir Anda.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const serviceLabel = SERVICE_INQUIRY_LABELS[d.service_needed] ?? d.service_needed;
  const id = crypto.randomUUID();
  const supabase = await createClient();

  // Omit .select() so anon INSERT succeeds under strict RLS without exposing inquiries to anon
  const { error } = await supabase.from('inquiries').insert({
    id,
    first_name: d.first_name,
    last_name: d.last_name,
    email: d.email,
    whatsapp: d.whatsapp,
    brand_name: d.brand_name,
    service_needed: d.service_needed,
    service_label: serviceLabel,
    project_details: d.project_details,
    status: 'new',
    source_page: d.source_page,
  });

  if (error) {
    return NextResponse.json(
      { error: 'Gagal mengirim pesan kolaborasi: ' + error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      id,
      status: 'new',
      message: 'Terima kasih! Pesan Anda telah diterima oleh tim ANINDITA.',
    },
    { status: 201 }
  );
}
