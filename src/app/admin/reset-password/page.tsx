import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminResetPasswordForm } from '@/components/AdminResetPasswordForm';
import { getSiteSettings } from '@/lib/data';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Atur Kata Sandi Baru — ANINDITA Creative Studio',
};

export default async function AdminResetPasswordPage() {
  const [settings, supabase] = await Promise.all([getSiteSettings(), createClient()]);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let hasAdminSession = false;
  let adminEmail: string | null = null;

  if (user) {
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('email')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminRow) {
      hasAdminSession = true;
      adminEmail = adminRow.email;
    }
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-body text-body-md text-outline">
          Memuat halaman reset kata sandi...
        </div>
      }
    >
      <AdminResetPasswordForm
        settings={settings}
        hasServerSession={hasAdminSession}
        adminEmail={adminEmail}
      />
    </Suspense>
  );
}
