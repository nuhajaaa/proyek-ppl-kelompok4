import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { extractClientIp } from '@/lib/checkout-guard';

const forgotSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
});

const COOLDOWN_MS = 30 * 1000; // 30 seconds between reset email requests per IP/email
const globalCooldown = globalThis as unknown as {
  __aninditaResetCooldown?: Map<string, number>;
};

function getCooldownMap(): Map<string, number> {
  if (!globalCooldown.__aninditaResetCooldown) {
    globalCooldown.__aninditaResetCooldown = new Map();
  }
  return globalCooldown.__aninditaResetCooldown;
}

function resolveRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Format email tidak valid.' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const ip = extractClientIp(request);
  const now = Date.now();
  const map = getCooldownMap();

  // Clean expired cooldown entries
  for (const [k, exp] of map.entries()) {
    if (exp <= now) map.delete(k);
  }

  const keys = [`ip:${ip}`, `email:${email}`];
  for (const key of keys) {
    const exp = map.get(key);
    if (exp && exp > now) {
      const waitSec = Math.max(1, Math.ceil((exp - now) / 1000));
      return NextResponse.json(
        {
          error: `Mohon tunggu ${waitSec} detik sebelum mengirim ulang email reset kata sandi.`,
          retry_after: waitSec,
        },
        { status: 429 }
      );
    }
  }

  const origin = resolveRequestOrigin(request);
  const redirectTo = `${origin}/auth/callback?next=/admin/reset-password`;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('rate limit') || lower.includes('too many') || error.status === 429) {
      return NextResponse.json(
        {
          error:
            'Terlalu banyak permintaan pengiriman email reset dalam waktu singkat. Coba lagi beberapa menit lagi.',
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: 'Gagal mengirim tautan reset kata sandi. Silakan coba lagi.' },
      { status: 500 }
    );
  }

  for (const key of keys) {
    map.set(key, now + COOLDOWN_MS);
  }

  // Generic success response prevents email enumeration while giving clear instructions
  return NextResponse.json({
    ok: true,
    message:
      'Jika email tersebut terdaftar sebagai akun admin, tautan reset kata sandi telah dikirim. Periksa kotak masuk atau folder Spam Anda.',
  });
}
