import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import type { AdminUserProfile } from '@/types/studio';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              const isClearing = value === '' || options?.maxAge === 0;
              if (isClearing || name.includes('code-verifier')) {
                cookieStore.set(name, value, options);
              } else {
                // Keep admin auth cookies as browser-session-only (no persistent maxAge/expires)
                const { maxAge: _m, expires: _e, ...sessionOptions } = options ?? {};
                cookieStore.set(name, value, sessionOptions);
              }
            });
          } catch {
            // Ignored when called from a Server Component; middleware handles cookie refresh.
          }
        },
      },
    }
  );
}

export async function requireAdmin(): Promise<
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; admin: AdminUserProfile }
  | { ok: false; status: 401 | 403; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, status: 401, error: 'Autentikasi admin diperlukan.' };
  }

  const { data: adminRow, error: adminError } = await supabase
    .from('admin_users')
    .select('user_id, email, display_name, role_title, avatar_url')
    .eq('user_id', user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    return { ok: false, status: 403, error: 'Akun ini tidak memiliki hak akses admin.' };
  }

  return {
    ok: true,
    supabase,
    admin: {
      user_id: adminRow.user_id,
      email: adminRow.email,
      display_name: adminRow.display_name,
      role_title: adminRow.role_title,
      avatar_url: adminRow.avatar_url,
    },
  };
}
