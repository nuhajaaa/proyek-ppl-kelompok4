import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';

const updateAdminProfileSchema = z.object({
  display_name: z.string().trim().min(2, 'Nama tampilan minimal 2 karakter.').max(80).optional(),
  role_title: z.string().trim().min(2, 'Jabatan minimal 2 karakter.').max(80).optional(),
  avatar_url: z.string().trim().max(1500).optional(),
});

export async function PATCH(request: Request) {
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

  const parsed = updateAdminProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data profil admin tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const patch: Record<string, string> = {};
  if (d.display_name !== undefined) patch.display_name = d.display_name;
  if (d.role_title !== undefined) patch.role_title = d.role_title;
  if (d.avatar_url !== undefined) patch.avatar_url = d.avatar_url;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ admin: guard.admin });
  }

  const { data, error } = await guard.supabase
    .from('admin_users')
    .update(patch)
    .eq('user_id', guard.admin.user_id)
    .select('user_id, email, display_name, role_title, avatar_url')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: 'Gagal memperbarui profil admin: ' + error.message },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: 'Profil admin tidak ditemukan atau tidak memiliki izin ubah.' },
      { status: 404 }
    );
  }

  return NextResponse.json({ admin: data });
}
