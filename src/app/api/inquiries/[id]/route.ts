import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { mapInquiryRow } from '@/lib/data';

const updateInquirySchema = z.object({
  status: z.enum(['new', 'replied', 'archived']),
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

  const parsed = updateInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Status pesan tidak valid.' }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from('inquiries')
    .update({ status: parsed.data.status })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Pesan tidak ditemukan.' }, { status: 404 });

  return NextResponse.json({ inquiry: mapInquiryRow(data) });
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
  const { error } = await guard.supabase.from('inquiries').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ deleted: true, id });
}
