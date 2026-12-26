import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Still wipe auth cookies below even if remote signOut encounters a network hiccup
  }

  const cookieStore = await cookies();
  const response = NextResponse.json(
    { ok: true },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      },
    }
  );

  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.startsWith('sb-') && !cookie.name.includes('code-verifier')) {
      response.cookies.set(cookie.name, '', { path: '/', maxAge: 0 });
    }
  }

  return response;
}
