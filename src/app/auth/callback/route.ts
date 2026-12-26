import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function sanitizeNextPath(rawNext: string | null, origin: string, host: string): string {
  const fallback = '/admin/reset-password';
  if (!rawNext) return fallback;
  try {
    const target = new URL(rawNext, origin);
    if (
      (target.protocol === 'http:' || target.protocol === 'https:') &&
      target.host === host &&
      !target.pathname.startsWith('//')
    ) {
      return `${target.pathname}${target.search}${target.hash}`;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin, host } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = sanitizeNextPath(searchParams.get('next'), origin, host);

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  const errorUrl = new URL('/admin/reset-password', origin);
  errorUrl.searchParams.set('error', 'expired');
  return NextResponse.redirect(errorUrl);
}
