import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';

const changePasswordSchema = z
  .object({
    mode: z.enum(['change', 'recovery']).default('change'),
    current_password: z.string().optional().default(''),
    new_password: z
      .string()
      .min(8, 'Kata sandi baru minimal 8 karakter.')
      .max(128, 'Kata sandi maksimal 128 karakter.'),
    confirm_password: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ['confirm_password'],
    message: 'Konfirmasi kata sandi tidak cocok dengan kata sandi baru.',
  })
  .refine(
    (data) => data.mode !== 'change' || data.current_password.trim().length > 0,
    {
      path: ['current_password'],
      message: 'Kata sandi saat ini wajib diisi.',
    }
  )
  .refine(
    (data) => data.mode !== 'change' || data.current_password !== data.new_password,
    {
      path: ['new_password'],
      message: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
    }
  );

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

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || 'Data kata sandi tidak valid.',
        field: String(firstIssue?.path?.[0] || ''),
      },
      { status: 400 }
    );
  }

  const { mode, current_password, new_password } = parsed.data;

  // For normal Change Password inside Admin Dashboard, always re-verify the current password
  if (mode === 'change') {
    const { error: verifyError } = await guard.supabase.auth.signInWithPassword({
      email: guard.admin.email,
      password: current_password,
    });

    if (verifyError) {
      return NextResponse.json(
        {
          error: 'Kata sandi saat ini tidak sesuai. Silakan periksa kembali.',
          field: 'current_password',
        },
        { status: 400 }
      );
    }
  }

  const { error: updateError } = await guard.supabase.auth.updateUser({
    password: new_password,
  });

  if (updateError) {
    const lower = updateError.message.toLowerCase();
    const friendly =
      lower.includes('different from the old') || lower.includes('same password')
        ? 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.'
        : lower.includes('weak') || lower.includes('short')
          ? 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.'
          : 'Gagal memperbarui kata sandi: ' + updateError.message;

    return NextResponse.json({ error: friendly, field: 'new_password' }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    message:
      mode === 'recovery'
        ? 'Kata sandi baru berhasil disimpan. Anda kini bisa masuk ke dashboard admin.'
        : 'Kata sandi akun admin berhasil diperbarui.',
  });
}
