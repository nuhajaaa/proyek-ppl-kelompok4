'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { StudioSelect } from '@/components/StudioSelect';
import { focusErrorTarget } from '@/lib/form-focus';
import { buildWhatsAppLink, normalizeWaNumber } from '@/lib/format';
import type { SiteSettings } from '@/types/studio';

interface SiteFooterProps {
  settings: SiteSettings;
  subtitle?: string;
}

export function SiteFooter({ settings, subtitle }: SiteFooterProps) {
  const pathname = usePathname();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [brandName, setBrandName] = useState('');
  const [serviceNeeded, setServiceNeeded] = useState('edit-video');
  const [projectDetails, setProjectDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [errorField, setErrorField] = useState<'first_name' | 'email' | null>(null);
  const firstNameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const feedbackRef = useRef<HTMLParagraphElement | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setErrorField(null);

    if (!firstName.trim()) {
      setErrorField('first_name');
      setFeedback({ type: 'error', text: 'Nama depan wajib diisi terlebih dahulu.' });
      requestAnimationFrame(() => focusErrorTarget(firstNameRef.current));
      return;
    }

    const emailTrim = email.trim();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setErrorField('email');
      setFeedback({ type: 'error', text: 'Masukkan alamat email yang valid.' });
      requestAnimationFrame(() => focusErrorTarget(emailRef.current));
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          whatsapp,
          brand_name: brandName,
          service_needed: serviceNeeded,
          project_details: projectDetails,
          source_page: pathname || '/',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const fieldErrors = json.details?.fieldErrors as Record<string, string[]> | undefined;
        setFeedback({ type: 'error', text: json.error || 'Gagal mengirim pesan.' });
        requestAnimationFrame(() => {
          if (fieldErrors?.first_name?.length) {
            setErrorField('first_name');
            focusErrorTarget(firstNameRef.current);
          } else if (fieldErrors?.email?.length) {
            setErrorField('email');
            focusErrorTarget(emailRef.current);
          } else {
            focusErrorTarget(feedbackRef.current);
          }
        });
      } else {
        setFeedback({
          type: 'success',
          text: json.message || 'Terima kasih! Pesan Anda telah diterima oleh tim ANINDITA.',
        });
        setFirstName('');
        setLastName('');
        setEmail('');
        setWhatsapp('');
        setBrandName('');
        setServiceNeeded('edit-video');
        setProjectDetails('');
      }
    } catch {
      setFeedback({ type: 'error', text: 'Terjadi gangguan jaringan. Silakan coba lagi.' });
      requestAnimationFrame(() => focusErrorTarget(feedbackRef.current));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer
      id="kontak"
      className="bg-gradient-to-b from-surface-container-low to-surface-container-high bg-aurora-flow border-t border-outline-variant pt-10 md:pt-section-lg pb-28 md:pb-gutter-xl"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-section">
        {settings.sections.footer_contact && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-gutter-xl items-start">
            {/* Left Column: Big Heading */}
            <Reveal variant="fade-right" className="lg:col-span-5 flex flex-col gap-3 md:gap-gutter-md">
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {settings.home_sections.footer.title}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                {subtitle || settings.home_sections.footer.subtitle}
              </p>
              <div className="flex flex-col gap-2 pt-2 text-body-sm text-outline">
                <span className="break-all">Email: {settings.email}</span>
                <a
                  href={buildWhatsAppLink(
                    settings.wa_number,
                    'Halo Admin ANINDITA SPACE, saya ingin berkonsultasi mengenai layanan kreatif.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 text-primary hover:underline w-fit py-1"
                >
                  <span
                    className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  >
                    chat
                  </span>
                  <span>WhatsApp: +{normalizeWaNumber(settings.wa_number)}</span>
                </a>
              </div>
            </Reveal>

            {/* Right Column: Minimalist Contact Form (card-framed on mobile for easy reading & tapping) */}
            <Reveal variant="fade-left" delay={120} className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-gutter-lg bg-surface/90 border border-outline-variant rounded-md p-4 sm:p-5 lg:bg-transparent lg:border-0 lg:p-0"
              >
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nama Depan *
                  </span>
                  <input
                    ref={firstNameRef}
                    type="text"
                    required
                    aria-invalid={errorField === 'first_name'}
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (errorField === 'first_name') {
                        setErrorField(null);
                        setFeedback(null);
                      }
                    }}
                    placeholder="Nama depan"
                    className={`w-full bg-transparent border-0 border-b px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:ring-0 ${errorField === 'first_name'
                        ? 'border-b-2 border-error focus:border-error'
                        : 'border-outline-variant focus:border-primary'
                      }`}
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nama Belakang
                  </span>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Nama belakang"
                    className="w-full bg-transparent border-0 border-b border-outline-variant px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">Email *</span>
                  <input
                    ref={emailRef}
                    type="email"
                    required
                    aria-invalid={errorField === 'email'}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorField === 'email') {
                        setErrorField(null);
                        setFeedback(null);
                      }
                    }}
                    placeholder="anda@brand.com"
                    className={`w-full bg-transparent border-0 border-b px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:ring-0 ${errorField === 'email'
                        ? 'border-b-2 border-error focus:border-error'
                        : 'border-outline-variant focus:border-primary'
                      }`}
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nomor WhatsApp
                  </span>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full bg-transparent border-0 border-b border-outline-variant px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nama Brand / Bisnis
                  </span>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Nama brand atau akun"
                    className="w-full bg-transparent border-0 border-b border-outline-variant px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Layanan yang Dibutuhkan
                  </span>
                  <StudioSelect
                    value={serviceNeeded}
                    ariaLabel="Layanan yang Dibutuhkan"
                    options={[
                      { value: 'edit-video', label: 'Edit Video' },
                      { value: 'edit-feed', label: 'Edit Feed Media Sosial' },
                      { value: 'videographer', label: 'Videographer' },
                      { value: 'photographer', label: 'Photographer' },
                      { value: '3d-logo', label: 'Edit 3D Animasi Logo' },
                      { value: '3d-text', label: '3D Text Animasi' },
                      { value: 'paket-lengkap', label: 'Paket Produksi Lengkap' },
                    ]}
                    onChange={(val) => setServiceNeeded(val)}
                    className="w-full min-h-[42px] bg-transparent border-0 border-b border-outline-variant px-0 py-gutter-sm font-body text-body-md text-on-surface"
                  />
                </div>

                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Detail Proyek Anda
                  </span>
                  <textarea
                    rows={3}
                    value={projectDetails}
                    onChange={(e) => setProjectDetails(e.target.value)}
                    placeholder={
                      settings.home_sections.footer_notes_placeholder ||
                      'Ceritakan konsep, target jadwal, atau referensi yang diinginkan...'
                    }
                    className="w-full bg-transparent border-0 border-b border-outline-variant px-0 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0 resize-none"
                  />
                </label>

                <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-sm">
                  {feedback && (
                    <p
                      ref={feedbackRef}
                      role={feedback.type === 'error' ? 'alert' : 'status'}
                      className={`animate-hero-up font-body text-body-sm ${feedback.type === 'success' ? 'text-primary' : 'text-error'
                        }`}
                    >
                      {feedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-motion btn-auto-sheen w-full sm:w-auto sm:ml-auto min-h-[46px] inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-xl py-3 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
                  >
                    <span>{submitting ? 'Mengirim...' : settings.home_sections.footer.cta_label}</span>
                  </button>
                </div>
              </form>
            </Reveal>
          </div>
        )}

        {/* Bottom Legal & Social Row */}
        <Reveal
          variant="fade-up"
          delay={100}
          className="pt-6 md:pt-gutter-xl border-t border-outline-variant flex flex-col md:flex-row items-start md:items-center justify-between gap-5 md:gap-gutter-lg"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-gutter-lg">
            <img
              src={settings.logo_url || '/images/anindita-logo-blue.png'}
              alt={settings.studio_name}
              className="h-6 w-auto object-contain self-start sm:self-auto transition-transform duration-200 hover:scale-105"
            />
            <span className="font-body text-body-sm text-outline">{settings.copyright_text}</span>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 w-full md:w-auto md:flex md:flex-wrap md:items-center md:gap-x-5 md:gap-y-2.5 md:gap-gutter-lg">
            <Link
              href="/"
              prefetch
              onClick={() => {
                if (pathname === '/') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="nav-link-motion font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              {settings.home_sections.nav_home_label || 'Beranda'}
            </Link>
            <Link
              href="/paket-harga"
              prefetch
              className={`nav-link-motion font-body text-body-sm transition-colors duration-state-change ${pathname === '/paket-harga'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-primary'
                }`}
            >
              {settings.home_sections.nav_pricing_label || 'Paket & Harga'}
            </Link>
            <Link
              href="/portofolio"
              prefetch
              className={`nav-link-motion font-body text-body-sm transition-colors duration-state-change ${pathname === '/portofolio'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-primary'
                }`}
            >
              {settings.home_sections.nav_portfolio_label || 'Portofolio'}
            </Link>
            <Link
              href="/checkout"
              prefetch
              className={`nav-link-motion font-body text-body-sm transition-colors duration-state-change ${pathname === '/checkout'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-primary'
                }`}
            >
              {settings.home_sections.nav_checkout_label || 'Checkout'}
            </Link>
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link-motion font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Instagram
              </a>
            )}
            {settings.youtube_url && (
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link-motion font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                YouTube
              </a>
            )}
          </div>
        </Reveal>
      </div>
    </footer>
  );
}
