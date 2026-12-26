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
      markAdminTabSessionActive();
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
    <AdminAuthBackdrop
      footer={
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 font-body text-[13px] font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span
            className="material-symbols-outlined text-[16px] transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Kembali ke Website</span>
        </Link>
      }
    >
      {/* Left-aligned Editorial Brand & Title */}
      <div className="flex flex-col items-start gap-5">
        <img
          src={settings.logo_url || '/images/anindita-logo-blue.png'}
          alt={settings.studio_name}
          className="h-7 w-auto object-contain"
        />

        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[21px] leading-[1.3] font-semibold tracking-[-0.02em] text-slate-900">
            {mode === 'forgot' ? 'Reset kata sandi' : 'Masuk ke Dashboard'}
          </h1>
          <p className="font-body text-[13.5px] leading-[1.55] text-slate-500">
            {mode === 'forgot'
              ? 'Masukkan email akun admin untuk menerima tautan pemulihan kata sandi.'
              : 'Kelola pesanan, katalog layanan, dan konten studio ANINDITA.'}
          </p>
        </div>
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
              className="px-3.5 py-2.5 rounded-[8px] bg-red-50 border border-red-200 text-red-700 font-body text-[13px] leading-snug flex items-start gap-2"
            >
              <span
                className="material-symbols-outlined text-[17px] shrink-0 mt-0.5"
                aria-hidden="true"
              >
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-login-email"
              className="font-body text-[13px] font-medium text-slate-700"
            >
              Email Admin
            </label>
            <input
              id="admin-login-email"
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
              placeholder="nama@domain.com"
              className={`w-full h-[42px] px-3.5 rounded-[8px] border bg-white font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                errorField === 'email'
                  ? 'border-red-500 ring-[3px] ring-red-500/12'
                  : 'border-slate-300/90 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12'
              }`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-login-password"
                className="font-body text-[13px] font-medium text-slate-700"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-body text-[12.5px] font-medium text-primary hover:text-[#003EA8] transition-colors focus-visible:outline-none focus-visible:underline"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="relative">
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
                className={`w-full h-[42px] pl-3.5 pr-10 rounded-[8px] border bg-white font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                  errorField === 'password'
                    ? 'border-red-500 ring-[3px] ring-red-500/12'
                    : 'border-slate-300/90 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-1.5 h-[43px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[14px] font-medium px-5 shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span
                  className="material-symbols-outlined text-[18px] animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span>Memverifikasi...</span>
              </>
            ) : (
              <>
                <span>Masuk ke Dashboard</span>
                <span
                  className="material-symbols-outlined text-[16px] transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </>
            )}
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
              className="px-3.5 py-2.5 rounded-[8px] bg-red-50 border border-red-200 text-red-700 font-body text-[13px] leading-snug flex items-start gap-2"
            >
              <span
                className="material-symbols-outlined text-[17px] shrink-0 mt-0.5"
                aria-hidden="true"
              >
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          {forgotSuccess && (
            <div
              role="status"
              className="px-3.5 py-3 rounded-[8px] bg-blue-50/80 border border-blue-200/90 text-slate-800 font-body text-[13px] leading-relaxed flex items-start gap-2.5"
            >
              <span
                className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              >
                mark_email_read
              </span>
              <span>{forgotSuccess}</span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-forgot-email"
              className="font-body text-[13px] font-medium text-slate-700"
            >
              Email Akun Admin
            </label>
            <input
              id="admin-forgot-email"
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
              placeholder="nama@domain.com"
              className={`w-full h-[42px] px-3.5 rounded-[8px] border bg-white font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                errorField === 'email'
                  ? 'border-red-500 ring-[3px] ring-red-500/12'
                  : 'border-slate-300/90 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12'
              }`}
            />
          </div>

          <button
            type="submit"
            disabled={loading || cooldownSec > 0}
            className="mt-1 h-[43px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[14px] font-medium px-5 shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading && (
              <span
                className="material-symbols-outlined text-[18px] animate-spin"
                aria-hidden="true"
              >
                progress_activity
              </span>
            )}
            <span>
              {loading
                ? 'Mengirim tautan...'
                : cooldownSec > 0
                  ? `Kirim ulang dalam ${cooldownSec} detik`
                  : 'Kirim Tautan Reset'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchMode('login')}
            className="h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 font-body text-[13.5px] font-medium transition-colors"
          >
            <span>Kembali ke Halaman Masuk</span>
          </button>
        </form>
      )}
    </AdminAuthBackdrop>
  );
}
