import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapPortfolioRow } from '@/lib/data';
import { slugifyId } from '@/lib/format';

const createPortfolioSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(100),
  category_slug: z.enum(['3d', 'produksi', 'editing']).optional().default('3d'),
  badge: z.string().trim().max(60).optional().default(''),
  client: z.string().trim().max(100).optional().default(''),
  year: z.string().trim().max(10).optional().default('2026'),
  media_url: z.string().trim().max(1000).optional().default(''),
  description: z.string().trim().max(800).optional().default(''),
  metric_1_value: z.string().trim().max(40).optional().default(''),
  metric_1_label: z.string().trim().max(60).optional().default(''),
  metric_2_value: z.string().trim().max(40).optional().default(''),
  metric_2_label: z.string().trim().max(60).optional().default(''),
  is_featured_home: z.boolean().optional().default(false),
  is_published: z.boolean().optional().default(true),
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
      .from('portfolio')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ portfolio: (data ?? []).map(mapPortfolioRow) });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('portfolio')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ portfolio: (data ?? []).map(mapPortfolioRow) });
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

  const parsed = createPortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data portofolio tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const id = `${slugifyId(d.title)}-${Date.now().toString(36).slice(-4)}`;

  const { data, error } = await guard.supabase
    .from('portfolio')
    .insert({
      id,
      title: d.title,
      category: d.category,
      category_slug: d.category_slug,
      badge: d.badge || d.category,
      client: d.client,
      year: d.year,
      media_url: d.media_url,
      description: d.description,
      metric_1_value: d.metric_1_value,
      metric_1_label: d.metric_1_label,
      metric_2_value: d.metric_2_value,
      metric_2_label: d.metric_2_label,
      is_featured_home: d.is_featured_home,
      is_published: d.is_published,
      sort_order: d.sort_order,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Gagal menambah portofolio.' }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.portfolio]);
  return NextResponse.json({ item: mapPortfolioRow(data) }, { status: 201 });
}
