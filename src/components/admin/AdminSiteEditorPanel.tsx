'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SafeImage } from '@/components/SafeImage';
import { StudioSelect } from '@/components/StudioSelect';
import { focusErrorTarget } from '@/lib/form-focus';
import {
  computePortfolioMetrics,
  DEFAULT_SITE_SETTINGS,
  type FaqItem,
  type FontPair,
  type HomeSectionTextBlock,
  type OrderRecord,
  type PagesCopyConfig,
  type RadiusStyle,
  type SiteMediaConfig,
  type SiteSettings,
  type TestimonialItem,
  type ThemePreset,
} from '@/types/studio';

interface AdminSiteEditorPanelProps {
  settings: SiteSettings;
  orders: OrderRecord[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  onFaqsChange: (next: FaqItem[]) => void;
  onUpdated: (next: SiteSettings) => void;
}

type EditorSubTab = 'media' | 'home-text' | 'subpages' | 'identity' | 'theme';
type SubpageView = 'pricing' | 'portfolio' | 'checkout';

const MEDIA_SLOTS: {
  key: keyof SiteMediaConfig;
  title: string;
  location: string;
  icon: string;
}[] = [
    {
      key: 'hero_bg',
      title: 'Latar Belakang Hero Utama',
      location: 'Beranda · Bagian Atas (#beranda)',
      icon: 'wallpaper',
    },
    {
      key: 'edit_video_img',
      title: 'Foto Seksi Edit Video & Edit Feed',
      location: 'Beranda · Seksi 01 (#edit-video)',
      icon: 'movie_edit',
    },
    {
      key: 'animasi_3d_img',
      title: 'Foto Seksi 3D Animasi Logo & Teks',
      location: 'Beranda · Seksi 03 (#animasi-3d)',
      icon: 'view_in_ar',
    },
    {
      key: 'produksi_img',
      title: 'Foto Seksi Videographer & Photographer',
      location: 'Beranda · Seksi 04 (#produksi)',
      icon: 'videocam',
    },
    {
      key: 'banner_img',
      title: 'Foto Latar Banner Pendekatan Kreatif',
      location: 'Beranda · Seksi 05 (Banner Penuh)',
      icon: 'panorama',
    },
    {
      key: 'tentang_img',
      title: 'Foto Tim / Seksi Tentang ANINDITA',
      location: 'Beranda · Seksi 06 (#tentang)',
      icon: 'groups',
    },
    {
      key: 'pricing_hero_bg',
      title: 'Latar Belakang Hero Paket & Harga',
      location: 'Tab Paket & Harga (/paket-harga)',
      icon: 'sell',
    },
    {
      key: 'portfolio_hero_bg',
      title: 'Latar Belakang Hero Portofolio',
      location: 'Tab Portofolio & Testimoni (/portofolio)',
      icon: 'perm_media',
    },
    {
      key: 'checkout_hero_bg',
      title: 'Latar Belakang Hero Checkout',
      location: 'Tab Checkout WhatsApp (/checkout)',
      icon: 'shopping_bag',
    },
  ];

export function AdminSiteEditorPanel({
  settings,
  orders,
  testimonials,
  faqs,
  onFaqsChange,
  onUpdated,
}: AdminSiteEditorPanelProps) {
  const router = useRouter();
  const [subTab, setSubTab] = useState<EditorSubTab>('media');
  const [subpageView, setSubpageView] = useState<SubpageView>('pricing');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [marqueeText, setMarqueeText] = useState(settings.marquee_tools.join(', '));
  const [deadlineOptionsText, setDeadlineOptionsText] = useState(
    settings.pages_copy.checkout_deadline_options.join('\n')
  );
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // FAQ inline CRUD state
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqBusy, setFaqBusy] = useState(false);
  const [faqErrorField, setFaqErrorField] = useState<'question' | 'answer' | null>(null);
  const faqQuestionRef = useRef<HTMLInputElement | null>(null);
  const faqAnswerRef = useRef<HTMLTextAreaElement | null>(null);

  const completedOrdersCount = orders.filter((o) => o.workflow_stage === 'Selesai').length;
  const realPortfolioMetrics = computePortfolioMetrics(completedOrdersCount, testimonials, [
    form.pages_copy.portfolio_metric_1_label,
    form.pages_copy.portfolio_metric_2_label,
    form.pages_copy.portfolio_metric_3_label,
  ]);

  function updatePageCopy<K extends keyof PagesCopyConfig>(key: K, value: PagesCopyConfig[K]) {
    setForm((p) => ({
      ...p,
      pages_copy: {
        ...p.pages_copy,
        [key]: value,
      },
    }));
  }

  function startEditFaq(item: FaqItem) {
    setEditingFaqId(item.id);
    setFaqQuestion(item.question);
    setFaqAnswer(item.answer);
  }

  function cancelEditFaq() {
    setEditingFaqId(null);
    setFaqQuestion('');
    setFaqAnswer('');
  }

  async function handleSaveFaq() {
    setFaqErrorField(null);
    if (faqQuestion.trim().length < 5) {
      setFaqErrorField('question');
      setFeedback({
        type: 'error',
        text: 'Pertanyaan FAQ minimal 5 karakter.',
      });
      requestAnimationFrame(() => focusErrorTarget(faqQuestionRef.current));
      return;
    }
    if (faqAnswer.trim().length < 5) {
      setFaqErrorField('answer');
      setFeedback({
        type: 'error',
        text: 'Jawaban FAQ minimal 5 karakter.',
      });
      requestAnimationFrame(() => focusErrorTarget(faqAnswerRef.current));
      return;
    }
    setFaqBusy(true);
    setFeedback(null);
    try {
      if (editingFaqId) {
        const res = await fetch(`/api/faqs/${encodeURIComponent(editingFaqId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: faqQuestion.trim(),
            answer: faqAnswer.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.item) {
          setFeedback({ type: 'error', text: json.error || 'Gagal memperbarui FAQ.' });
          return;
        }
        onFaqsChange(faqs.map((f) => (f.id === editingFaqId ? json.item : f)));
        cancelEditFaq();
        setFeedback({ type: 'success', text: 'FAQ berhasil diperbarui di database Supabase.' });
      } else {
        const res = await fetch('/api/faqs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: faqQuestion.trim(),
            answer: faqAnswer.trim(),
            sort_order: faqs.length + 1,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.item) {
          setFeedback({ type: 'error', text: json.error || 'Gagal menambahkan FAQ.' });
          return;
        }
        onFaqsChange([...faqs, json.item]);
        cancelEditFaq();
        setFeedback({ type: 'success', text: 'FAQ baru berhasil ditambahkan ke database Supabase.' });
      }
      router.refresh();
    } catch {
      setFeedback({ type: 'error', text: 'Gangguan jaringan saat menyimpan FAQ.' });
    } finally {
      setFaqBusy(false);
    }
  }

  async function handleToggleFaqPublish(item: FaqItem) {
    setFaqBusy(true);
    try {
      const res = await fetch(`/api/faqs/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: !item.is_published }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        onFaqsChange(faqs.map((f) => (f.id === item.id ? json.item : f)));
        router.refresh();
      }
    } finally {
      setFaqBusy(false);
    }
  }

  async function handleDeleteFaq(id: string) {
    if (!window.confirm('Hapus item FAQ ini secara permanen?')) return;
    setFaqBusy(true);
    try {
      const res = await fetch(`/api/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        onFaqsChange(faqs.filter((f) => f.id !== id));
        if (editingFaqId === id) cancelEditFaq();
        router.refresh();
      }
    } finally {
      setFaqBusy(false);
    }
  }

  async function uploadAsset(
    e: ChangeEvent<HTMLInputElement>,
    folder: string,
    slotKey: string,
    onUrl: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(slotKey);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        setFeedback({ type: 'error', text: json.error || 'Gagal mengunggah gambar.' });
        return;
      }
      onUrl(json.url);
      setFeedback({
        type: 'success',
        text: 'Foto berhasil diunggah ke Supabase Storage. Klik "Simpan Semua Perubahan" agar diterapkan ke website.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Terjadi kesalahan jaringan saat mengunggah foto.' });
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const tools = marqueeText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedDeadlines = deadlineOptionsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: SiteSettings = {
      ...form,
      marquee_tools: tools.length > 0 ? tools : settings.marquee_tools,
      pages_copy: {
        ...form.pages_copy,
        checkout_deadline_options:
          parsedDeadlines.length > 0
            ? parsedDeadlines
            : DEFAULT_SITE_SETTINGS.pages_copy.checkout_deadline_options,
        checkout_dp_percent: Math.max(
          0,
          Math.min(100, Math.round(Number(form.pages_copy.checkout_dp_percent) || 0))
        ),
      },
    };

    try {
      const res = await fetch('/api/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Gagal menyimpan pengaturan.' });
        return;
      }
      setForm(json.settings);
      setMarqueeText(json.settings.marquee_tools.join(', '));
      setDeadlineOptionsText(json.settings.pages_copy.checkout_deadline_options.join('\n'));
      onUpdated(json.settings);
      setFeedback({
        type: 'success',
        text: 'Semua aset teks, foto, dan pengaturan tampilan website ANINDITA berhasil disimpan ke Supabase.',
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', text: 'Terjadi gangguan jaringan saat menyimpan.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm('Kembalikan seluruh teks, foto, dan tema website ke bawaan awal ANINDITA?')) {
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Gagal mereset pengaturan.' });
        return;
      }
      setForm(json.settings);
      setMarqueeText(json.settings.marquee_tools.join(', '));
      setDeadlineOptionsText(json.settings.pages_copy.checkout_deadline_options.join('\n'));
      onUpdated(json.settings);
      setFeedback({
        type: 'success',
        text: 'Seluruh teks, foto, dan tema berhasil dikembalikan ke bawaan awal.',
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', text: 'Gagal mereset pengaturan.' });
    } finally {
      setSaving(false);
    }
  }

  function updateSectionBlock(
    key: 'edit_video' | 'animasi_3d' | 'produksi' | 'banner',
    field: keyof HomeSectionTextBlock,
    value: string
  ) {
    setForm((prev) => ({
      ...prev,
      home_sections: {
        ...prev.home_sections,
        [key]: {
          ...prev.home_sections[key],
          [field]: value,
        },
      },
    }));
  }

  const toggleSection = (key: keyof SiteSettings['sections']) => {
    setForm((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [key]: !prev.sections[key],
      },
    }));
  };

  const subTabs: { id: EditorSubTab; label: string; icon: string }[] = [
    { id: 'media', label: 'Foto & Aset Media', icon: 'photo_library' },
    { id: 'home-text', label: 'Teks Website Utama', icon: 'edit_note' },
    { id: 'subpages', label: 'Teks & Data 3 Tab', icon: 'web' },
    { id: 'identity', label: 'Identitas & Kontak', icon: 'badge' },
    { id: 'theme', label: 'Tema & Visibilitas', icon: 'palette' },
  ];

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-5 sm:gap-gutter-lg min-w-0">
      {/* Sticky Sub-tab Navigation Bar (Horizontally scrollable on mobile, hugs sleek 56px mobile header) */}
      <div className="sticky top-[62px] sm:top-[84px] z-20 bg-surface/95 backdrop-blur-md border border-outline-variant rounded-md p-1.5 sm:p-2 flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar shadow-[0_10px_24px_-18px_rgba(0,83,219,0.22)]">
        {subTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`group shrink-0 min-h-[40px] inline-flex items-center gap-gutter-xs px-3 sm:px-gutter-md py-2 rounded font-body text-body-sm sm:text-label-lg transition-all duration-200 active:scale-95 ${active
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
            >
              <span
                className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              >
                {t.icon}
              </span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`animate-hero-down p-gutter-md rounded-md border flex items-center justify-between gap-gutter-md ${feedback.type === 'success'
            ? 'bg-primary-container border-primary text-on-primary-container'
            : 'bg-error/10 border-error text-error'
            }`}
        >
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {feedback.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span className="font-body text-body-md">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-body text-label-lg text-primary hover:underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1: FOTO & ASET MEDIA WEBSITE UTAMA                        */}
      {/* ================================================================= */}
      {subTab === 'media' && (
        <div key="media" className="tab-panel-enter flex flex-col gap-gutter-lg">
          {/* Logo Studio Card */}
          <article className="card-motion-sm studio-spotlight bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Aset Brand · Header &amp; Footer
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">Logo Utama Studio</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Unggah file PNG/SVG/WebP logo baru ke Supabase Storage atau tempel tautan gambar.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center">
              <div className="md:col-span-4 p-gutter-lg rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-center min-h-28">
                <img
                  src={form.logo_url || '/images/anindita-logo-blue.png'}
                  alt="Preview Logo ANINDITA"
                  style={{ height: `${Math.max(20, Math.min(64, form.logo_height))}px` }}
                  className="w-auto object-contain"
                />
              </div>

              <div className="md:col-span-8 flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-outline uppercase">URL Logo</span>
                  <input
                    type="text"
                    value={form.logo_url}
                    onChange={(e) => setForm((p) => ({ ...p, logo_url: e.target.value }))}
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-end gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-2 rounded border border-primary font-body text-label-lg cursor-pointer hover:bg-primary-container hover:text-on-primary-container transition-colors">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      upload
                    </span>
                    <span>
                      {uploadingKey === 'logo' ? 'Mengunggah...' : 'Unggah Logo Baru'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingKey !== null}
                      onChange={(e) =>
                        uploadAsset(e, 'brand', 'logo', (url) =>
                          setForm((p) => ({ ...p, logo_url: url }))
                        )
                      }
                      className="hidden"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Tinggi Logo (px)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={64}
                      value={form.logo_height}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          logo_height: Math.max(20, Math.min(64, Number(e.target.value) || 32)),
                        }))
                      }
                      className="w-28 px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm tabular-nums"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        logo_url: DEFAULT_SITE_SETTINGS.logo_url,
                        logo_height: DEFAULT_SITE_SETTINGS.logo_height,
                      }))
                    }
                    className="px-3 py-2 rounded border border-outline-variant bg-surface text-body-sm text-on-surface-variant hover:border-primary hover:text-primary"
                  >
                    Logo Default
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* All Website & Subpage Photo Slots */}
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Galeri Foto Website &amp; Latar Belakang Tab
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Ubah Foto Beranda &amp; Latar Belakang Semua Tab
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Unggah gambar dari komputer Anda (tersimpan otomatis di Supabase Storage) atau
                ganti URL gambar untuk Beranda, Paket &amp; Harga, Portofolio, dan Checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              {MEDIA_SLOTS.map((slot, sIdx) => {
                const currentUrl = form.media[slot.key];
                const isUploading = uploadingKey === slot.key;
                return (
                  <div
                    key={slot.key}
                    style={{ animationDelay: `${sIdx * 65}ms` }}
                    className="animate-hero-up card-motion-sm studio-spotlight rounded-md border border-outline-variant hover:border-primary/60 bg-surface-container-low hover:bg-surface overflow-hidden flex flex-col justify-between"
                  >
                    <div className="media-frame media-auto-sheen aspect-video w-full bg-surface-container-high overflow-hidden relative">
                      <div
                        className="w-full h-full animate-auto-ken-burns-card"
                        style={{ animationDelay: `${sIdx * 1000}ms` }}
                      >
                        <SafeImage
                          src={currentUrl}
                          alt={slot.title}
                          className="w-full h-full object-cover"
                          fallbackIcon={slot.icon}
                        />
                      </div>
                    </div>

                    <div className="p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-label-sm text-primary uppercase">
                          {slot.location}
                        </span>
                        <h3 className="font-headline text-title-md text-on-surface">
                          {slot.title}
                        </h3>
                      </div>

                      <input
                        type="text"
                        aria-label={`URL ${slot.title}`}
                        value={currentUrl}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            media: { ...p.media, [slot.key]: e.target.value },
                          }))
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <label className="btn-motion inline-flex items-center gap-1.5 bg-primary text-on-primary px-3 py-1.5 rounded border border-primary font-body text-label-lg cursor-pointer hover:bg-primary-container hover:text-on-primary-container">
                          <span
                            className={`material-symbols-outlined text-title-md ${isUploading ? 'animate-spin' : ''
                              }`}
                            aria-hidden="true"
                          >
                            cloud_upload
                          </span>
                          <span>{isUploading ? 'Mengunggah...' : 'Unggah Foto Baru'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingKey !== null}
                            onChange={(e) =>
                              uploadAsset(e, 'website', slot.key, (url) =>
                                setForm((p) => ({
                                  ...p,
                                  media: { ...p.media, [slot.key]: url },
                                }))
                              )
                            }
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              media: {
                                ...p.media,
                                [slot.key]: DEFAULT_SITE_SETTINGS.media[slot.key],
                              },
                            }))
                          }
                          className="font-body text-body-sm text-outline hover:text-primary hover:underline"
                        >
                          Reset Foto Ini
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: SEMUA TEKS WEBSITE UTAMA (BERANDA + HEADER + FOOTER)   */}
      {/* ================================================================= */}
      {subTab === 'home-text' && (
        <div key="home-text" className="tab-panel-enter flex flex-col gap-gutter-lg">
          {/* Header & Hero */}
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                01 · Header &amp; Hero Utama
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Judul Utama, Subjudul, Tombol CTA &amp; Daftar Software
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Judul Utama Hero (Enter = baris baru)
                </span>
                <textarea
                  rows={2}
                  required
                  value={form.hero_title}
                  onChange={(e) => setForm((p) => ({ ...p, hero_title: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Teks Tombol Header Kanan
                </span>
                <input
                  type="text"
                  required
                  value={form.home_sections.header_cta_label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: { ...p.home_sections, header_cta_label: e.target.value },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Subjudul Hero
                </span>
                <textarea
                  rows={2}
                  required
                  value={form.hero_subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, hero_subtitle: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Tombol Hero Utama
                </span>
                <input
                  type="text"
                  required
                  value={form.hero_cta}
                  onChange={(e) => setForm((p) => ({ ...p, hero_cta: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Tombol Hero Sekunder
                </span>
                <input
                  type="text"
                  value={form.hero_secondary_cta}
                  onChange={(e) => setForm((p) => ({ ...p, hero_secondary_cta: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Label Scroll Cue
                </span>
                <input
                  type="text"
                  value={form.home_sections.hero_scroll_label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: { ...p.home_sections, hero_scroll_label: e.target.value },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Strip Software &amp; Keahlian (pisahkan koma)
                </span>
                <input
                  type="text"
                  value={marqueeText}
                  onChange={(e) => setMarqueeText(e.target.value)}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>
            </div>
          </article>

          {/* 4 Split & Banner Sections */}
          {(
            [
              {
                key: 'edit_video',
                num: '02',
                heading: 'Seksi Edit Video & Edit Feed',
              },
              {
                key: 'animasi_3d',
                num: '04',
                heading: 'Seksi 3D Animasi Logo & Teks',
              },
              {
                key: 'produksi',
                num: '05',
                heading: 'Seksi Videographer & Photographer',
              },
              {
                key: 'banner',
                num: '06',
                heading: 'Banner Pendekatan Kreatif',
              },
            ] as const
          ).map((sec) => {
            const block = form.home_sections[sec.key];
            return (
              <article
                key={sec.key}
                className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="border-b border-outline-variant pb-gutter-sm">
                  <span className="font-label text-label-md text-primary uppercase">
                    {sec.num} · Konten Beranda
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">{sec.heading}</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Label Atas (Eyebrow)
                    </span>
                    <input
                      type="text"
                      value={block.eyebrow}
                      onChange={(e) => updateSectionBlock(sec.key, 'eyebrow', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tombol CTA
                    </span>
                    <input
                      type="text"
                      value={block.cta_label}
                      onChange={(e) => updateSectionBlock(sec.key, 'cta_label', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi (Enter = baris baru)
                    </span>
                    <textarea
                      rows={2}
                      required
                      value={block.title}
                      onChange={(e) => updateSectionBlock(sec.key, 'title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Deskripsi Paragraf
                    </span>
                    <textarea
                      rows={3}
                      value={block.description}
                      onChange={(e) => updateSectionBlock(sec.key, 'description', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                    />
                  </label>
                </div>
              </article>
            );
          })}

          {/* Section 03 Services Intro + Section 07 Tentang + Section 08 Portfolio Intro + Footer */}
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                03 · Intro Bagian Layanan Kreatif
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Judul &amp; Deskripsi Grid 6 Layanan
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">Judul Seksi</span>
                <input
                  type="text"
                  required
                  value={form.home_sections.services_intro.title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        services_intro: { ...p.home_sections.services_intro, title: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">Deskripsi</span>
                <textarea
                  rows={2}
                  value={form.home_sections.services_intro.description}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        services_intro: {
                          ...p.home_sections.services_intro,
                          description: e.target.value,
                        },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>
            </div>
          </article>

          {/* Tentang ANINDITA */}
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                07 · Tentang ANINDITA
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Profil Studio &amp; Tombol Aksi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">Label Atas</span>
                <input
                  type="text"
                  value={form.home_sections.tentang.eyebrow}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        tentang: { ...p.home_sections.tentang, eyebrow: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">Judul Seksi</span>
                <input
                  type="text"
                  required
                  value={form.home_sections.tentang.title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        tentang: { ...p.home_sections.tentang, title: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">Deskripsi</span>
                <textarea
                  rows={3}
                  value={form.home_sections.tentang.description}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        tentang: { ...p.home_sections.tentang, description: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Tombol Utama
                </span>
                <input
                  type="text"
                  value={form.home_sections.tentang.cta_primary}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        tentang: { ...p.home_sections.tentang, cta_primary: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Tombol Sekunder
                </span>
                <input
                  type="text"
                  value={form.home_sections.tentang.cta_secondary}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        tentang: { ...p.home_sections.tentang, cta_secondary: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>
            </div>
          </article>

          {/* Portfolio Intro + Footer Contact */}
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                08 · Karya Terbaru &amp; Footer Kolaborasi
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Judul Seksi Portofolio &amp; Formulir Footer
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Judul Seksi Karya Terbaru
                </span>
                <input
                  type="text"
                  required
                  value={form.home_sections.portfolio_intro.title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        portfolio_intro: {
                          ...p.home_sections.portfolio_intro,
                          title: e.target.value,
                        },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Teks Tautan Portofolio
                </span>
                <input
                  type="text"
                  value={form.home_sections.portfolio_intro.cta_label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        portfolio_intro: {
                          ...p.home_sections.portfolio_intro,
                          cta_label: e.target.value,
                        },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Judul Footer Kolaborasi
                </span>
                <input
                  type="text"
                  required
                  value={form.home_sections.footer.title}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        footer: { ...p.home_sections.footer, title: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Teks Tombol Kirim Pesan
                </span>
                <input
                  type="text"
                  required
                  value={form.home_sections.footer.cta_label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        footer: { ...p.home_sections.footer, cta_label: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Deskripsi Footer Kolaborasi
                </span>
                <textarea
                  rows={2}
                  value={form.home_sections.footer.subtitle}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      home_sections: {
                        ...p.home_sections,
                        footer: { ...p.home_sections.footer, subtitle: e.target.value },
                      },
                    }))
                  }
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>
            </div>
          </article>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: TEKS & DATA STATIS 3 TAB (PAKET, PORTOFOLIO, CHECKOUT) */}
      {/* ================================================================= */}
      {subTab === 'subpages' && (
        <div key="subpages" className="tab-panel-enter flex flex-col gap-gutter-lg">
          {/* Sub-page Switcher */}
          <div className="bg-surface border border-outline-variant rounded-md p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'pricing', label: 'Paket & Harga', icon: 'sell' },
                  { id: 'portfolio', label: 'Portofolio', icon: 'perm_media' },
                  { id: 'checkout', label: 'Checkout', icon: 'shopping_bag' },
                ] as const
              ).map((item) => {
                const active = subpageView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSubpageView(item.id)}
                    className={`shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded font-body text-xs sm:text-body-sm transition-all ${
                      active
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-primary border border-outline-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm sm:text-title-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="font-body text-xs sm:text-body-sm text-outline">
              Klik &ldquo;Simpan Perubahan&rdquo; di bawah untuk menerapkan teks.
            </span>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* A. TAB PAKET & HARGA                                            */}
          {/* --------------------------------------------------------------- */}
          {subpageView === 'pricing' && (
            <div key="sp-pricing" className="tab-panel-enter flex flex-col gap-gutter-lg">
              {/* Hero & Highlight Diskon */}
              <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-sm">
                  <span className="font-label text-label-md text-primary uppercase">
                    Tab Paket &amp; Harga · /paket-harga
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Hero, Highlight Diskon, Bundling &amp; Tarif Satuan
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Hero Paket &amp; Harga
                    </span>
                    <input
                      type="text"
                      required
                      value={form.pages_copy.pricing_title}
                      onChange={(e) => updatePageCopy('pricing_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Hero Paket &amp; Harga
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.pricing_subtitle}
                      onChange={(e) => updatePageCopy('pricing_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi Highlight Diskon
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_discount_title}
                      onChange={(e) => updatePageCopy('pricing_discount_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tombol Promo Diskon
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_discount_cta}
                      onChange={(e) => updatePageCopy('pricing_discount_cta', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Seksi Highlight Diskon
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.pricing_discount_subtitle}
                      onChange={(e) => updatePageCopy('pricing_discount_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi Paket Bundling
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_bundling_title}
                      onChange={(e) => updatePageCopy('pricing_bundling_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Seksi Paket Bundling
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_bundling_subtitle}
                      onChange={(e) => updatePageCopy('pricing_bundling_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Label Atas Tarif Satuan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_satuan_eyebrow}
                      onChange={(e) => updatePageCopy('pricing_satuan_eyebrow', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi Tarif Satuan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_satuan_title}
                      onChange={(e) => updatePageCopy('pricing_satuan_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Seksi Tarif Satuan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_satuan_subtitle}
                      onChange={(e) => updatePageCopy('pricing_satuan_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tombol Kartu Satuan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_satuan_cta}
                      onChange={(e) => updatePageCopy('pricing_satuan_cta', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi FAQ
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_faq_title}
                      onChange={(e) => updatePageCopy('pricing_faq_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Seksi FAQ
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.pricing_faq_subtitle}
                      onChange={(e) => updatePageCopy('pricing_faq_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Deskripsi Footer Halaman Paket &amp; Harga
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.pricing_footer_subtitle}
                      onChange={(e) => updatePageCopy('pricing_footer_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>
                </div>
              </article>

              {/* CRUD Manajemen FAQ Database */}
              <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-sm flex flex-col gap-1">
                  <span className="font-label text-label-md text-primary uppercase">
                    Data FAQ · Database Supabase
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Kelola Daftar Pertanyaan (FAQ) Halaman Paket &amp; Harga
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Tambah, ubah, sembunyikan, atau hapus daftar FAQ secara langsung di Supabase.
                  </p>
                </div>

                {/* Add / Edit FAQ Inline Editor */}
                <div className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                  <span className="font-label text-label-sm text-primary uppercase">
                    {editingFaqId ? 'Edit Pertanyaan FAQ' : 'Tambah FAQ Baru'}
                  </span>
                  <input
                    ref={faqQuestionRef}
                    type="text"
                    aria-invalid={faqErrorField === 'question'}
                    value={faqQuestion}
                    onChange={(e) => {
                      setFaqQuestion(e.target.value);
                      if (faqErrorField === 'question') setFaqErrorField(null);
                    }}
                    placeholder="Tulis pertanyaan yang sering ditanyakan klien..."
                    className={`px-3 py-2 bg-surface border rounded font-body text-body-sm ${
                      faqErrorField === 'question'
                        ? 'border-2 border-error ring-4 ring-error/15'
                        : 'border-outline-variant'
                    }`}
                  />
                  <textarea
                    ref={faqAnswerRef}
                    rows={3}
                    aria-invalid={faqErrorField === 'answer'}
                    value={faqAnswer}
                    onChange={(e) => {
                      setFaqAnswer(e.target.value);
                      if (faqErrorField === 'answer') setFaqErrorField(null);
                    }}
                    placeholder="Tulis jawaban lengkapnya..."
                    className={`px-3 py-2 bg-surface border rounded font-body text-body-sm ${
                      faqErrorField === 'answer'
                        ? 'border-2 border-error ring-4 ring-error/15'
                        : 'border-outline-variant'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={faqBusy}
                      onClick={handleSaveFaq}
                      className="px-4 py-2 rounded bg-primary text-on-primary border border-primary font-body text-label-lg hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
                    >
                      {faqBusy
                        ? 'Menyimpan...'
                        : editingFaqId
                          ? 'Simpan Perubahan FAQ'
                          : 'Tambah FAQ'}
                    </button>
                    {editingFaqId && (
                      <button
                        type="button"
                        onClick={cancelEditFaq}
                        className="px-3 py-2 rounded bg-surface text-on-surface-variant border border-outline-variant font-body text-body-sm hover:border-primary"
                      >
                        Batal Edit
                      </button>
                    )}
                  </div>
                </div>

                {/* Existing FAQs List */}
                <div className="flex flex-col gap-2.5">
                  {faqs.map((faq) => (
                    <div
                      key={faq.id}
                      className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-headline text-title-md text-on-surface break-words">
                            {faq.question}
                          </span>
                          <span
                            className={`font-label text-label-sm shrink-0 ${
                              faq.is_published ? 'text-primary' : 'text-outline'
                            }`}
                          >
                            ({faq.is_published ? 'Tayang' : 'Draft'})
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant break-words">
                          {faq.answer}
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant/60">
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => startEditFaq(faq)}
                          className="px-2.5 py-1 rounded bg-primary text-on-primary border border-primary font-body text-body-sm"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => handleToggleFaqPublish(faq)}
                          className="px-2.5 py-1 rounded bg-surface text-primary border border-outline-variant hover:border-primary font-body text-body-sm"
                        >
                          {faq.is_published ? 'Draft' : 'Tayang'}
                        </button>
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => handleDeleteFaq(faq.id)}
                          aria-label="Hapus FAQ"
                          className="p-1 text-outline hover:text-error"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                  {faqs.length === 0 && (
                    <p className="font-body text-body-sm text-outline text-center py-4">
                      Belum ada FAQ di database.
                    </p>
                  )}
                </div>
              </article>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* B. TAB PORTOFOLIO                                               */}
          {/* --------------------------------------------------------------- */}
          {subpageView === 'portfolio' && (
            <div key="sp-portfolio" className="tab-panel-enter flex flex-col gap-gutter-lg">
              {/* Real-time Database Metrics Preview + Editable Labels */}
              <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-sm flex flex-col gap-1">
                  <span className="font-label text-label-md text-primary uppercase">
                    Statistik Otomatis dari Database
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    3 Angka Riil Supabase &amp; Label Tampilan
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Angka dihitung otomatis dari pesanan berstatus <strong>Selesai</strong> di
                    Daftar Pesanan Masuk serta testimoni yang berstatus Tayang. Anda tetap dapat
                    mengubah teks label keterangannya di bawah.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                  {(
                    [
                      { idx: 0, key: 'portfolio_metric_1_label' },
                      { idx: 1, key: 'portfolio_metric_2_label' },
                      { idx: 2, key: 'portfolio_metric_3_label' },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col items-center text-center gap-2"
                    >
                      <span className="font-display text-headline-sm text-primary tabular-nums">
                        {realPortfolioMetrics[item.idx]?.value ?? '0'}
                      </span>
                      <input
                        type="text"
                        value={form.pages_copy[item.key]}
                        onChange={(e) => updatePageCopy(item.key, e.target.value)}
                        className="w-full px-3 py-1.5 bg-surface border border-outline-variant rounded font-body text-body-sm text-center"
                      />
                    </div>
                  ))}
                </div>
              </article>

              {/* All Portfolio Page Texts */}
              <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-sm">
                  <span className="font-label text-label-md text-primary uppercase">
                    Tab Portofolio · /portofolio
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Hero, Seksi Studi Kasus, Testimoni &amp; Footer
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Hero Portofolio
                    </span>
                    <input
                      type="text"
                      required
                      value={form.pages_copy.portfolio_title}
                      onChange={(e) => updatePageCopy('portfolio_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Hero Portofolio
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.portfolio_subtitle}
                      onChange={(e) => updatePageCopy('portfolio_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Label Atas Seksi Studi Kasus
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.portfolio_cases_eyebrow}
                      onChange={(e) => updatePageCopy('portfolio_cases_eyebrow', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi Studi Kasus
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.portfolio_cases_title}
                      onChange={(e) => updatePageCopy('portfolio_cases_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tautan CTA di Setiap Kartu Studi Kasus
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.portfolio_cases_cta}
                      onChange={(e) => updatePageCopy('portfolio_cases_cta', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Label Atas Seksi Testimoni
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.portfolio_testimonials_eyebrow}
                      onChange={(e) =>
                        updatePageCopy('portfolio_testimonials_eyebrow', e.target.value)
                      }
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Seksi Testimoni
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.portfolio_testimonials_title}
                      onChange={(e) =>
                        updatePageCopy('portfolio_testimonials_title', e.target.value)
                      }
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Deskripsi Footer Halaman Portofolio
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.portfolio_footer_subtitle}
                      onChange={(e) => updatePageCopy('portfolio_footer_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>
                </div>
              </article>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* C. TAB CHECKOUT                                                 */}
          {/* --------------------------------------------------------------- */}
          {subpageView === 'checkout' && (
            <div key="sp-checkout" className="tab-panel-enter flex flex-col gap-gutter-lg">
              <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-sm">
                  <span className="font-label text-label-md text-primary uppercase">
                    Tab Checkout · /checkout
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Hero, Katalog, Keranjang, Form Brief, Pilihan Deadline &amp; DP
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tautan Kembali
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_back_label}
                      onChange={(e) => updatePageCopy('checkout_back_label', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Persentase Estimasi DP Awal (%)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form.pages_copy.checkout_dp_percent}
                      onChange={(e) =>
                        updatePageCopy(
                          'checkout_dp_percent',
                          Math.max(0, Math.min(100, Number(e.target.value) || 0))
                        )
                      }
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm tabular-nums"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Hero Checkout
                    </span>
                    <input
                      type="text"
                      required
                      value={form.pages_copy.checkout_title}
                      onChange={(e) => updatePageCopy('checkout_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Hero Checkout
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.checkout_subtitle}
                      onChange={(e) => updatePageCopy('checkout_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Blok Tambah Layanan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_catalog_title}
                      onChange={(e) => updatePageCopy('checkout_catalog_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Blok Tambah Layanan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_catalog_subtitle}
                      onChange={(e) => updatePageCopy('checkout_catalog_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Blok Keranjang Pesanan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_cart_title}
                      onChange={(e) => updatePageCopy('checkout_cart_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Pesan Utama Keranjang Kosong
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_empty_title}
                      onChange={(e) => updatePageCopy('checkout_empty_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Keterangan Keranjang Kosong
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_empty_subtitle}
                      onChange={(e) => updatePageCopy('checkout_empty_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Blok Detail Pemesan &amp; Brief
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_form_title}
                      onChange={(e) => updatePageCopy('checkout_form_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Subjudul Blok Detail Pemesan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_form_subtitle}
                      onChange={(e) => updatePageCopy('checkout_form_subtitle', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Pilihan Dropdown Target Selesai (1 Pilihan per Baris)
                    </span>
                    <textarea
                      rows={3}
                      value={deadlineOptionsText}
                      onChange={(e) => setDeadlineOptionsText(e.target.value)}
                      placeholder={'Normal (5–7 Hari Kerja)\nEkspres (2–3 Hari Kerja)\nJadwal Fleksibel'}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Placeholder Kolom Catatan Brief
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_notes_placeholder}
                      onChange={(e) => updatePageCopy('checkout_notes_placeholder', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Label Atas Ringkasan Pesanan
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_summary_eyebrow}
                      onChange={(e) => updatePageCopy('checkout_summary_eyebrow', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Ringkasan Estimasi
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_summary_title}
                      onChange={(e) => updatePageCopy('checkout_summary_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Judul Pratinjau Template Chat WhatsApp
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_wa_preview_title}
                      onChange={(e) => updatePageCopy('checkout_wa_preview_title', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tombol Kirim Pesanan WhatsApp
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_submit_label}
                      onChange={(e) => updatePageCopy('checkout_submit_label', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Teks Tombol Salin Template Chat
                    </span>
                    <input
                      type="text"
                      value={form.pages_copy.checkout_copy_label}
                      onChange={(e) => updatePageCopy('checkout_copy_label', e.target.value)}
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline uppercase">
                      Deskripsi Footer Khusus Checkout (Opsional)
                    </span>
                    <textarea
                      rows={2}
                      value={form.pages_copy.checkout_footer_subtitle}
                      onChange={(e) => updatePageCopy('checkout_footer_subtitle', e.target.value)}
                      placeholder="Kosongkan untuk mengikuti deskripsi footer utama."
                      className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                    />
                  </label>
                </div>
              </article>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: IDENTITAS, KONTAK & KAPASITAS                          */}
      {/* ================================================================= */}
      {subTab === 'identity' && (
        <article
          key="identity"
          className="tab-panel-enter bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
            <span className="font-label text-label-md text-primary uppercase">
              Identitas &amp; Kontak Resmi
            </span>
            <h2 className="font-headline text-title-lg text-on-surface">
              Brand, WhatsApp Checkout, Sosial Media &amp; Kapasitas Studio
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">Nama Studio</span>
              <input
                type="text"
                required
                value={form.studio_name}
                onChange={(e) => setForm((p) => ({ ...p, studio_name: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Nomor WhatsApp Admin (Checkout)
              </span>
              <input
                type="text"
                required
                value={form.wa_number}
                onChange={(e) => setForm((p) => ({ ...p, wa_number: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">Email Resmi</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Link Instagram
              </span>
              <input
                type="url"
                value={form.instagram_url}
                onChange={(e) => setForm((p) => ({ ...p, instagram_url: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">Link YouTube</span>
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm((p) => ({ ...p, youtube_url: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Teks Hak Cipta Footer
              </span>
              <input
                type="text"
                required
                value={form.copyright_text}
                onChange={(e) => setForm((p) => ({ ...p, copyright_text: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Kapasitas Studio Minggu Ini (%)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={form.studio_capacity_percent}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    studio_capacity_percent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  }))
                }
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Catatan Kapasitas Studio
              </span>
              <input
                type="text"
                value={form.studio_capacity_note}
                onChange={(e) => setForm((p) => ({ ...p, studio_capacity_note: e.target.value }))}
                className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
              />
            </label>
          </div>
        </article>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 5: TEMA & VISIBILITAS SEKSI                               */}
      {/* ================================================================= */}
      {subTab === 'theme' && (
        <div key="theme" className="tab-panel-enter flex flex-col gap-gutter-lg">
          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Desain &amp; Tema
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Warna Website, Gradasi &amp; Tipografi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Palet Warna Utama
                </span>
                <StudioSelect
                  value={form.theme_preset}
                  ariaLabel="Palet Warna Utama"
                  options={[
                    { value: 'blue-white' as ThemePreset, label: 'Biru Cerah Gradasi Putih (Aktif)' },
                    { value: 'cyan-fresh' as ThemePreset, label: 'Biru Sian Kreatif' },
                    { value: 'ocean-clean' as ThemePreset, label: 'Biru Laut Minimalis' },
                  ]}
                  onChange={(val) => setForm((p) => ({ ...p, theme_preset: val }))}
                  className="w-full min-h-[44px] px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Pasangan Font
                </span>
                <StudioSelect
                  value={form.font_pair}
                  ariaLabel="Pasangan Font"
                  options={[
                    { value: 'redhat-instrument' as FontPair, label: 'Red Hat Text + Instrument Sans' },
                    { value: 'plusjakarta' as FontPair, label: 'Plus Jakarta Sans + Inter' },
                    { value: 'space-grotesk' as FontPair, label: 'Space Grotesk + DM Sans' },
                  ]}
                  onChange={(val) => setForm((p) => ({ ...p, font_pair: val }))}
                  className="w-full min-h-[44px] px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Bentuk Sudut Kartu &amp; Tombol
                </span>
                <StudioSelect
                  value={form.radius_style}
                  ariaLabel="Bentuk Sudut Kartu dan Tombol"
                  options={[
                    { value: 'balanced' as RadiusStyle, label: 'Modern Seimbang (6px / 12px)' },
                    { value: 'soft' as RadiusStyle, label: 'Membulat Lembut (12px / 20px)' },
                    { value: 'sharp' as RadiusStyle, label: 'Tegas Minimalis (4px / 6px)' },
                  ]}
                  onChange={(val) => setForm((p) => ({ ...p, radius_style: val }))}
                  className="w-full min-h-[44px] px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                />
              </div>
            </div>
          </article>

          <article className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Navigasi &amp; Bagian Halaman
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Atur Menu Header &amp; Seksi yang Ditampilkan
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {(
                [
                  ['services_grid', 'Bagian 6 Kartu Layanan'],
                  ['showcase_3d', 'Showcase 3D Logo & Text'],
                  ['pricing_page', 'Halaman Paket & Harga'],
                  ['case_studies', 'Testimoni & Studi Kasus'],
                  ['checkout_wa', 'Keranjang & Checkout WA'],
                  ['footer_contact', 'Footer Halo, Mari Berkolaborasi'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="card-motion-sm studio-spotlight p-gutter-md rounded bg-surface-container-low hover:bg-surface border border-outline-variant hover:border-primary/60 flex items-center justify-between gap-gutter-sm cursor-pointer"
                >
                  <span className="font-body text-body-md text-on-surface">{label}</span>
                  <input
                    type="checkbox"
                    checked={form.sections[key]}
                    onChange={() => toggleSection(key)}
                    className="w-5 h-5 rounded text-primary border-outline-variant focus:ring-primary"
                  />
                </label>
              ))}
            </div>
          </article>
        </div>
      )}

      {/* Persistent Sticky Bottom Save Bar (floats cleanly above AdminMobileBottomNav on < lg) */}
      <div className="sticky bottom-[calc(6.2rem+env(safe-area-inset-bottom))] lg:bottom-3 z-20 bg-surface/95 backdrop-blur-md border-2 border-primary/30 rounded-md p-3 sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md shadow-[0_14px_30px_-18px_rgba(0,83,219,0.28)]">
        <p className="hidden sm:block font-body text-body-sm text-on-surface-variant">
          Semua perubahan teks &amp; foto disimpan langsung ke Supabase dan aktif di seluruh
          halaman publik ANINDITA.
        </p>
        <div className="flex items-center gap-2 sm:gap-gutter-sm w-full sm:w-auto">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="btn-motion flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-body-sm sm:text-label-lg px-3 sm:px-gutter-md py-2.5 rounded border border-primary hover:bg-surface-container-high disabled:opacity-60"
          >
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingKey !== null}
            className="btn-motion btn-auto-sheen flex-[2] sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-body-sm sm:text-label-lg px-4 sm:px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-title-md ${saving ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              save
            </span>
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
