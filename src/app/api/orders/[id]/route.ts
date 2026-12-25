import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { mapOrderRow } from '@/lib/data';
import { mapStageToDbStatus } from '@/lib/format';
import type { OrderWorkflowStage } from '@/types/studio';

const updateOrderSchema = z.object({
  workflow_stage: z
    .enum(['Menunggu DP', 'Proses Produksi', 'Revisi', 'Selesai', 'Dibatalkan'])
    .optional(),
  brief_notes: z.string().trim().max(2000).optional(),
  drive_link: z.string().trim().max(500).optional(),
  deadline: z.string().trim().max(100).optional(),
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

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pembaruan pesanan tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.workflow_stage) {
    const stage = parsed.data.workflow_stage as OrderWorkflowStage;
    patch.workflow_stage = stage;
    patch.status_label = stage;
    patch.status = mapStageToDbStatus(stage);
  }
  if (parsed.data.brief_notes !== undefined) patch.brief_notes = parsed.data.brief_notes;
  if (parsed.data.drive_link !== undefined) {
    patch.drive_link = parsed.data.drive_link;
    patch.reference_link = parsed.data.drive_link;
  }
  if (parsed.data.deadline !== undefined) patch.deadline = parsed.data.deadline;

  const { data, error } = await guard.supabase
    .from('orders')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.stats]);
  return NextResponse.json({ order: mapOrderRow(data) });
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
  const { error } = await guard.supabase.from('orders').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.stats]);
  return NextResponse.json({ deleted: true, id });
}
