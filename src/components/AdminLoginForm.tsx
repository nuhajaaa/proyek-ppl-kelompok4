'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { SiteSettings } from '@/types/studio';

interface AdminLoginFormProps {
  settings: SiteSettings;
}

export function AdminLoginForm({ settings }: AdminLoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';

  const [email, setEmail] = useState('aninditaspace05@gmail.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError('Email atau kata sandi tidak sesuai. Silakan periksa kembali.');
        return;
      }

      // Verify admin_users authorization via backend
      const checkRes = await fetch('/api/admin/dashboard', { method: 'GET' });
      if (!checkRes.ok) {
        await supabase.auth.signOut();
        setError('Akun ini tidak terdaftar sebagai admin studio ANINDITA.');
        return;
      }

      router.push(nextPath.startsWith('/admin') ? nextPath : '/admin');
      router.refresh();
    } catch {
      setError('Gagal terhubung ke server autentikasi. Coba lagi beberapa saat.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface flex flex-col justify-center items-center px-page-margin py-section">
      <div className="w-full max-w-md bg-surface border border-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col items-center text-center gap-gutter-sm pb-gutter-md border-b border-outline-variant">
          <img
            src={settings.logo_url || '/images/anindita-logo-blue.png'}
            alt={settings.studio_name}
            className="h-9 w-auto object-contain"
          />
          <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-3 py-1 rounded-full uppercase">
            Admin Studio Portal
          </span>
          <h1 className="font-headline text-headline-md text-on-surface pt-gutter-xs">
            Masuk ke Dashboard Admin
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Gunakan akun admin Supabase ANINDITA untuk mengelola pesanan, katalog layanan, dan
            konten website.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded bg-error/10 border border-error/30 text-error font-body text-body-sm"
            >
              {error}
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-outline uppercase">Email Admin</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@anindita.studio"
              className="w-full px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-outline uppercase">Kata Sandi</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-gutter-sm w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              login
            </span>
            <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
          </button>
        </form>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-body text-body-sm text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali ke Website</span>
          </Link>
          <span className="font-label text-label-sm text-outline">Supabase Auth</span>
        </div>
      </div>
    </div>
  );
}
