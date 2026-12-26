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
  if (!pw) return { score: 0, label: '', barClass: 'bg-outline-variant' };
  let points = 0;
  if (pw.length >= 8) points += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) points += 1;
  if (/\d/.test(pw)) points += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) points += 1;

  if (pw.length < 8 || points <= 1) {
    return { score: 1, label: 'Lemah — gunakan minimal 8 karakter', barClass: 'bg-error' };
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
    <AdminAuthBackdrop>
      <div className="flex flex-col items-center text-center gap-2.5 pb-5 border-b border-outline-variant/75">
        <img
          src={settings.logo_url || '/images/anindita-logo-blue.png'}
          alt={settings.studio_name}
          className="h-9 w-auto object-contain"
        />
        <h1 className="headline-kinetic font-headline text-headline-md text-on-surface pt-1">
          Atur Kata Sandi Baru
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
          {adminEmail
            ? `Buat kata sandi baru yang kuat untuk akun admin ${adminEmail}.`
            : 'Buat kata sandi baru yang kuat untuk akun admin studio ANINDITA.'}
        </p>
      </div>

      {checkingHash ? (
        <div className="py-8 flex flex-col items-center gap-3 text-center">
          <span
            className="material-symbols-outlined text-[32px] text-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <p className="font-body text-body-sm text-on-surface-variant">
            Memverifikasi tautan reset kata sandi...
          </p>
        </div>
      ) : doneMessage ? (
        <div className="tab-panel-enter flex flex-col items-center text-center gap-4 py-2">
          <span className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
              check_circle
            </span>
          </span>
          <p className="font-body text-body-md text-on-surface leading-relaxed">{doneMessage}</p>
          <Link
            href="/admin"
            onClick={() => markAdminTabSessionActive()}
            className="btn-motion min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-2.5 rounded-lg border border-primary"
          >
            <span>Buka Dashboard Admin</span>
          </Link>
        </div>
      ) : !sessionReady ? (
        <div className="tab-panel-enter flex flex-col gap-4">
          <div
            role="alert"
            className="p-4 rounded-xl bg-error/10 border border-error/30 text-error font-body text-body-sm flex items-start gap-2.5"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
              link_off
            </span>
            <span className="leading-relaxed">
              {sessionError || 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.'}
            </span>
          </div>

          <Link
            href="/admin/login?mode=forgot"
            className="btn-motion min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.52)] hover:bg-primary-container hover:text-on-primary-container"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              mail
            </span>
            <span>Minta Tautan Reset Baru</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="tab-panel-enter flex flex-col gap-4">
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

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-new-password"
              className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
            >
              Kata Sandi Baru
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[19px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                lock
              </span>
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
                className={`w-full h-[46px] pl-10 pr-11 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${errorField === 'new'
                  ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15'
                  : 'bg-surface-container-low/60 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                  }`}
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {showNew ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {newPassword && (
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="grid grid-cols-3 gap-1.5 h-1.5">
                  {[1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`rounded-full transition-colors ${strength.score >= idx ? strength.barClass : 'bg-outline-variant/45'
                        }`}
                    />
                  ))}
                </div>
                <span className="font-body text-[11px] text-outline">{strength.label}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[19px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                lock_reset
              </span>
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
                className={`w-full h-[46px] pl-10 pr-11 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${errorField === 'confirm'
                  ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15'
                  : 'bg-surface-container-low/60 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                  }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {showConfirm ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-motion btn-auto-sheen mt-1 min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.55)] hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[20px] ${submitting ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {submitting ? 'progress_activity' : 'key'}
            </span>
            <span>{submitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}</span>
          </button>
        </form>
      )}

      <div className="pt-4 border-t border-outline-variant/75 flex items-center justify-center">
        <Link
          href="/admin/login"
          className="group inline-flex items-center gap-1 font-body text-body-sm text-primary hover:underline"
        >
          <span
            className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover:-translate-x-1"
            aria-hidden="true"
          >
            arrow_back
          </span>
          <span>Kembali ke Halaman Masuk</span>
        </Link>
      </div>
    </AdminAuthBackdrop>
  );
}
