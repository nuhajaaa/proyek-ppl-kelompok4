import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapServiceRow } from '@/lib/data';

const updateServiceSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  subtitle: z.string().trim().max(140).optional(),
  short_desc: z.string().trim().max(500).optional(),
  price: z.coerce.number().int().min(0).optional(),
  original_price: z
    .union([z.null(), z.literal(''), z.coerce.number().int().min(0)])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === '' || v === 0 ? null : v)),
  promo_badge: z.string().trim().max(60).optional(),
  is_discount_highlight: z.boolean().optional(),
  price_label: z.string().trim().max(60).optional(),
  package: z.string().trim().max(120).optional(),
  estimate: z.string().trim().max(80).optional(),
  icon: z.string().trim().max(60).optional(),
  media_url: z.string().trim().max(2000).optional(),
  category: z.enum(['editing', 'produksi', '3d', 'bundling', 'sewa-alat']).optional(),
  category_label: z.string().trim().max(60).optional(),
  service_type: z.enum(['satuan', 'bundling']).optional(),
  unit_label: z.string().trim().max(40).optional(),
  features: z.array(z.string().trim().min(1)).optional(),
  is_popular: z.boolean().optional(),
  is_active: z.boolean().optional(),
  cta_label: z.string().trim().max(80).optional(),
  sort_order: z.coerce.number().int().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = updateServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pembaruan layanan tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from('services')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Layanan tidak ditemukan.' }, { status: 404 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.services]);
  return NextResponse.json({ service: mapServiceRow(data) });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await context.params;
  const { error } = await guard.supabase.from('services').delete().eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.services]);
  return NextResponse.json({ deleted: true, id });
}
