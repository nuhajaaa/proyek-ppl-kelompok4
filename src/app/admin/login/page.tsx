import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminLoginForm } from '@/components/AdminLoginForm';
import { getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Login Admin — ANINDITA Creative Studio',
};

export default async function AdminLoginPage() {
  const settings = await getSiteSettings();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-body text-body-md text-outline">
          Memuat halaman login...
        </div>
      }
    >
      <AdminLoginForm settings={settings} />
    </Suspense>
  );
}
