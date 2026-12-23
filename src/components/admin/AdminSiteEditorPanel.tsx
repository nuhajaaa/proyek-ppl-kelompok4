'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SafeImage } from '@/components/SafeImage';
import {
  DEFAULT_SITE_SETTINGS,
  type FontPair,
  type HomeSectionTextBlock,
  type RadiusStyle,
  type SiteMediaConfig,
  type SiteSettings,
  type ThemePreset,
} from '@/types/studio';

interface AdminSiteEditorPanelProps {
  settings: SiteSettings;
  onUpdated: (next: SiteSettings) => void;
}

type EditorSubTab = 'media' | 'home-text' | 'subpages' | 'identity' | 'theme';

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
  ];

export function AdminSiteEditorPanel({ settings, onUpdated }: AdminSiteEditorPanelProps) {
  const router = useRouter();
  const [subTab, setSubTab] = useState<EditorSubTab>('media');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [marqueeText, setMarqueeText] = useState(settings.marquee_tools.join(', '));
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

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

    const payload: SiteSettings = {
      ...form,
      marquee_tools: tools.length > 0 ? tools : settings.marquee_tools,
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

  function updateImpactMetric(index: number, field: 'value' | 'label', value: string) {
    setForm((prev) => ({
      ...prev,
      impact_metrics: prev.impact_metrics.map((m, i) =>
        i === index ? { ...m, [field]: value } : m
      ),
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
    { id: 'subpages', label: 'Sub-Halaman & Metrik', icon: 'web' },
    { id: 'identity', label: 'Identitas & Kontak', icon: 'badge' },
    { id: 'theme', label: 'Tema & Visibilitas', icon: 'palette' },
  ];

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
      {/* Sub-tab Navigation Bar (Horizontally scrollable on mobile) */}
      <div className="bg-surface border border-outline-variant rounded-md p-2 flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar">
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
          <article className="card-motion-sm studio-spotlight bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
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

          {/* All 6 Main Website Photo Slots */}
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Galeri Foto Website Utama
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Ubah Semua Foto &amp; Latar Belakang Beranda
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Unggah gambar dari komputer Anda (tersimpan otomatis di Supabase Storage) atau
                ganti URL gambar di setiap seksi halaman utama.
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
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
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
                className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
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
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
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
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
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
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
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
      {/* SUB-TAB 3: SUB-HALAMAN & METRIK DAMPAK                            */}
      {/* ================================================================= */}
      {subTab === 'subpages' && (
        <div key="subpages" className="tab-panel-enter flex flex-col gap-gutter-lg">
          {/* Impact Metrics */}
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                Statistik &amp; Metrik Dampak
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                3 Angka Keunggulan (Halaman Portofolio &amp; Testimoni)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {form.impact_metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm"
                >
                  <span className="font-label text-label-sm text-primary uppercase">
                    Metrik #{idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    value={m.value}
                    onChange={(e) => updateImpactMetric(idx, 'value', e.target.value)}
                    placeholder="140+"
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-headline text-title-lg text-primary"
                  />
                  <input
                    type="text"
                    required
                    value={m.label}
                    onChange={(e) => updateImpactMetric(idx, 'label', e.target.value)}
                    placeholder="Proyek Visual Selesai"
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm"
                  />
                </div>
              ))}
            </div>
          </article>

          {/* Subpage Hero Texts */}
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="border-b border-outline-variant pb-gutter-sm">
              <span className="font-label text-label-md text-primary uppercase">
                Teks Hero Sub-Halaman
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Halaman Paket &amp; Harga, Portofolio, dan Checkout
              </h2>
            </div>

            {(
              [
                {
                  label: 'Halaman Paket & Harga (/paket-harga)',
                  badgeKey: 'pricing_badge',
                  titleKey: 'pricing_title',
                  subKey: 'pricing_subtitle',
                },
                {
                  label: 'Halaman Portofolio & Testimoni (/portofolio)',
                  badgeKey: 'portfolio_badge',
                  titleKey: 'portfolio_title',
                  subKey: 'portfolio_subtitle',
                },
                {
                  label: 'Halaman Checkout WhatsApp (/checkout)',
                  badgeKey: 'checkout_badge',
                  titleKey: 'checkout_title',
                  subKey: 'checkout_subtitle',
                },
              ] as const
            ).map((pg) => (
              <div
                key={pg.label}
                className="p-gutter-md rounded bg-surface-container-low border border-outline-variant grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
              >
                <div className="md:col-span-2 font-headline text-title-md text-on-surface">
                  {pg.label}
                </div>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-outline uppercase">Badge</span>
                  <input
                    type="text"
                    value={form.pages_copy[pg.badgeKey]}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        pages_copy: { ...p.pages_copy, [pg.badgeKey]: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-outline uppercase">Judul</span>
                  <input
                    type="text"
                    required
                    value={form.pages_copy[pg.titleKey]}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        pages_copy: { ...p.pages_copy, [pg.titleKey]: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm"
                  />
                </label>
                <label className="md:col-span-2 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-outline uppercase">Subjudul</span>
                  <textarea
                    rows={2}
                    value={form.pages_copy[pg.subKey]}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        pages_copy: { ...p.pages_copy, [pg.subKey]: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-body-sm"
                  />
                </label>
              </div>
            ))}
          </article>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: IDENTITAS, KONTAK & KAPASITAS                          */}
      {/* ================================================================= */}
      {subTab === 'identity' && (
        <article
          key="identity"
          className="tab-panel-enter bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg"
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
          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-md text-primary uppercase">
                Desain &amp; Tema
              </span>
              <h2 className="font-headline text-title-lg text-on-surface">
                Warna Website, Gradasi &amp; Tipografi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Palet Warna Utama
                </span>
                <select
                  value={form.theme_preset}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, theme_preset: e.target.value as ThemePreset }))
                  }
                  className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                >
                  <option value="blue-white">Biru Cerah Gradasi Putih (Aktif)</option>
                  <option value="cyan-fresh">Biru Sian Kreatif</option>
                  <option value="ocean-clean">Biru Laut Minimalis</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Pasangan Font
                </span>
                <select
                  value={form.font_pair}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, font_pair: e.target.value as FontPair }))
                  }
                  className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                >
                  <option value="redhat-instrument">Red Hat Text + Instrument Sans</option>
                  <option value="plusjakarta">Plus Jakarta Sans + Inter</option>
                  <option value="space-grotesk">Space Grotesk + DM Sans</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Bentuk Sudut Kartu &amp; Tombol
                </span>
                <select
                  value={form.radius_style}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, radius_style: e.target.value as RadiusStyle }))
                  }
                  className="px-gutter-md py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                >
                  <option value="balanced">Modern Seimbang (6px / 12px)</option>
                  <option value="soft">Membulat Lembut (12px / 20px)</option>
                  <option value="sharp">Tegas Minimalis (4px / 6px)</option>
                </select>
              </label>
            </div>
          </article>

          <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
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

      {/* Persistent Sticky Bottom Save Bar */}
      <div className="animate-hero-up sticky bottom-3 z-20 bg-surface/95 backdrop-blur-md border-2 border-primary/30 rounded-md p-3.5 sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md shadow-[0_14px_30px_-18px_rgba(0,83,219,0.28)]">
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
