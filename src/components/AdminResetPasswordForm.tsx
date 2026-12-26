'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { focusErrorTarget } from '@/lib/form-focus';
import { markAdminTabSessionActive } from '@/lib/admin-session';
import { AdminAuthBackdrop } from '@/components/AdminAuthBackdrop';
import type { SiteSettings } from '@/types/studio';

interface AdminResetPasswordFormProps {
  settings: SiteSettings;
  hasServerSession: boolean;
  adminEmail: string | null;
}

function evaluatePasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
  barClass: string;
} {
  if (!pw) return { score: 0, label: '', barClass: 'bg-slate-200' };
  let points = 0;
  if (pw.length >= 8) points += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) points += 1;
  if (/\d/.test(pw)) points += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) points += 1;

  if (pw.length < 8 || points <= 1) {
    return { score: 1, label: 'Lemah — minimal 8 karakter', barClass: 'bg-red-500' };
  }
  if (points <= 2) {
    return { score: 2, label: 'Sedang — tambahkan angka atau huruf besar', barClass: 'bg-amber-500' };
  }
  return { score: 3, label: 'Kuat — kata sandi aman', barClass: 'bg-emerald-500' };
}

export function AdminResetPasswordForm({
  settings,
  hasServerSession,
  adminEmail,
}: AdminResetPasswordFormProps) {
  const searchParams = useSearchParams();
  const expiredParam = searchParams.get('error') === 'expired';

  const [sessionReady, setSessionReady] = useState(hasServerSession);
  const [checkingHash, setCheckingHash] = useState(!hasServerSession && !expiredParam);
  const [sessionError, setSessionError] = useState<string | null>(
    expiredParam
      ? 'Tautan reset kata sandi sudah kedaluwarsa atau pernah digunakan. Silakan minta tautan baru.'
      : null
  );

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<'new' | 'confirm' | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const newRef = useRef<HTMLInputElement | null>(null);
  const confirmRef = useRef<HTMLInputElement | null>(null);

  // Support implicit hash-fragment recovery links (#access_token=...&refresh_token=...&type=recovery)
  useEffect(() => {
    if (hasServerSession || expiredParam || typeof window === 'undefined') {
      setCheckingHash(false);
      return;
    }

    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) {
      setCheckingHash(false);
      setSessionError(
        'Sesi reset kata sandi tidak ditemukan. Klik tautan langsung dari email reset atau minta tautan baru.'
      );
      return;
    }

    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const hashError = params.get('error_description');

    if (hashError) {
      setCheckingHash(false);
      setSessionError('Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.');
      return;
    }

    if (accessToken && refreshToken) {
      const supabase = createClient();
      supabase.auth
        .setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error: sessErr }) => {
          if (sessErr) {
            setSessionError(
              'Tautan reset kata sandi sudah kedaluwarsa. Silakan minta tautan baru.'
            );
          } else {
            setSessionReady(true);
            window.history.replaceState(null, '', '/admin/reset-password');
          }
        })
        .catch(() => {
          setSessionError('Gagal memverifikasi sesi reset kata sandi.');
        })
        .finally(() => {
          setCheckingHash(false);
        });
    } else {
      setCheckingHash(false);
      setSessionError(
        'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.'
      );
    }
  }, [hasServerSession, expiredParam]);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorField(null);

    if (newPassword.length < 8) {
      setErrorField('new');
      setError('Kata sandi baru minimal 8 karakter.');
      requestAnimationFrame(() => focusErrorTarget(newRef.current));
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorField('confirm');
      setError('Konfirmasi kata sandi tidak cocok.');
      requestAnimationFrame(() => focusErrorTarget(confirmRef.current));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          mode: 'recovery',
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal menyimpan kata sandi baru.');
        return;
      }

      markAdminTabSessionActive();
      setDoneMessage(
        json.message || 'Kata sandi baru berhasil disimpan. Mengarahkan ke Dashboard Admin...'
      );
      window.setTimeout(() => {
        window.location.assign('/admin');
      }, 1600);
    } catch {
      setError('Terjadi gangguan jaringan saat menyimpan kata sandi baru.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminAuthBackdrop
      footer={
        <Link
          href="/admin/login"
          className="group inline-flex items-center gap-1.5 font-body text-[13px] font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span
            className="material-symbols-outlined text-[16px] transition-transform duration-200 group-hover:-translate-x-0.5"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Kembali ke Halaman Masuk</span>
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
            Atur kata sandi baru
          </h1>
          <p className="font-body text-[13.5px] leading-[1.55] text-slate-500">
            {adminEmail
              ? `Buat kata sandi baru untuk akun admin ${adminEmail}.`
              : 'Buat kata sandi baru yang kuat untuk akun admin ANINDITA.'}
          </p>
        </div>
      </div>

      {checkingHash ? (
        <div className="py-6 flex items-center gap-3 text-slate-500">
          <span
            className="material-symbols-outlined text-[22px] text-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <p className="font-body text-[13.5px]">Memverifikasi tautan reset kata sandi...</p>
        </div>
      ) : doneMessage ? (
        <div className="tab-panel-enter flex flex-col gap-4">
          <div className="px-3.5 py-3 rounded-[8px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-body text-[13.5px] leading-relaxed flex items-start gap-2.5">
            <span
              className="material-symbols-outlined text-[19px] text-emerald-600 shrink-0 mt-0.5"
              aria-hidden="true"
            >
              check_circle
            </span>
            <span>{doneMessage}</span>
          </div>
          <Link
            href="/admin"
            onClick={() => markAdminTabSessionActive()}
            className="h-[43px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary hover:bg-[#0044B8] text-white font-body text-[14px] font-medium px-5 transition-colors"
          >
            <span>Buka Dashboard Admin</span>
          </Link>
        </div>
      ) : !sessionReady ? (
        <div className="tab-panel-enter flex flex-col gap-4">
          <div
            role="alert"
            className="px-3.5 py-3 rounded-[8px] bg-red-50 border border-red-200 text-red-700 font-body text-[13px] leading-relaxed flex items-start gap-2.5"
          >
            <span
              className="material-symbols-outlined text-[18px] shrink-0 mt-0.5"
              aria-hidden="true"
            >
              link_off
            </span>
            <span>
              {sessionError || 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.'}
            </span>
          </div>

          <Link
            href="/admin/login?mode=forgot"
            className="h-[43px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary hover:bg-[#0044B8] text-white font-body text-[14px] font-medium px-5 shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.16)] transition-colors"
          >
            <span>Minta Tautan Reset Baru</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="tab-panel-enter flex flex-col gap-4">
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
              htmlFor="reset-new-password"
              className="font-body text-[13px] font-medium text-slate-700"
            >
              Kata Sandi Baru
            </label>
            <div className="relative">
              <input
                id="reset-new-password"
                ref={newRef}
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                aria-invalid={errorField === 'new'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorField === 'new') {
                    setErrorField(null);
                    setError(null);
                  }
                }}
                placeholder="Minimal 8 karakter"
                className={`w-full h-[42px] pl-3.5 pr-10 rounded-[8px] border bg-white font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                  errorField === 'new'
                    ? 'border-red-500 ring-[3px] ring-red-500/12'
                    : 'border-slate-300/90 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showNew ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {newPassword && (
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="grid grid-cols-3 gap-1.5 h-[3px]">
                  {[1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`rounded-full transition-colors ${
                        strength.score >= idx ? strength.barClass : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-body text-[11.5px] text-slate-500">{strength.label}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="font-body text-[13px] font-medium text-slate-700"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <div className="relative">
              <input
                id="reset-confirm-password"
                ref={confirmRef}
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                aria-invalid={errorField === 'confirm'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorField === 'confirm') {
                    setErrorField(null);
                    setError(null);
                  }
                }}
                placeholder="Ketik ulang kata sandi baru"
                className={`w-full h-[42px] pl-3.5 pr-10 rounded-[8px] border bg-white font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                  errorField === 'confirm'
                    ? 'border-red-500 ring-[3px] ring-red-500/12'
                    : 'border-slate-300/90 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showConfirm ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1.5 h-[43px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[14px] font-medium px-5 shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting && (
              <span
                className="material-symbols-outlined text-[18px] animate-spin"
                aria-hidden="true"
              >
                progress_activity
              </span>
            )}
            <span>{submitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}</span>
          </button>
        </form>
      )}
    </AdminAuthBackdrop>
  );
}
