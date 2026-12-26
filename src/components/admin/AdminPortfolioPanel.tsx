'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { SafeImage } from '@/components/SafeImage';
import { PortfolioMedia } from '@/components/PortfolioMedia';
import { ImageLightbox } from '@/components/ImageLightbox';
import { StudioSelect } from '@/components/StudioSelect';
import { isVideoPortfolioMedia } from '@/lib/media';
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
    onDone: (url: string) => void,
    allowVideo = false
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideoFile =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|ogg)$/i.test(file.name);
    if (isVideoFile && !allowVideo) {
      setUploadError('Kolom ini hanya menerima file gambar (PNG, JPG, WebP, GIF).');
      e.target.value = '';
      return;
    }
    if (isVideoFile && file.size > 50 * 1024 * 1024) {
      setUploadError(
        'Ukuran file video maksimal 50MB. Untuk video lebih besar, unggah ke YouTube / Google Drive lalu tempel tautannya.'
      );
      e.target.value = '';
      return;
    }
    if (!isVideoFile && file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file gambar maksimal 10MB.');
      e.target.value = '';
      return;
    }

    setUploadingImg(true);
    setUploadError(null);
    try {
      // Use direct signed upload to Supabase Storage for videos or files > 3.5 MB
      if (isVideoFile || file.size > 3.5 * 1024 * 1024) {
        const signRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'signed',
            folder,
            filename: file.name,
            contentType: file.type,
            size: file.size,
            allowVideo,
          }),
        });
        const signJson = await signRes.json();
        if (!signRes.ok || !signJson.signedUrl || !signJson.url) {
          setUploadError(signJson.error || 'Gagal menyiapkan unggahan media.');
          return;
        }

        const putRes = await fetch(signJson.signedUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': signJson.contentType || file.type || 'application/octet-stream',
            'x-upsert': 'true',
          },
          body: file,
        });
        if (!putRes.ok) {
          setUploadError('Gagal mengunggah file ke Supabase Storage. Coba lagi.');
          return;
        }
        onDone(signJson.url);
        return;
      }

      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      if (allowVideo) fd.append('allowVideo', '1');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        onDone(json.url);
      } else {
        setUploadError(json.error || 'Gagal mengunggah media.');
      }
    } catch {
      setUploadError('Terjadi gangguan jaringan saat mengunggah media.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  }

  function openCreatePortfolio() {
    setEditingPort(null);
    setPortForm(EMPTY_PORT_FORM);
    setUploadError(null);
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
    setUploadError(null);
    setShowPortModal(true);
  }

  async function handleSavePortfolio(e: FormEvent) {
    e.preventDefault();
    setUploadError(null);
    if (portForm.title.trim().length < 2) {
      setUploadError('Judul proyek minimal 2 karakter.');
      return;
    }
    setSaving(true);
    try {
      if (editingPort) {
        const res = await fetch(`/api/portfolio/${encodeURIComponent(editingPort.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(portForm),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.item) {
          onPortfolioChange(portfolio.map((p) => (p.id === editingPort.id ? json.item : p)));
          setShowPortModal(false);
        } else {
          setUploadError(json?.error || 'Gagal menyimpan perubahan portofolio.');
        }
      } else {
        const res = await fetch('/api/portfolio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(portForm),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.item) {
          onPortfolioChange([json.item, ...portfolio]);
          setShowPortModal(false);
        } else {
          setUploadError(json?.error || 'Gagal menambahkan proyek portofolio.');
        }
      }
    } catch {
      setUploadError('Terjadi gangguan jaringan saat menyimpan portofolio.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePortfolioField(
    item: PortfolioItem,
    field: 'is_published' | 'is_featured_home'
  ) {
    try {
      const res = await fetch(`/api/portfolio/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !item[field] }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.item) {
        onPortfolioChange(portfolio.map((p) => (p.id === item.id ? json.item : p)));
      } else {
        window.alert(json?.error || 'Gagal memperbarui status portofolio.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat memperbarui portofolio.');
    }
  }

  async function deletePortfolio(id: string) {
    if (!window.confirm('Hapus proyek portofolio ini secara permanen?')) return;
    try {
      const res = await fetch(`/api/portfolio/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        onPortfolioChange(portfolio.filter((p) => p.id !== id));
      } else {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal menghapus proyek portofolio.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat menghapus proyek portofolio.');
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
    setUploadError(null);
    if (testiForm.name.trim().length < 2) {
      setUploadError('Nama klien minimal 2 karakter.');
      return;
    }
    if (testiForm.quote.trim().length < 5) {
      setUploadError('Isi testimoni minimal 5 karakter.');
      return;
    }
    setSaving(true);
    try {
      if (editingTesti) {
        const res = await fetch(`/api/testimonials/${encodeURIComponent(editingTesti.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testiForm),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.item) {
          onTestimonialsChange(testimonials.map((t) => (t.id === editingTesti.id ? json.item : t)));
          setShowTestiModal(false);
        } else {
          setUploadError(json?.error || 'Gagal menyimpan perubahan testimoni.');
        }
      } else {
        const res = await fetch('/api/testimonials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testiForm),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.item) {
          onTestimonialsChange([json.item, ...testimonials]);
          setShowTestiModal(false);
        } else {
          setUploadError(json?.error || 'Gagal menambahkan testimoni.');
        }
      }
    } catch {
      setUploadError('Terjadi gangguan jaringan saat menyimpan testimoni.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleTestimonialPublish(item: TestimonialItem) {
    try {
      const res = await fetch(`/api/testimonials/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: !item.is_published }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.item) {
        onTestimonialsChange(testimonials.map((t) => (t.id === item.id ? json.item : t)));
      } else {
        window.alert(json?.error || 'Gagal memperbarui status tayang testimoni.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat memperbarui testimoni.');
    }
  }

  async function deleteTestimonial(id: string) {
    if (!window.confirm('Hapus testimoni ini secara permanen?')) return;
    try {
      const res = await fetch(`/api/testimonials/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        onTestimonialsChange(testimonials.filter((t) => t.id !== id));
      } else {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal menghapus testimoni.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat menghapus testimoni.');
    }
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Portfolio Section */}
      <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-[16px] font-semibold text-slate-900">
              Manajemen Portofolio &amp; Studi Kasus
            </h2>
            <p className="font-body text-[13px] text-slate-500">
              Edit judul, deskripsi, metrik, serta foto atau video proyek yang tampil di Beranda dan
              halaman Portofolio.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreatePortfolio}
            className="w-full sm:w-auto h-[38px] inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13px] font-medium px-3.5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              add_photo_alternate
            </span>
            <span>Tambah Portofolio</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {portfolio.map((item, idx) => {
            const isVideo = isVideoPortfolioMedia(item.media_url);
            return (
              <article
                key={item.id}
                className={`group flex flex-col bg-white border border-slate-200/90 hover:border-slate-300 rounded-[10px] overflow-hidden h-full transition-colors ${!item.is_published ? 'opacity-75' : ''
                  }`}
              >
                {item.media_url ? (
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ src: item.media_url, alt: item.title })}
                    aria-label={
                      isVideo
                        ? `Putar video portofolio ${item.title}`
                        : `Lihat pratinjau gambar asli ${item.title}`
                    }
                    className={`block w-full text-left media-frame aspect-video bg-slate-100 overflow-hidden ${isVideo ? 'cursor-pointer' : 'cursor-zoom-in'
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                  >
                    <PortfolioMedia
                      src={item.media_url}
                      alt={item.title}
                      mode="card"
                      kenBurnsDelayMs={idx * 1200}
                    />
                  </button>
                ) : (
                  <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                    <PortfolioMedia
                      src={item.media_url}
                      alt={item.title}
                      mode="card"
                      kenBurnsDelayMs={idx * 1200}
                    />
                  </div>
                )}
                <div className="p-4 flex flex-col justify-between gap-3.5 flex-1">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-body text-[15px] font-semibold text-slate-900 leading-snug">
                        {item.title}
                      </h3>
                      <span
                        title={item.is_published ? 'Tayang di website' : 'Disimpan sebagai draft'}
                        className="shrink-0 mt-1 inline-flex items-center gap-1.5 font-body text-[11.5px] text-slate-500"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${item.is_published ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                          aria-hidden="true"
                        />
                        <span>{item.is_published ? 'Tayang' : 'Draft'}</span>
                      </span>
                    </div>
                    <p className="font-body text-[13px] text-slate-500 line-clamp-2 leading-relaxed">
                      {item.description || 'Studi kasus kreatif ANINDITA.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditPortfolio(item)}
                        className="h-[32px] px-2.5 rounded-[7px] bg-primary hover:bg-[#0044B8] text-white font-body text-[12.5px] font-medium transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePortfolioField(item, 'is_published')}
                        className="h-[32px] px-2.5 rounded-[7px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-body text-[12.5px] font-medium transition-colors"
                      >
                        {item.is_published ? 'Jadikan Draft' : 'Tayangkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePortfolioField(item, 'is_featured_home')}
                        className={`h-[32px] px-2.5 rounded-[7px] border font-body text-[12.5px] font-medium transition-colors ${item.is_featured_home
                          ? 'border-blue-200 bg-blue-50 text-primary hover:bg-blue-100/70'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                      >
                        {item.is_featured_home ? 'Lepas Beranda' : 'Tampil Beranda'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePortfolio(item.id)}
                      aria-label="Hapus portofolio"
                      className="h-[32px] w-[32px] rounded-[7px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-[16px] font-semibold text-slate-900">
              Testimoni Klien Terpublikasi
            </h2>
            <p className="font-body text-[13px] text-slate-500">
              Sunting nama, jabatan, kutipan, serta foto avatar klien yang tampil di halaman
              Portofolio &amp; Testimoni.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateTestimonial}
            className="w-full sm:w-auto h-[38px] inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 hover:text-slate-900 font-body text-[13px] font-medium px-3.5 rounded-[8px] border border-slate-200/95 transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              rate_review
            </span>
            <span>Tambah Testimoni</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-stretch">
          {testimonials.map((t) => (
            <article
              key={t.id}
              className={`p-4 rounded-[10px] bg-white border border-slate-200/90 hover:border-slate-300 flex flex-col justify-between gap-4 h-full min-w-0 transition-colors ${!t.is_published ? 'opacity-75' : ''
                }`}
            >
              <div className="flex flex-col gap-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`Rating ${t.rating} dari 5`}>
                    {Array.from({ length: 5 }).map((_, sIdx) => (
                      <span
                        key={sIdx}
                        className={`material-symbols-outlined text-[17px] ${sIdx < t.rating
                          ? 'material-symbols-filled text-[#F59E0B]'
                          : 'text-slate-200'
                          }`}
                        aria-hidden="true"
                      >
                        star
                      </span>
                    ))}
                    <span className="ml-1 font-body text-[12px] font-semibold text-amber-700 tabular-nums">
                      {t.rating}.0
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-body text-[11.5px] text-slate-500">
                    <span
                      className={`w-2 h-2 rounded-full ${t.is_published ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      aria-hidden="true"
                    />
                    <span>{t.is_published ? 'Tayang' : 'Draft'}</span>
                  </span>
                </div>
                <p className="font-body text-[13px] text-slate-600 break-words leading-relaxed">
                  “{t.quote}”
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeImage
                    src={t.avatar_url}
                    alt={t.name}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    fallbackIcon="person"
                    fallbackLabel=""
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-body text-[13.5px] font-semibold text-slate-900 truncate">
                      {t.name}
                    </div>
                    <div className="font-body text-[12px] text-slate-500 truncate">{t.role}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1.5 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditTestimonial(t)}
                      className="h-[32px] px-2.5 rounded-[7px] bg-primary hover:bg-[#0044B8] text-white font-body text-[12.5px] font-medium transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTestimonialPublish(t)}
                      className="h-[32px] px-2.5 rounded-[7px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-body text-[12.5px] font-medium transition-colors"
                    >
                      {t.is_published ? 'Jadikan Draft' : 'Tayangkan'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTestimonial(t.id)}
                    aria-label="Hapus testimoni"
                    className="h-[32px] w-[32px] rounded-[7px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Add / Edit Portfolio Modal */}
      {showPortModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowPortModal(false);
            }}
            className="modal-backdrop-enter fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleSavePortfolio}
              className="modal-card-enter bg-white border border-slate-200/95 rounded-[14px] max-w-lg w-full p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto shadow-[0_24px_60px_-16px_rgba(15,23,42,0.24)]"
            >
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3.5">
                <h3 className="font-headline text-[18px] font-semibold text-slate-900">
                  {editingPort ? 'Edit Portofolio / Studi Kasus' : 'Tambah Portofolio / Studi Kasus'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPortModal(false)}
                  aria-label="Tutup modal portofolio"
                  className="w-8 h-8 rounded-[8px] text-slate-400 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {portForm.media_url &&
                (isVideoPortfolioMedia(portForm.media_url) ? (
                  <div className="aspect-video w-full rounded-[9px] overflow-hidden border border-slate-200 bg-black">
                    <PortfolioMedia
                      src={portForm.media_url}
                      alt={portForm.title || 'Pratinjau Video Portofolio'}
                      mode="preview"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: portForm.media_url,
                        alt: portForm.title || 'Pratinjau Portofolio',
                      })
                    }
                    aria-label="Lihat pratinjau gambar asli"
                    className="block aspect-video w-full rounded-[9px] overflow-hidden border border-slate-200 bg-slate-50 cursor-zoom-in"
                  >
                    <PortfolioMedia
                      src={portForm.media_url}
                      alt={portForm.title || 'Preview'}
                      mode="preview"
                    />
                  </button>
                ))}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="sm:col-span-2 flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Judul Proyek
                  </span>
                  <input
                    type="text"
                    required
                    value={portForm.title}
                    onChange={(e) => setPortForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Contoh: Video Kampanye Kopi Senja"
                    className="h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Label Kategori
                  </span>
                  <input
                    type="text"
                    required
                    value={portForm.category}
                    onChange={(e) => setPortForm((p) => ({ ...p, category: e.target.value }))}
                    className="h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Filter Tab
                  </span>
                  <StudioSelect
                    value={portForm.category_slug}
                    ariaLabel="Filter Tab Portofolio"
                    options={[
                      { value: '3d' as const, label: '3D Animasi' },
                      { value: 'produksi' as const, label: 'Foto & Video' },
                      { value: 'editing' as const, label: 'Edit Video & Feed' },
                    ]}
                    onChange={(val) => setPortForm((p) => ({ ...p, category_slug: val }))}
                    className="w-full h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Foto atau Video Portofolio
                  </span>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <input
                      type="text"
                      value={portForm.media_url}
                      onChange={(e) => setPortForm((p) => ({ ...p, media_url: e.target.value }))}
                      placeholder="Tempel URL foto, MP4, YouTube, Vimeo, atau Google Drive..."
                      className="flex-1 min-w-[200px] w-full h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                    />
                    <label className="shrink-0 h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-body text-[13px] font-medium cursor-pointer transition-colors">
                      <span
                        className={`material-symbols-outlined text-[17px] ${uploadingImg ? 'animate-spin' : ''
                          }`}
                        aria-hidden="true"
                      >
                        {uploadingImg ? 'progress_activity' : 'upload'}
                      </span>
                      <span>{uploadingImg ? 'Mengunggah...' : 'Unggah Media'}</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg,video/x-m4v"
                        disabled={uploadingImg}
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(
                            e,
                            'portfolio',
                            (url) => setPortForm((p) => ({ ...p, media_url: url })),
                            true
                          )
                        }
                      />
                    </label>
                    {portForm.media_url && (
                      <button
                        type="button"
                        onClick={() => setPortForm((p) => ({ ...p, media_url: '' }))}
                        className="shrink-0 h-[40px] px-3 rounded-[8px] border border-slate-200 bg-white text-[13px] font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <span className="font-body text-[11.5px] text-slate-500">
                    Mendukung foto (maks. 10MB), video MP4/WebM/MOV (maks. 50MB), atau tautan
                    YouTube, Shorts, Vimeo, dan Google Drive.
                  </span>
                  {uploadError && (
                    <p className="font-body text-[12.5px] text-red-600">{uploadError}</p>
                  )}
                </div>

                <label className="sm:col-span-2 flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">Deskripsi</span>
                  <textarea
                    rows={2}
                    value={portForm.description}
                    onChange={(e) => setPortForm((p) => ({ ...p, description: e.target.value }))}
                    className="px-3 py-2 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <div className="sm:col-span-2 p-3.5 rounded-[10px] bg-slate-50 border border-slate-200/85 flex flex-col gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-body text-[13px] font-semibold text-slate-900">
                      Hasil &amp; Pencapaian Proyek (Opsional)
                    </span>
                    <p className="font-body text-[12px] text-slate-500 leading-relaxed">
                      Ditampilkan sebagai 2 kolom angka sorotan di bawah deskripsi pada kartu
                      halaman Portofolio. Kosongkan jika tidak diperlukan.
                    </p>
                  </div>

                  {/* Kolom Kiri — Dampak Utama */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-[8px] bg-white border border-slate-200/80">
                    <label className="flex flex-col gap-1">
                      <span className="font-body text-[12px] font-medium text-slate-700">
                        Angka Hasil Kiri (Sorotan Biru)
                      </span>
                      <input
                        type="text"
                        value={portForm.metric_1_value}
                        onChange={(e) =>
                          setPortForm((p) => ({ ...p, metric_1_value: e.target.value }))
                        }
                        placeholder="Contoh: +150%, 120K, 3.5x"
                        className="h-[36px] px-2.5 bg-white border border-slate-300/90 rounded-[7px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-slate-500">
                        Jumlah views, kenaikan penjualan, atau persentase.
                      </span>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-body text-[12px] font-medium text-slate-700">
                        Keterangan Hasil Kiri
                      </span>
                      <input
                        type="text"
                        value={portForm.metric_1_label}
                        onChange={(e) =>
                          setPortForm((p) => ({ ...p, metric_1_label: e.target.value }))
                        }
                        placeholder="Contoh: Jangkauan Konten"
                        className="h-[36px] px-2.5 bg-white border border-slate-300/90 rounded-[7px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-slate-500">
                        Penjelasan singkat di bawah angka kiri.
                      </span>
                    </label>
                  </div>

                  {/* Kolom Kanan — Spesifikasi / Output */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-[8px] bg-white border border-slate-200/80">
                    <label className="flex flex-col gap-1">
                      <span className="font-body text-[12px] font-medium text-slate-700">
                        Angka / Spesifikasi Kanan
                      </span>
                      <input
                        type="text"
                        value={portForm.metric_2_value}
                        onChange={(e) =>
                          setPortForm((p) => ({ ...p, metric_2_value: e.target.value }))
                        }
                        placeholder="Contoh: 4K 60fps, 12 Video"
                        className="h-[36px] px-2.5 bg-white border border-slate-300/90 rounded-[7px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-slate-500">
                        Kualitas render, jumlah konten, atau lama pengerjaan.
                      </span>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-body text-[12px] font-medium text-slate-700">
                        Keterangan Hasil Kanan
                      </span>
                      <input
                        type="text"
                        value={portForm.metric_2_label}
                        onChange={(e) =>
                          setPortForm((p) => ({ ...p, metric_2_label: e.target.value }))
                        }
                        placeholder="Contoh: Kualitas Render"
                        className="h-[36px] px-2.5 bg-white border border-slate-300/90 rounded-[7px] font-body text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-slate-500">
                        Penjelasan singkat di bawah angka kanan.
                      </span>
                    </label>
                  </div>

                  {/* Live 1:1 Card Preview */}
                  <div className="p-3 rounded-[8px] bg-white border border-dashed border-slate-300/80 flex flex-col gap-1.5">
                    <span className="font-body text-[11.5px] text-slate-500">
                      Pratinjau di bawah kartu Portofolio:
                    </span>
                    {portForm.metric_1_value.trim() || portForm.metric_2_value.trim() ? (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <span className="block font-display text-[17px] font-semibold text-primary tabular-nums">
                            {portForm.metric_1_value.trim() || '—'}
                          </span>
                          <span className="font-body text-[12px] text-slate-500">
                            {portForm.metric_1_label.trim() || 'Dampak Utama'}
                          </span>
                        </div>
                        <div>
                          <span className="block font-display text-[17px] font-semibold text-slate-900 tabular-nums">
                            {portForm.metric_2_value.trim() || '—'}
                          </span>
                          <span className="font-body text-[12px] text-slate-500">
                            {portForm.metric_2_label.trim() || 'Hasil Konten'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="font-body text-[12px] text-slate-500">
                        Bagian hasil pencapaian tidak akan ditampilkan di kartu.
                      </span>
                    )}
                  </div>
                </div>

                <label className="sm:col-span-2 flex items-center gap-2 pt-0.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={portForm.is_featured_home}
                    onChange={(e) =>
                      setPortForm((p) => ({ ...p, is_featured_home: e.target.checked }))
                    }
                    className="rounded text-primary border-slate-300"
                  />
                  <span className="font-body text-[13px] text-slate-700">
                    Tampilkan juga di bagian &ldquo;Karya &amp; Proyek Terbaru&rdquo; Beranda
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3.5 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setShowPortModal(false)}
                  className="h-[40px] px-4 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 text-slate-700 font-body text-[13.5px] font-medium transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImg}
                  className="h-[40px] bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13.5px] font-medium px-5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Portofolio'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Add / Edit Testimonial Modal */}
      {showTestiModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowTestiModal(false);
            }}
            className="modal-backdrop-enter fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleSaveTestimonial}
              className="modal-card-enter bg-white border border-slate-200/95 rounded-[14px] max-w-md w-full p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto shadow-[0_24px_60px_-16px_rgba(15,23,42,0.24)]"
            >
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3.5">
                <h3 className="font-headline text-[18px] font-semibold text-slate-900">
                  {editingTesti ? 'Edit Testimoni Klien' : 'Tambah Testimoni Klien'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTestiModal(false)}
                  aria-label="Tutup modal testimoni"
                  className="w-8 h-8 rounded-[8px] text-slate-400 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-3.5">
                {/* Foto Profil Klien Upload Block */}
                <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200/85 flex flex-col gap-3">
                  <span className="font-body text-[12.5px] font-medium text-slate-700">
                    Foto Profil Klien
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <SafeImage
                      src={testiForm.avatar_url}
                      alt={testiForm.name || 'Foto Profil Klien'}
                      className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
                      fallbackIcon="person"
                      fallbackLabel=""
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="h-[34px] inline-flex items-center gap-1.5 px-3 rounded-[7px] border border-slate-200/95 bg-white hover:bg-slate-100/70 text-slate-700 font-body text-[12.5px] font-medium cursor-pointer transition-colors">
                          <span
                            className={`material-symbols-outlined text-[16px] ${uploadingImg ? 'animate-spin' : ''
                              }`}
                            aria-hidden="true"
                          >
                            {uploadingImg ? 'progress_activity' : 'photo_camera'}
                          </span>
                          <span>{uploadingImg ? 'Mengunggah...' : 'Unggah Foto'}</span>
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
                            className="h-[34px] px-3 rounded-[7px] border border-slate-200 bg-white text-[12.5px] font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={testiForm.avatar_url}
                        onChange={(e) => setTestiForm((p) => ({ ...p, avatar_url: e.target.value }))}
                        placeholder="Atau tempel URL foto profil (https://...)"
                        className="w-full min-w-0 h-[36px] px-3 bg-white border border-slate-300/90 rounded-[7px] font-body text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                  {uploadError && (
                    <p className="font-body text-[12.5px] text-red-600">{uploadError}</p>
                  )}
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Nama Klien
                  </span>
                  <input
                    type="text"
                    required
                    value={testiForm.name}
                    onChange={(e) => setTestiForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Jabatan &amp; Brand
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Founder, Kopi Senja"
                    value={testiForm.role}
                    onChange={(e) => setTestiForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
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
                    className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900"
                  />
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">Kutipan</span>
                  <textarea
                    rows={3}
                    required
                    value={testiForm.quote}
                    onChange={(e) => setTestiForm((p) => ({ ...p, quote: e.target.value }))}
                    className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3.5 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setShowTestiModal(false)}
                  className="h-[40px] px-4 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 text-slate-700 font-body text-[13.5px] font-medium transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImg}
                  className="h-[40px] bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13.5px] font-medium px-5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors disabled:opacity-60"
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
