import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/server';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Form upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  const folderRaw = String(formData.get('folder') || 'uploads').replace(/[^a-z0-9-_]/gi, '');
  const folder = folderRaw || 'uploads';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File gambar wajib dipilih.' }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Format file harus berupa gambar (PNG, JPG, WebP, SVG, GIF).' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Ukuran file maksimal 10MB.' }, { status: 400 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await guard.supabase.storage
    .from('media')
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: 'Gagal mengunggah file ke Supabase Storage: ' + uploadError.message },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = guard.supabase.storage.from('media').getPublicUrl(filePath);

  return NextResponse.json(
    {
      path: filePath,
      url: publicUrlData.publicUrl,
    },
    { status: 201 }
  );
}
