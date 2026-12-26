import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/types/database';

function isSessionAuthCookie(name: string): boolean {
  return name.startsWith('sb-') && !name.includes('code-verifier');
}

function clearSupabaseAuthCookies(request: NextRequest, response: NextResponse) {
  for (const cookie of request.cookies.getAll()) {
    if (isSessionAuthCookie(cookie.name)) {
      response.cookies.set(cookie.name, '', { path: '/', maxAge: 0 });
    }
  }
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;

  // Forward Supabase PKCE / OTP recovery params cleanly to /auth/callback if Supabase falls back to Site URL (/) or /admin/reset-password
  if (pathname === '/' || pathname === '/admin/reset-password') {
    const code = request.nextUrl.searchParams.get('code');
    const tokenHash = request.nextUrl.searchParams.get('token_hash');
    const type = request.nextUrl.searchParams.get('type');
    if (code || (tokenHash && type === 'recovery')) {
      const callbackUrl = request.nextUrl.clone();
      callbackUrl.pathname = '/auth/callback';
      if (!callbackUrl.searchParams.get('next')) {
        callbackUrl.searchParams.set('next', '/admin/reset-password');
      }
      return NextResponse.redirect(callbackUrl);
    }
  }

  const isAdminRoute = pathname.startsWith('/admin');
  const isLoginRoute = pathname === '/admin/login';
  const isResetRoute = pathname === '/admin/reset-password';
  const isLogoutApi = pathname === '/api/auth/logout';

  // Let /api/auth/logout execute immediately without wasting a getUser() roundtrip during pagehide
  if (isLogoutApi) {
    return supabaseResponse;
  }

  // Only run auth session checks for admin routes & admin API routes to keep public pages fast
  const needsAuthCheck =
    isAdminRoute ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/upload') ||
    (pathname.startsWith('/api/') && request.method !== 'GET');

  if (!needsAuthCheck) {
    return supabaseResponse;
  }

  const hasAuthCookie = request.cookies.getAll().some((c) => isSessionAuthCookie(c.name));

  // Visiting /admin/login always requires fresh login: clear any leftover session cookies instead of auto-entering /admin
  if (isLoginRoute) {
    if (hasAuthCookie) {
      clearSupabaseAuthCookies(request, supabaseResponse);
    }
    supabaseResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            const isClearing = value === '' || options?.maxAge === 0;
            if (isClearing || name.includes('code-verifier')) {
              supabaseResponse.cookies.set(name, value, options);
            } else {
              // Enforce session-only auth cookies so closing the browser always logs admin out
              const { maxAge: _m, expires: _e, ...sessionOptions } = options ?? {};
              supabaseResponse.cookies.set(name, value, sessionOptions);
            }
          });
        },
      },
    }
  );

  let user = null;

  if (hasAuthCookie) {
    // Use getUser() so middleware validates the live session against Supabase Auth
    // identically to requireAdmin() and never loops on revoked/stale JWTs.
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      // Clear stale/corrupted Supabase cookies so user can log in cleanly without loops
      clearSupabaseAuthCookies(request, supabaseResponse);
      user = null;
    } else {
      user = data.user;
    }
  }

  if (isAdminRoute && !isResetRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.searchParams.set('next', pathname);
    const redirectRes = NextResponse.redirect(url);
    redirectRes.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    if (hasAuthCookie) {
      clearSupabaseAuthCookies(request, redirectRes);
    }
    return redirectRes;
  }

  if (isAdminRoute) {
    // Disable browser & bfcache caching on admin pages so Back/Forward can never reveal a logged-out dashboard
    supabaseResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  }

  return supabaseResponse;
}
