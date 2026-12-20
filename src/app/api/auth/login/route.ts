import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Email atau kata sandi tidak valid.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (signInError || !data.user) {
    return NextResponse.json(
      { error: 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.' },
      { status: 401 }
    );
  }

  const { data: adminRow, error: adminError } = await supabase
    .from('admin_users')
    .select('user_id, email, display_name, role_title')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: 'Akun ini tidak terdaftar sebagai admin studio ANINDITA.' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    admin: adminRow,
  });
}
