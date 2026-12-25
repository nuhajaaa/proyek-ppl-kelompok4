'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { focusErrorTarget } from '@/lib/form-focus';
import type { SiteSettings } from '@/types/studio';

interface AdminLoginFormProps {
  settings: SiteSettings;
}

export function AdminLoginForm({ settings }: AdminLoginFormProps) {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';

  const [email, setEmail] = useState('aninditaspace05@gmail.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<'email' | 'password' | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorField(null);

    if (!email.trim()) {
      setErrorField('email');
      setError('Email admin wajib diisi.');
      requestAnimationFrame(() => focusErrorTarget(emailRef.current));
      return;
    }

    if (!password) {
      setErrorField('password');
      setError('Kata sandi wajib diisi.');
      requestAnimationFrame(() => focusErrorTarget(passwordRef.current));
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorField('password');
        setError(json.error || 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.');
        requestAnimationFrame(() => focusErrorTarget(passwordRef.current));
        return;
      }

      const target = nextPath.startsWith('/admin') && nextPath !== '/admin/login' ? nextPath : '/admin';
      // Use full navigation so the browser sends fresh SSR auth cookies immediately
      window.location.assign(target);
    } catch {
      setError('Gagal terhubung ke server autentikasi. Coba lagi beberapa saat.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface bg-aurora-flow flex flex-col justify-center items-center px-4 sm:px-page-margin py-8 sm:py-section">
      <div className="animate-hero-scale studio-spotlight w-full max-w-md bg-surface border border-outline-variant rounded-md p-6 sm:p-gutter-xl flex flex-col gap-6 sm:gap-gutter-lg shadow-[0_24px_48px_-28px_rgba(0,83,219,0.28)]">
        <div className="flex flex-col items-center text-center gap-gutter-sm pb-gutter-md border-b border-outline-variant">
          <img
            src={settings.logo_url || '/images/anindita-logo-blue.png'}
            alt={settings.studio_name}
            className="h-9 w-auto object-contain transition-transform duration-300 hover:scale-105"
          />
          <h1 className="headline-kinetic font-headline text-headline-md text-on-surface pt-gutter-xs">
            Masuk ke Dashboard Admin
          </h1>
          <p className="animate-hero-up delay-150 font-body text-body-sm text-on-surface-variant">
            Gunakan akun admin Supabase ANINDITA untuk mengelola pesanan, katalog layanan, dan
            konten website.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          {error && (
            <div
              role="alert"
              className="animate-hero-up p-gutter-md rounded bg-error/10 border border-error/30 text-error font-body text-body-sm"
            >
              {error}
            </div>
          )}

          <label className="animate-hero-up delay-150 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-outline uppercase">Email Admin</span>
            <input
              ref={emailRef}
              type="email"
              required
              aria-invalid={errorField === 'email'}
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorField === 'email') {
                  setErrorField(null);
                  setError(null);
                }
              }}
              placeholder="admin@anindita.studio"
              className={`w-full px-gutter-md py-2.5 bg-surface-container-low border rounded font-body text-body-md text-on-surface focus:ring-1 focus:outline-none transition-colors duration-200 ${
                errorField === 'email'
                  ? 'border-2 border-error focus:border-error focus:ring-error'
                  : 'border-outline-variant focus:border-primary focus:ring-primary'
              }`}
            />
          </label>

          <label className="animate-hero-up delay-225 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-outline uppercase">Kata Sandi</span>
            <input
              ref={passwordRef}
              type="password"
              required
              aria-invalid={errorField === 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorField === 'password') {
                  setErrorField(null);
                  setError(null);
                }
              }}
              placeholder="Masukkan kata sandi"
              className={`w-full px-gutter-md py-2.5 bg-surface-container-low border rounded font-body text-body-md text-on-surface focus:ring-1 focus:outline-none transition-colors duration-200 ${
                errorField === 'password'
                  ? 'border-2 border-error focus:border-error focus:ring-error'
                  : 'border-outline-variant focus:border-primary focus:ring-primary'
              }`}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-motion btn-auto-sheen animate-hero-up delay-300 mt-gutter-sm w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-title-md ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              login
            </span>
            <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
          </button>
        </form>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-1 font-body text-body-sm text-primary hover:underline"
          >
            <span
              className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:-translate-x-1"
              aria-hidden="true"
            >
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
