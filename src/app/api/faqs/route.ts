import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapFaqRow } from '@/lib/data';

const createFaqSchema = z.object({
  question: z.string().trim().min(5, 'Pertanyaan minimal 5 karakter.').max(400),
  answer: z.string().trim().min(5, 'Jawaban minimal 5 karakter.').max(2000),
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
      .from('faqs')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ faqs: (data ?? []).map(mapFaqRow) });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('faqs')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ faqs: (data ?? []).map(mapFaqRow) });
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

  const parsed = createFaqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data FAQ tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data, error } = await guard.supabase
    .from('faqs')
    .insert({
      question: d.question,
      answer: d.answer,
      is_published: d.is_published,
      sort_order: d.sort_order,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Gagal menambah FAQ.' }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.faqs]);
  return NextResponse.json({ item: mapFaqRow(data) }, { status: 201 });
}
