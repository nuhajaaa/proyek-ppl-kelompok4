'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { focusErrorTarget } from '@/lib/form-focus';
import { clearAdminTabSession, markAdminTabSessionActive } from '@/lib/admin-session';
import { AdminAuthBackdrop } from '@/components/AdminAuthBackdrop';
import type { SiteSettings } from '@/types/studio';

interface AdminLoginFormProps {
  settings: SiteSettings;
}

export function AdminLoginForm({ settings }: AdminLoginFormProps) {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';
  const initialMode = searchParams.get('mode') === 'forgot' ? 'forgot' : 'login';

  const [mode, setMode] = useState<'login' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [errorField, setErrorField] = useState<'email' | 'password' | null>(null);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    clearAdminTabSession();
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  function switchMode(nextMode: 'login' | 'forgot') {
    setMode(nextMode);
    setError(null);
    setForgotSuccess(null);
    setErrorField(null);
  }

  async function handleLoginSubmit(e: FormEvent) {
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

      const target =
        nextPath.startsWith('/admin') &&
          nextPath !== '/admin/login' &&
          nextPath !== '/admin/reset-password'
          ? nextPath
          : '/admin';
      // Mark this browser tab as actively authenticated before opening /admin
      markAdminTabSessionActive();
      // Use full navigation so the browser sends fresh SSR auth cookies immediately
      window.location.assign(target);
    } catch {
      setError('Gagal terhubung ke server autentikasi. Coba lagi beberapa saat.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);
    setErrorField(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorField('email');
      setError('Masukkan alamat email admin yang valid.');
      requestAnimationFrame(() => focusErrorTarget(emailRef.current));
      return;
    }

    if (cooldownSec > 0) {
      setError(`Mohon tunggu ${cooldownSec} detik sebelum mengirim ulang tautan reset.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (typeof json.retry_after === 'number' && json.retry_after > 0) {
          setCooldownSec(json.retry_after);
        }
        setError(json.error || 'Gagal mengirim tautan reset kata sandi.');
        return;
      }

      setForgotSuccess(
        json.message ||
        'Tautan reset kata sandi telah dikirim. Periksa kotak masuk atau folder Spam Anda.'
      );
      setCooldownSec(30);
    } catch {
      setError('Gagal terhubung ke server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminAuthBackdrop>
      {/* Header */}
      <div className="flex flex-col items-center text-center gap-2.5 pb-5 border-b border-outline-variant/75">
        <img
          src={settings.logo_url || '/images/anindita-logo-blue.png'}
          alt={settings.studio_name}
          className="h-9 w-auto object-contain transition-transform duration-300 hover:scale-105"
        />
        <h1 className="headline-kinetic font-headline text-headline-md text-on-surface pt-1">
          {mode === 'forgot' ? 'Lupa Kata Sandi Admin' : 'Masuk ke Dashboard Admin'}
        </h1>
        <p className="animate-hero-up delay-150 font-body text-body-sm text-on-surface-variant leading-relaxed">
          {mode === 'forgot'
            ? 'Masukkan email akun admin Anda. Kami akan mengirimkan tautan resmi untuk membuat kata sandi baru.'
            : 'Gunakan akun admin ANINDITA untuk mengelola pesanan, katalog layanan, dan konten website.'}
        </p>
      </div>

      {/* LOGIN FORM */}
      {mode === 'login' ? (
        <form
          key="login-form"
          onSubmit={handleLoginSubmit}
          noValidate
          className="tab-panel-enter flex flex-col gap-4"
        >
          {error && (
            <div
              role="alert"
              className="animate-hero-up p-3.5 rounded-lg bg-error/10 border border-error/30 text-error font-body text-body-sm flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
              Email Admin
            </span>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[19px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                mail
              </span>
              <input
                ref={emailRef}
                type="email"
                name="admin_email"
                required
                aria-invalid={errorField === 'email'}
                autoComplete="off"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorField === 'email') {
                    setErrorField(null);
                    setError(null);
                  }
                }}
                placeholder="Masukkan email admin"
                className={`w-full h-[46px] pl-10 pr-3.5 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${errorField === 'email'
                  ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15'
                  : 'bg-surface-container-low/60 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                  }`}
              />
            </div>
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-login-password"
                className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-body text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[19px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                lock
              </span>
              <input
                id="admin-login-password"
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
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
                className={`w-full h-[46px] pl-10 pr-11 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${errorField === 'password'
                  ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15'
                  : 'bg-surface-container-low/60 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                  }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-motion btn-auto-sheen mt-1 min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.55)] hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[20px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {loading ? 'progress_activity' : 'login'}
            </span>
            <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
          </button>
        </form>
      ) : (
        /* FORGOT PASSWORD FORM */
        <form
          key="forgot-form"
          onSubmit={handleForgotSubmit}
          noValidate
          className="tab-panel-enter flex flex-col gap-4"
        >
          {error && (
            <div
              role="alert"
              className="animate-hero-up p-3.5 rounded-lg bg-error/10 border border-error/30 text-error font-body text-body-sm flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          {forgotSuccess && (
            <div
              role="status"
              className="animate-hero-up p-4 rounded-xl bg-primary-container/60 border border-primary/40 text-on-primary-container font-body text-body-sm flex items-start gap-2.5"
            >
              <span
                className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              >
                mark_email_read
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-headline text-title-sm text-on-primary-container">
                  Permintaan Reset Terkirim
                </span>
                <span className="leading-relaxed">{forgotSuccess}</span>
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
              Email Akun Admin
            </span>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[19px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                mail
              </span>
              <input
                ref={emailRef}
                type="email"
                name="admin_email"
                required
                aria-invalid={errorField === 'email'}
                autoComplete="off"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorField === 'email') {
                    setErrorField(null);
                    setError(null);
                  }
                }}
                placeholder="Masukkan email admin"
                className={`w-full h-[46px] pl-10 pr-3.5 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${errorField === 'email'
                  ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15'
                  : 'bg-surface-container-low/60 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                  }`}
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={loading || cooldownSec > 0}
            className="btn-motion btn-auto-sheen min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.55)] hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[20px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {loading ? 'progress_activity' : 'send'}
            </span>
            <span>
              {loading
                ? 'Mengirim Tautan...'
                : cooldownSec > 0
                  ? `Kirim Ulang (${cooldownSec}d)`
                  : 'Kirim Tautan Reset Sandi'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchMode('login')}
            className="min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-outline-variant/85 bg-surface text-on-surface-variant hover:border-primary hover:text-primary font-body text-body-sm transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali ke Halaman Masuk</span>
          </button>
        </form>
      )}

      {/* Footer */}
      <div className="pt-4 border-t border-outline-variant/75 flex items-center justify-center">
        <Link
          href="/"
          className="group inline-flex items-center gap-1 font-body text-body-sm text-primary hover:underline"
        >
          <span
            className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover:-translate-x-1"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Kembali ke Website</span>
        </Link>
      </div>
    </AdminAuthBackdrop>
  );
}
