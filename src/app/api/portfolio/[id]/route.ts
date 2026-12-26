import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapPortfolioRow } from '@/lib/data';

const updatePortfolioSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  category_slug: z.enum(['3d', 'produksi', 'editing']).optional(),
  badge: z.string().trim().max(60).optional(),
  client: z.string().trim().max(100).optional(),
  year: z.string().trim().max(10).optional(),
  media_url: z.string().trim().max(2000).optional(),
  description: z.string().trim().max(800).optional(),
  metric_1_value: z.string().trim().max(40).optional(),
  metric_1_label: z.string().trim().max(60).optional(),
  metric_2_value: z.string().trim().max(40).optional(),
  metric_2_label: z.string().trim().max(60).optional(),
  is_featured_home: z.boolean().optional(),
  is_published: z.boolean().optional(),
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

  const parsed = updatePortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pembaruan portofolio tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from('portfolio')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Portofolio tidak ditemukan.' }, { status: 404 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.portfolio]);
  return NextResponse.json({ item: mapPortfolioRow(data) });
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
  const { error } = await guard.supabase.from('portfolio').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.portfolio]);
  return NextResponse.json({ deleted: true, id });
}
