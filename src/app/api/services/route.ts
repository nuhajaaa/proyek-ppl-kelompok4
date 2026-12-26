import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapServiceRow } from '@/lib/data';
import { formatRupiah, slugifyId } from '@/lib/format';

const createServiceSchema = z.object({
  id: z.string().trim().min(2).max(60).optional(),
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(140).optional().default(''),
  short_desc: z.string().trim().max(500).optional().default(''),
  price: z.coerce.number().int().min(0),
  original_price: z
    .union([z.null(), z.literal(''), z.coerce.number().int().min(0)])
    .optional()
    .transform((v) => (v === '' || v === undefined || v === null || v === 0 ? null : v)),
  promo_badge: z.string().trim().max(60).optional().default(''),
  is_discount_highlight: z.boolean().optional().default(false),
  price_label: z.string().trim().max(60).optional(),
  package: z.string().trim().max(120).optional(),
  estimate: z.string().trim().max(80).optional().default('2–3 Hari Kerja'),
  icon: z.string().trim().max(60).optional(),
  media_url: z.string().trim().max(2000).optional().default(''),
  category: z.enum(['editing', 'produksi', '3d', 'bundling', 'sewa-alat']).optional().default('editing'),
  category_label: z.string().trim().max(60).optional().default('Video & Motion'),
  service_type: z.enum(['satuan', 'bundling']).optional().default('satuan'),
  unit_label: z.string().trim().max(40).optional(),
  features: z.array(z.string().trim().min(1)).optional().default([]),
  is_popular: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
  cta_label: z.string().trim().max(80).optional().default('Masukkan ke Keranjang'),
  sort_order: z.coerce.number().int().optional().default(10),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeAll = searchParams.get('all') === '1';

  if (includeAll) {
    const guard = await requireAdmin();
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error }, { status: guard.status });
    }
    const { data, error } = await guard.supabase
      .from('services')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ services: (data ?? []).map(mapServiceRow) });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ services: (data ?? []).map(mapServiceRow) });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data layanan tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const isRental = d.category === 'sewa-alat';
  const id = d.id ? slugifyId(d.id) : `${slugifyId(d.title)}-${Date.now().toString(36).slice(-4)}`;

  const { data, error } = await guard.supabase
    .from('services')
    .insert({
      id,
      title: d.title,
      subtitle: d.subtitle || (isRental ? 'Sewa Alat' : d.category_label),
      short_desc:
        d.short_desc ||
        (isRental
          ? `Sewa peralatan ${d.title} oleh ANINDITA Creative Studio.`
          : `Layanan kreatif ${d.title} oleh ANINDITA Creative Studio.`),
      price: d.price,
      original_price: d.original_price ?? null,
      promo_badge: d.promo_badge,
      is_discount_highlight: d.is_discount_highlight,
      price_label: d.price_label || (d.service_type === 'bundling' ? formatRupiah(d.price) : 'Mulai dari'),
      package: d.package || d.title,
      estimate: d.estimate,
      icon: d.icon || (isRental ? 'photo_camera' : 'movie_edit'),
      media_url: d.media_url,
      category: d.category,
      category_label: d.category_label || (isRental ? 'Sewa Alat' : 'Video & Motion'),
      service_type: d.service_type,
      unit_label:
        d.unit_label || (isRental ? '/ hari' : d.service_type === 'bundling' ? '/ paket' : '/ layanan'),
      features: d.features,
      is_popular: d.is_popular,
      is_active: d.is_active,
      cta_label: d.cta_label,
      sort_order: d.sort_order,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Gagal menambah layanan.' }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.services]);
  return NextResponse.json({ service: mapServiceRow(data) }, { status: 201 });
}
