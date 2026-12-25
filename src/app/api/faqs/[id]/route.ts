import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapFaqRow } from '@/lib/data';

const updateFaqSchema = z.object({
  question: z.string().trim().min(5).max(400).optional(),
  answer: z.string().trim().min(5).max(2000).optional(),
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

  const parsed = updateFaqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pembaruan FAQ tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from('faqs')
    .update(parsed.data)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'FAQ tidak ditemukan.' }, { status: 404 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.faqs]);
  return NextResponse.json({ item: mapFaqRow(data) });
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
  const { error } = await guard.supabase.from('faqs').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.faqs]);
  return NextResponse.json({ deleted: true, id });
}
