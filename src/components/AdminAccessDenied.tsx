'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AdminAccessDenied() {
  const router = useRouter();

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-surface-container-low flex items-center justify-center px-page-margin">
      <div className="animate-hero-scale studio-spotlight max-w-md w-full bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <span
          className="material-symbols-outlined text-display-md text-error animate-auto-float-subtle"
          aria-hidden="true"
        >
          gpp_bad
        </span>
        <h1 className="font-headline text-headline-md text-on-surface">Akses Admin Ditolak</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Akun Anda berhasil masuk, namun tidak terdaftar pada tabel <code>admin_users</code>{' '}
          ANINDITA Creative Studio.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
          <button
            type="button"
            onClick={handleSignOut}
            className="btn-motion bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container"
          >
            Keluar &amp; Ganti Akun
          </button>
          <Link
            href="/"
            className="btn-motion bg-surface text-primary font-body text-label-lg px-gutter-lg py-2.5 rounded border border-primary hover:bg-surface-container-high"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
