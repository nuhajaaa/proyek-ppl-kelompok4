'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { SafeImage } from '@/components/SafeImage';
import { ImageLightbox } from '@/components/ImageLightbox';
import { StudioSelect } from '@/components/StudioSelect';
import type { PortfolioItem, TestimonialItem } from '@/types/studio';

interface AdminPortfolioPanelProps {
  portfolio: PortfolioItem[];
  testimonials: TestimonialItem[];
  onPortfolioChange: (next: PortfolioItem[]) => void;
  onTestimonialsChange: (next: TestimonialItem[]) => void;
}

const EMPTY_PORT_FORM = {
  title: '',
  category: '3D Animasi Logo & Teks',
  category_slug: '3d' as '3d' | 'produksi' | 'editing',
  client: '',
  media_url: '',
  description: '',
  metric_1_value: '+150%',
  metric_1_label: 'Jangkauan Konten',
  metric_2_value: '4K',
  metric_2_label: 'Kualitas Render',
  is_featured_home: false,
};

const EMPTY_TESTI_FORM = {
  name: '',
  role: '',
  rating: 5,
  quote: '',
  avatar_url: '',
};

export function AdminPortfolioPanel({
  portfolio,
  testimonials,
  onPortfolioChange,
  onTestimonialsChange,
}: AdminPortfolioPanelProps) {
  const [showPortModal, setShowPortModal] = useState(false);
  const [editingPort, setEditingPort] = useState<PortfolioItem | null>(null);
  const [portForm, setPortForm] = useState(EMPTY_PORT_FORM);

  const [showTestiModal, setShowTestiModal] = useState(false);
  const [editingTesti, setEditingTesti] = useState<TestimonialItem | null>(null);
  const [testiForm, setTestiForm] = useState(EMPTY_TESTI_FORM);

  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null);

  // Lock background scroll & close modals with Escape
  useEffect(() => {
    if (!showPortModal && !showTestiModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewImage) return;
        if (showPortModal) setShowPortModal(false);
        if (showTestiModal) setShowTestiModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showPortModal, showTestiModal, previewImage]);

  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    folder: string,
    onDone: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        onDone(json.url);
      } else {
        setUploadError(json.error || 'Gagal mengunggah gambar.');
      }
    } catch {
      setUploadError('Terjadi gangguan jaringan saat mengunggah gambar.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  }

  function openCreatePortfolio() {
    setEditingPort(null);
    setPortForm(EMPTY_PORT_FORM);
    setShowPortModal(true);
  }

  function openEditPortfolio(item: PortfolioItem) {
    setEditingPort(item);
    setPortForm({
      title: item.title,
      category: item.category,
      category_slug: item.category_slug,
      client: item.client,
      media_url: item.media_url,
      description: item.description,
      metric_1_value: item.metric_1_value,
      metric_1_label: item.metric_1_label,
      metric_2_value: item.metric_2_value,
      metric_2_label: item.metric_2_label,
      is_featured_home: item.is_featured_home,
    });
    setShowPortModal(true);
  }

  async function handleSavePortfolio(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPort) {
        const res = await fetch(`/api/portfolio/${encodeURIComponent(editingPort.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(portForm),
        });
        const json = await res.json();
        if (res.ok && json.item) {
          onPortfolioChange(portfolio.map((p) => (p.id === editingPort.id ? json.item : p)));
          setShowPortModal(false);
        }
      } else {
        const res = await fetch('/api/portfolio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(portForm),
        });
        const json = await res.json();
        if (res.ok && json.item) {
          onPortfolioChange([json.item, ...portfolio]);
          setShowPortModal(false);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePortfolioField(
    item: PortfolioItem,
    field: 'is_published' | 'is_featured_home'
  ) {
    const res = await fetch(`/api/portfolio/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !item[field] }),
    });
    const json = await res.json();
    if (res.ok && json.item) {
      onPortfolioChange(portfolio.map((p) => (p.id === item.id ? json.item : p)));
    }
  }

  async function deletePortfolio(id: string) {
    if (!window.confirm('Hapus proyek portofolio ini secara permanen?')) return;
    const res = await fetch(`/api/portfolio/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      onPortfolioChange(portfolio.filter((p) => p.id !== id));
    }
  }

  function openCreateTestimonial() {
    setEditingTesti(null);
    setTestiForm(EMPTY_TESTI_FORM);
    setUploadError(null);
    setShowTestiModal(true);
  }

  function openEditTestimonial(item: TestimonialItem) {
    setEditingTesti(item);
    setTestiForm({
      name: item.name,
      role: item.role,
      rating: item.rating,
      quote: item.quote,
      avatar_url: item.avatar_url,
    });
    setUploadError(null);
    setShowTestiModal(true);
  }

  async function handleSaveTestimonial(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTesti) {
        const res = await fetch(`/api/testimonials/${encodeURIComponent(editingTesti.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testiForm),
        });
        const json = await res.json();
        if (res.ok && json.item) {
          onTestimonialsChange(testimonials.map((t) => (t.id === editingTesti.id ? json.item : t)));
          setShowTestiModal(false);
        }
      } else {
        const res = await fetch('/api/testimonials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testiForm),
        });
        const json = await res.json();
        if (res.ok && json.item) {
          onTestimonialsChange([json.item, ...testimonials]);
          setShowTestiModal(false);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleTestimonialPublish(item: TestimonialItem) {
    const res = await fetch(`/api/testimonials/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !item.is_published }),
    });
    const json = await res.json();
    if (res.ok && json.item) {
      onTestimonialsChange(testimonials.map((t) => (t.id === item.id ? json.item : t)));
    }
  }

  async function deleteTestimonial(id: string) {
    if (!window.confirm('Hapus testimoni ini secara permanen?')) return;
    const res = await fetch(`/api/testimonials/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      onTestimonialsChange(testimonials.filter((t) => t.id !== id));
    }
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Portfolio Section */}
      <div className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-5 sm:gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-title-lg text-on-surface">
              Manajemen Portofolio &amp; Studi Kasus
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Edit judul, deskripsi, metrik, dan foto proyek yang tampil di Beranda dan halaman
              Portofolio.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreatePortfolio}
            className="btn-motion btn-auto-sheen w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add_photo_alternate
            </span>
            <span>Tambah Portofolio</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
          {portfolio.map((item, idx) => (
            <article
              key={item.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 65}ms` }}
              className="animate-hero-up group card-motion studio-spotlight flex flex-col bg-surface-container-low hover:bg-surface border border-outline-variant hover:border-primary rounded-md overflow-hidden h-full"
            >
              {item.media_url ? (
                <button
                  type="button"
                  onClick={() => setPreviewImage({ src: item.media_url, alt: item.title })}
                  aria-label={`Lihat pratinjau gambar asli ${item.title}`}
                  className="block w-full text-left media-frame media-auto-sheen aspect-video bg-surface-container-high overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div
                    className="w-full h-full animate-auto-ken-burns-card"
                    style={{ animationDelay: `${idx * 1200}ms` }}
                  >
                    <SafeImage
                      src={item.media_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackIcon="perm_media"
                    />
                  </div>
                </button>
              ) : (
                <div className="media-frame media-auto-sheen aspect-video w-full bg-surface-container-high overflow-hidden">
                  <div
                    className="w-full h-full animate-auto-ken-burns-card"
                    style={{ animationDelay: `${idx * 1200}ms` }}
                  >
                    <SafeImage
                      src={item.media_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackIcon="perm_media"
                    />
                  </div>
                </div>
              )}
              <div className="p-gutter-lg flex flex-col justify-between gap-gutter-md flex-1">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-md text-primary uppercase">
                      {item.category}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.is_featured_home && (
                        <span className="font-label text-label-sm text-primary">
                          Beranda
                        </span>
                      )}
                      <span
                        className={`font-label text-label-sm ${item.is_published ? 'text-on-surface-variant' : 'text-outline'
                          }`}
                      >
                        {item.is_published ? 'Tayang' : 'Draft'}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-headline text-title-lg text-on-surface">{item.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                    {item.description || 'Studi kasus kreatif ANINDITA.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-sm border-t border-outline-variant">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPortfolio(item)}
                      className="px-2.5 py-1 rounded border border-primary text-on-primary bg-primary font-body text-body-sm hover:bg-primary-container hover:text-on-primary-container"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePortfolioField(item, 'is_published')}
                      className="px-2.5 py-1 rounded border border-primary text-primary bg-surface font-body text-body-sm hover:bg-surface-container-high"
                    >
                      {item.is_published ? 'Draft' : 'Tayang'}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePortfolioField(item, 'is_featured_home')}
                      className="px-2.5 py-1 rounded border border-outline-variant text-on-surface-variant bg-surface font-body text-body-sm hover:border-primary hover:text-primary"
                    >
                      {item.is_featured_home ? 'Lepas Beranda' : 'Beranda'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePortfolio(item.id)}
                    aria-label="Hapus portofolio"
                    className="text-outline hover:text-error p-1"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-5 sm:gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-title-lg text-on-surface">
              Testimoni Klien Terpublikasi
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Sunting nama, jabatan, kutipan, serta foto avatar klien yang tampil di halaman
              Portofolio &amp; Testimoni.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateTestimonial}
            className="btn-motion w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-gutter-xs bg-surface text-primary font-body text-label-lg px-gutter-md py-2 rounded border border-primary hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              rate_review
            </span>
            <span>Tambah Testimoni</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-gutter-md items-stretch">
          {testimonials.map((t, idx) => (
            <article
              key={t.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 65}ms` }}
              className="animate-hero-up group card-motion-sm studio-spotlight p-4 sm:p-5 rounded-md bg-surface-container-low hover:bg-surface border border-outline-variant hover:border-primary/60 flex flex-col justify-between gap-4 h-full min-w-0"
            >
              <div className="flex flex-col gap-gutter-sm min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1" aria-label={`Rating ${t.rating} dari 5`}>
                    {Array.from({ length: 5 }).map((_, sIdx) => (
                      <span
                        key={sIdx}
                        className={`material-symbols-outlined text-title-sm ${sIdx < t.rating
                          ? 'material-symbols-filled text-[#F59E0B]'
                          : 'text-outline-variant'
                          }`}
                        aria-hidden="true"
                      >
                        star
                      </span>
                    ))}
                    <span className="ml-1 font-label text-label-sm text-[#B45309] tabular-nums">
                      ({t.rating}/5)
                    </span>
                  </div>
                  <span
                    className={`font-label text-label-sm shrink-0 ${t.is_published ? 'text-primary' : 'text-outline'
                      }`}
                  >
                    {t.is_published ? 'Tayang' : 'Draft'}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant break-words">“{t.quote}”</p>
              </div>
              <div className="pt-3 border-t border-outline-variant flex flex-col gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeImage
                    src={t.avatar_url}
                    alt={t.name}
                    className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0"
                    fallbackIcon="person"
                    fallbackLabel=""
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-md text-on-surface truncate">
                      {t.name}
                    </div>
                    <div className="font-body text-body-sm text-outline truncate">{t.role}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-outline-variant/60">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditTestimonial(t)}
                      className="min-h-[34px] px-2.5 py-1 rounded border border-primary bg-primary text-on-primary text-body-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTestimonialPublish(t)}
                      className="min-h-[34px] px-2.5 py-1 rounded border border-outline-variant bg-surface text-body-sm text-primary hover:border-primary"
                    >
                      {t.is_published ? 'Draft' : 'Tayang'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTestimonial(t.id)}
                    aria-label="Hapus testimoni"
                    className="text-outline hover:text-error p-1.5"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Add / Edit Portfolio Modal (Portal to body so fixed always covers full viewport above header/sidebar) */}
      {showPortModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPortModal(false);
            }}
            className="modal-backdrop-enter fixed inset-0 z-[60] bg-on-surface/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-gutter-md"
            role="dialog"
            aria-modal="true"
          >
          <form
            onSubmit={handleSavePortfolio}
            className="modal-card-enter bg-surface border border-outline-variant rounded-md max-w-lg w-full p-4 sm:p-gutter-lg flex flex-col gap-4 sm:gap-gutter-md max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-title-lg text-on-surface">
                {editingPort ? 'Edit Portofolio / Studi Kasus' : 'Tambah Portofolio / Studi Kasus'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPortModal(false)}
                className="w-9 h-9 rounded bg-surface-container border border-outline-variant inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            {portForm.media_url && (
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: portForm.media_url,
                    alt: portForm.title || 'Pratinjau Portofolio',
                  })
                }
                aria-label="Lihat pratinjau gambar asli"
                className="block aspect-video w-full rounded overflow-hidden border border-outline-variant bg-surface-container-low cursor-zoom-in"
              >
                <SafeImage
                  src={portForm.media_url}
                  alt={portForm.title || 'Preview'}
                  className="w-full h-full object-cover"
                  fallbackIcon="perm_media"
                />
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Judul Proyek</span>
                <input
                  type="text"
                  required
                  value={portForm.title}
                  onChange={(e) => setPortForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Contoh: Video Kampanye Kopi Senja"
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Label Kategori
                </span>
                <input
                  type="text"
                  required
                  value={portForm.category}
                  onChange={(e) => setPortForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Filter Tab</span>
                <StudioSelect
                  value={portForm.category_slug}
                  ariaLabel="Filter Tab Portofolio"
                  options={[
                    { value: '3d' as const, label: '3D Animasi' },
                    { value: 'produksi' as const, label: 'Foto & Video' },
                    { value: 'editing' as const, label: 'Edit Video & Feed' },
                  ]}
                  onChange={(val) => setPortForm((p) => ({ ...p, category_slug: val }))}
                  className="w-full min-h-[42px] px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                />
              </div>

              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Foto Thumbnail (URL atau Unggah ke Supabase Storage)
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={portForm.media_url}
                    onChange={(e) => setPortForm((p) => ({ ...p, media_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 min-w-0 w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                  />
                  <label className="shrink-0 min-h-[40px] inline-flex items-center px-3 py-2 rounded border border-primary text-primary bg-surface font-body text-label-lg cursor-pointer hover:bg-surface-container-high">
                    {uploadingImg ? '...' : 'Unggah'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e, 'portfolio', (url) =>
                          setPortForm((p) => ({ ...p, media_url: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </label>

              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Deskripsi</span>
                <textarea
                  rows={2}
                  value={portForm.description}
                  onChange={(e) => setPortForm((p) => ({ ...p, description: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Metrik 1 Nilai
                </span>
                <input
                  type="text"
                  value={portForm.metric_1_value}
                  onChange={(e) => setPortForm((p) => ({ ...p, metric_1_value: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Metrik 1 Label
                </span>
                <input
                  type="text"
                  value={portForm.metric_1_label}
                  onChange={(e) => setPortForm((p) => ({ ...p, metric_1_label: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Metrik 2 Nilai
                </span>
                <input
                  type="text"
                  value={portForm.metric_2_value}
                  onChange={(e) => setPortForm((p) => ({ ...p, metric_2_value: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-outline uppercase">
                  Metrik 2 Label
                </span>
                <input
                  type="text"
                  value={portForm.metric_2_label}
                  onChange={(e) => setPortForm((p) => ({ ...p, metric_2_label: e.target.value }))}
                  className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                />
              </label>

              <label className="sm:col-span-2 flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={portForm.is_featured_home}
                  onChange={(e) =>
                    setPortForm((p) => ({ ...p, is_featured_home: e.target.checked }))
                  }
                  className="rounded text-primary"
                />
                <span className="font-body text-body-sm text-on-surface">
                  Tampilkan juga di bagian &ldquo;Karya &amp; Proyek Terbaru&rdquo; Beranda
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-gutter-sm border-t border-outline-variant">
              <button
                type="submit"
                disabled={saving || uploadingImg}
                className="bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Portofolio'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Add / Edit Testimonial Modal (Portal to body so fixed always covers full viewport above header/sidebar) */}
      {showTestiModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowTestiModal(false);
            }}
            className="modal-backdrop-enter fixed inset-0 z-[60] bg-on-surface/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-gutter-md"
            role="dialog"
            aria-modal="true"
          >
          <form
            onSubmit={handleSaveTestimonial}
            className="modal-card-enter bg-surface border border-outline-variant rounded-md max-w-md w-full p-4 sm:p-gutter-lg flex flex-col gap-4 sm:gap-gutter-md max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-title-lg text-on-surface">
                {editingTesti ? 'Edit Testimoni Klien' : 'Tambah Testimoni Klien'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTestiModal(false)}
                className="w-9 h-9 rounded bg-surface-container border border-outline-variant inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {/* Foto Profil Klien Upload Block */}
              <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                <span className="font-label text-label-sm text-primary uppercase">
                  Foto Profil Klien (Testimoni)
                </span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <SafeImage
                    src={testiForm.avatar_url}
                    alt={testiForm.name || 'Foto Profil Klien'}
                    className="w-16 h-16 rounded-full object-cover border-2 border-primary/30 shrink-0"
                    fallbackIcon="person"
                    fallbackLabel=""
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-primary bg-primary text-on-primary font-body text-body-sm cursor-pointer hover:bg-primary-container hover:text-on-primary-container">
                        <span
                          className={`material-symbols-outlined text-title-sm ${uploadingImg ? 'animate-spin' : ''
                            }`}
                          aria-hidden="true"
                        >
                          {uploadingImg ? 'progress_activity' : 'photo_camera'}
                        </span>
                        <span>{uploadingImg ? 'Mengunggah...' : 'Unggah Foto Profil'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingImg}
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e, 'avatars', (url) =>
                              setTestiForm((p) => ({ ...p, avatar_url: url }))
                            )
                          }
                        />
                      </label>
                      {testiForm.avatar_url && (
                        <button
                          type="button"
                          onClick={() => setTestiForm((p) => ({ ...p, avatar_url: '' }))}
                          className="min-h-[38px] px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-sm text-error hover:border-error"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={testiForm.avatar_url}
                      onChange={(e) => setTestiForm((p) => ({ ...p, avatar_url: e.target.value }))}
                      placeholder="Atau tempel URL foto profil (https://...)"
                      className="w-full min-w-0 px-3 py-1.5 bg-surface border border-outline-variant rounded font-body text-xs text-on-surface"
                    />
                  </div>
                </div>
                {uploadError && (
                  <p className="font-body text-xs text-error">{uploadError}</p>
                )}
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Nama Klien</span>
                <input
                  type="text"
                  required
                  value={testiForm.name}
                  onChange={(e) => setTestiForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full min-w-0 px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Jabatan &amp; Brand
                </span>
                <input
                  type="text"
                  required
                  placeholder="Founder, Kopi Senja"
                  value={testiForm.role}
                  onChange={(e) => setTestiForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full min-w-0 px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Rating (1–5 Bintang)
                </span>
                <StudioSelect
                  value={String(testiForm.rating)}
                  ariaLabel="Rating Testimoni"
                  options={[
                    { value: '5', label: '5 Bintang' },
                    { value: '4', label: '4 Bintang' },
                    { value: '3', label: '3 Bintang' },
                    { value: '2', label: '2 Bintang' },
                    { value: '1', label: '1 Bintang' },
                  ]}
                  onChange={(val) => setTestiForm((p) => ({ ...p, rating: Number(val) }))}
                  className="w-full min-w-0 min-h-[42px] px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                />
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Kutipan</span>
                <textarea
                  rows={3}
                  required
                  value={testiForm.quote}
                  onChange={(e) => setTestiForm((p) => ({ ...p, quote: e.target.value }))}
                  className="w-full min-w-0 px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md"
                />
              </label>
            </div>

            <div className="flex justify-end pt-gutter-sm border-t border-outline-variant">
              <button
                type="submit"
                disabled={saving || uploadingImg}
                className="bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Testimoni'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Simple Single-Image Original Preview */}
      <ImageLightbox
        src={previewImage?.src ?? null}
        alt={previewImage?.alt ?? ''}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
