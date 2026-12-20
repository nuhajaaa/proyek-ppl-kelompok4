import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/types/database';

function clearSupabaseAuthCookies(request: NextRequest, response: NextResponse) {
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith('sb-')) {
      response.cookies.set(cookie.name, '', { path: '/', maxAge: 0 });
    }
  }
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith('/admin');
  const isLoginRoute = pathname === '/admin/login';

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
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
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

  if (isAdminRoute && !isLoginRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.searchParams.set('next', pathname);
    const redirectRes = NextResponse.redirect(url);
    if (hasAuthCookie) {
      clearSupabaseAuthCookies(request, redirectRes);
    }
    return redirectRes;
  }

  if (isLoginRoute && user) {
    // Verify the authenticated user is actually registered in admin_users before redirecting
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminRow) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.searchParams.delete('next');
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
