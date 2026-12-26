import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/supabase/server';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
]);

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-m4v',
]);

const VIDEO_EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogg: 'video/ogg',
  ogv: 'video/ogg',
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

function sanitizeFolder(raw: unknown): string {
  const cleaned = String(raw || 'uploads').replace(/[^a-z0-9-_]/gi, '');
  return cleaned || 'uploads';
}

function resolveMimeType(fileType: string, fileName: string): string {
  const normalized = (fileType || '').toLowerCase().trim();
  if (ALLOWED_IMAGE_TYPES.has(normalized) || ALLOWED_VIDEO_TYPES.has(normalized)) {
    return normalized === 'video/x-m4v' ? 'video/mp4' : normalized;
  }
  const ext = fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  if (VIDEO_EXT_TO_MIME[ext]) {
    return VIDEO_EXT_TO_MIME[ext];
  }
  return normalized;
}

function validateUploadMeta(
  mimeType: string,
  size: number,
  allowVideo: boolean
): { ok: true; isVideo: boolean } | { ok: false; error: string } {
  const isImage = ALLOWED_IMAGE_TYPES.has(mimeType);
  const isVideo = ALLOWED_VIDEO_TYPES.has(mimeType);

  if (isImage) {
    if (size > MAX_IMAGE_BYTES) {
      return { ok: false, error: 'Ukuran file gambar maksimal 10MB.' };
    }
    return { ok: true, isVideo: false };
  }

  if (isVideo && allowVideo) {
    if (size > MAX_VIDEO_BYTES) {
      return {
        ok: false,
        error:
          'Ukuran file video maksimal 50MB. Untuk video lebih besar, unggah ke YouTube / Google Drive lalu tempel tautannya.',
      };
    }
    return { ok: true, isVideo: true };
  }

  return {
    ok: false,
    error: allowVideo
      ? 'Format file harus berupa gambar (PNG, JPG, WebP, GIF) atau video (MP4, WebM, MOV).'
      : 'Format file harus berupa gambar (PNG, JPG, WebP, SVG, GIF).',
  };
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const contentTypeHeader = request.headers.get('content-type') || '';

  // Mode 1: Issue a signed direct-to-Supabase upload URL (ideal for larger portfolio videos)
  if (contentTypeHeader.includes('application/json')) {
    let body: {
      mode?: string;
      folder?: string;
      filename?: string;
      contentType?: string;
      size?: number;
      allowVideo?: boolean;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
    }

    const folder = sanitizeFolder(body.folder);
    const filename = String(body.filename || 'media.mp4');
    const size = Number(body.size || 0);
    const allowVideo = Boolean(body.allowVideo) || folder === 'portfolio';
    const mimeType = resolveMimeType(String(body.contentType || ''), filename);

    const check = validateUploadMeta(mimeType, size, allowVideo);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const ext =
      filename.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
      (check.isVideo ? 'mp4' : 'png');
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { data: signed, error: signedErr } = await guard.supabase.storage
      .from('media')
      .createSignedUploadUrl(filePath, { upsert: true });

    if (signedErr || !signed) {
      return NextResponse.json(
        { error: 'Gagal menyiapkan tautan unggah video: ' + (signedErr?.message || '') },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = guard.supabase.storage.from('media').getPublicUrl(filePath);

    return NextResponse.json(
      {
        path: filePath,
        token: signed.token,
        signedUrl: signed.signedUrl,
        contentType: mimeType,
        url: publicUrlData.publicUrl,
      },
      { status: 201 }
    );
  }

  // Mode 2: Standard multipart FormData upload
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Form upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  const folder = sanitizeFolder(formData.get('folder'));
  const allowVideo = String(formData.get('allowVideo') || '') === '1' || folder === 'portfolio';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File wajib dipilih.' }, { status: 400 });
  }

  const mimeType = resolveMimeType(file.type, file.name);
  const check = validateUploadMeta(mimeType, file.size, allowVideo);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const ext =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    (check.isVideo ? 'mp4' : 'png');
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await guard.supabase.storage
    .from('media')
    .upload(filePath, buffer, {
      contentType: mimeType,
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
      mediaType: check.isVideo ? 'video' : 'image',
    },
    { status: 201 }
  );
}
