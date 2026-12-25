import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapTestimonialRow } from '@/lib/data';

const updateTestimonialSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.string().trim().max(120).optional(),
  company: z.string().trim().max(100).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  quote: z.string().trim().min(5).max(800).optional(),
  avatar_url: z.string().trim().max(1000).optional(),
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

  const parsed = updateTestimonialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pembaruan testimoni tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from('testimonials')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Testimoni tidak ditemukan.' }, { status: 404 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.testimonials]);
  return NextResponse.json({ item: mapTestimonialRow(data) });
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
  const { error } = await guard.supabase.from('testimonials').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.testimonials]);
  return NextResponse.json({ deleted: true, id });
}
