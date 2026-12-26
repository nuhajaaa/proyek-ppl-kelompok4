'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AdminAuthBackdrop } from '@/components/AdminAuthBackdrop';
import { clearAdminTabSession } from '@/lib/admin-session';

export function AdminAccessDenied() {
  const router = useRouter();

  async function handleSignOut() {
    clearAdminTabSession();
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <AdminAuthBackdrop
      footer={
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-body text-[13px] font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Kembali ke Beranda</span>
        </Link>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="w-10 h-10 rounded-[10px] bg-red-50 border border-red-200/80 text-red-600 flex items-center justify-center">
          <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
            gpp_bad
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-headline text-[21px] font-bold tracking-[-0.02em] text-slate-900">
            Akses Admin Ditolak
          </h1>
          <p className="font-body text-[13.5px] leading-relaxed text-slate-500">
            Akun Anda berhasil masuk, namun tidak terdaftar sebagai administrator pada tabel{' '}
            <code className="px-1.5 py-0.5 rounded-[5px] bg-slate-100 text-slate-700 font-mono text-[12px]">
              admin_users
            </code>{' '}
            ANINDITA Creative Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full h-[42px] px-4 rounded-[8px] bg-primary hover:bg-[#0044B8] active:scale-[0.99] text-white font-body text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(0,83,219,0.25)] transition-all"
        >
          Keluar &amp; Ganti Akun
        </button>
      </div>
    </AdminAuthBackdrop>
  );
}
