import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapTestimonialRow } from '@/lib/data';
import { slugifyId } from '@/lib/format';

const createTestimonialSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().max(120).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  rating: z.coerce.number().int().min(1).max(5).optional().default(5),
  quote: z.string().trim().min(5).max(800),
  avatar_url: z.string().trim().max(1000).optional().default(''),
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
      .from('testimonials')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ testimonials: (data ?? []).map(mapTestimonialRow) });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ testimonials: (data ?? []).map(mapTestimonialRow) });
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

  const parsed = createTestimonialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data testimoni tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const id = `testi-${slugifyId(d.name)}-${Date.now().toString(36).slice(-4)}`;

  const { data, error } = await guard.supabase
    .from('testimonials')
    .insert({
      id,
      name: d.name,
      role: d.role,
      company: d.company,
      rating: d.rating,
      quote: d.quote,
      avatar_url: d.avatar_url,
      is_published: d.is_published,
      sort_order: d.sort_order,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Gagal menambah testimoni.' }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.testimonials]);
  return NextResponse.json({ item: mapTestimonialRow(data) }, { status: 201 });
}
