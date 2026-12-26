'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { StudioSelect } from '@/components/StudioSelect';
import {
  EditorField,
  EditorImageField,
  EditorSectionCard,
} from '@/components/admin/EditorPrimitives';
import { focusErrorTarget } from '@/lib/form-focus';
import {
  buildThemeCssVars,
  computePortfolioMetrics,
  DEFAULT_SITE_SETTINGS,
  getCatalogGroup,
  type CatalogGroup,
  type FaqItem,
  type FontPair,
  type HomeSectionTextBlock,
  type OrderRecord,
  type PagesCopyConfig,
  type RadiusStyle,
  type ServiceItem,
  type SiteSettings,
  type TestimonialItem,
} from '@/types/studio';

interface AdminSiteEditorPanelProps {
  settings: SiteSettings;
  services: ServiceItem[];
  orders: OrderRecord[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  onFaqsChange: (next: FaqItem[]) => void;
  onUpdated: (next: SiteSettings) => void;
}

type EditorPageTab = 'home' | 'pricing' | 'portfolio' | 'checkout' | 'global' | 'theme';

const PAGE_TABS: {
  id: EditorPageTab;
  label: string;
  shortLabel: string;
  icon: string;
  routeHref?: string;
  routeLabel?: string;
  summary: string;
}[] = [
    {
      id: 'home',
      label: 'Beranda',
      shortLabel: 'Beranda',
      icon: 'home',
      routeHref: '/',
      routeLabel: '/',
      summary:
        'Tata letak kolom di bawah mengikuti posisi asli halaman Beranda dari atas ke bawah (kiri/kanan foto dan teks persis seperti website utama).',
    },
    {
      id: 'pricing',
      label: 'Paket & Harga',
      shortLabel: 'Paket',
      icon: 'sell',
      routeHref: '/paket-harga',
      routeLabel: '/paket-harga',
      summary:
        'Tata letak mengikuti halaman Paket & Harga: Hero + Switcher 3 Tab di atas, lalu masing-masing tab (Jasa, Bundling, Sewa Alat), FAQ, & Footer.',
    },
    {
      id: 'portfolio',
      label: 'Portofolio',
      shortLabel: 'Porto',
      icon: 'photo_library',
      routeHref: '/portofolio',
      routeLabel: '/portofolio',
      summary:
        'Tata letak mengikuti halaman Portofolio: Hero + 3 Kartu Statistik Realtime, Header Studi Kasus + 4 Pil Filter, Testimoni, & Footer.',
    },
    {
      id: 'checkout',
      label: 'Checkout',
      shortLabel: 'Checkout',
      icon: 'shopping_bag',
      routeHref: '/checkout',
      routeLabel: '/checkout',
      summary:
        'Tata letak 2 kolom persis seperti halaman Checkout: Kiri (Katalog, Keranjang, Form Brief) dan Kanan (Ringkasan Pesanan, DP & Tombol WA).',
    },
    {
      id: 'global',
      label: 'Header, Footer & Kontak',
      shortLabel: 'Global',
      icon: 'tune',
      summary:
        'Tata letak persis seperti Bar Header atas (Logo kiri · 4 Menu tengah · Tombol kanan) dan Footer 2 kolom di bagian bawah semua halaman.',
    },
    {
      id: 'theme',
      label: 'Tema & Visibilitas',
      shortLabel: 'Tema',
      icon: 'palette',
      summary:
        'Atur pasangan font, bentuk sudut kartu/tombol, serta saklar tampil/sembunyikan seksi dan menu halaman.',
    },
  ];

const QUICK_NAV_SLOTS = [
  'Pill 1',
  'Pill 2',
  'Pill 3',
  'Pill 4',
  'Pill 5',
  'Pill 6',
  'Pill 7',
];

const DEFAULT_OPEN_SECTIONS: Record<string, boolean> = {
  'home-hero': true,
  'home-edit-video': true,
  'pricing-hero': true,
  'pricing-jasa': true,
  'portfolio-hero': true,
  'portfolio-cases': true,
  'checkout-hero': true,
  'checkout-workspace': true,
  'global-header': true,
  'global-footer': true,
  'theme-style': true,
  'theme-visibility': true,
};

export function AdminSiteEditorPanel({
  settings,
  services,
  orders,
  testimonials,
  faqs,
  onFaqsChange,
  onUpdated,
}: AdminSiteEditorPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditorPageTab>('home');
  const [checkoutCatalogPreviewTab, setCheckoutCatalogPreviewTab] = useState<CatalogGroup>('jasa');
  const [sectionSearch, setSectionSearch] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(DEFAULT_OPEN_SECTIONS);

  const [form, setForm] = useState<SiteSettings>(() => ({
    ...settings,
    pages_copy: {
      ...settings.pages_copy,
      checkout_footer_subtitle:
        settings.pages_copy.checkout_footer_subtitle?.trim() ||
        settings.home_sections.footer.subtitle,
    },
  }));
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

  // Live-preview selected color theme, font pair & corner radius directly on <html>
  const savedSettingsRef = useRef(settings);
  savedSettingsRef.current = settings;

  useEffect(() => {
    const vars = buildThemeCssVars(form);
    const root = document.documentElement;
    for (const [k, v] of Object.entries(vars)) {
      root.style.setProperty(k, v);
    }
  }, [form.theme_preset, form.font_pair, form.radius_style]);

  useEffect(() => {
    return () => {
      const vars = buildThemeCssVars(savedSettingsRef.current);
      const root = document.documentElement;
      for (const [k, v] of Object.entries(vars)) {
        root.style.setProperty(k, v);
      }
    };
  }, []);

  const hasJasaDiscount = services.some(
    (s) => s.is_active && s.is_discount_highlight && getCatalogGroup(s) === 'jasa'
  );
  const hasBundlingDiscount = services.some(
    (s) => s.is_active && s.is_discount_highlight && getCatalogGroup(s) === 'bundling'
  );
  const hasRentalDiscount = services.some(
    (s) => s.is_active && s.is_discount_highlight && getCatalogGroup(s) === 'sewa-alat'
  );

  const hasUnsavedChanges = useMemo(() => {
    const draftMarquee = marqueeText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const draftDeadlines = deadlineOptionsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const baseline: SiteSettings = {
      ...settings,
      pages_copy: {
        ...settings.pages_copy,
        checkout_footer_subtitle:
          settings.pages_copy.checkout_footer_subtitle?.trim() ||
          settings.home_sections.footer.subtitle,
      },
    };
    const normalizedDraft: SiteSettings = {
      ...form,
      marquee_tools: draftMarquee.length > 0 ? draftMarquee : settings.marquee_tools,
      pages_copy: {
        ...form.pages_copy,
        checkout_deadline_options:
          draftDeadlines.length > 0
            ? draftDeadlines
            : settings.pages_copy.checkout_deadline_options,
      },
    };
    return JSON.stringify(normalizedDraft) !== JSON.stringify(baseline);
  }, [form, marqueeText, deadlineOptionsText, settings]);

  const currentTabMeta = PAGE_TABS.find((t) => t.id === activeTab) ?? PAGE_TABS[0];

  function toggleCard(id: string) {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function setAllCardsInTab(ids: string[], nextOpen: boolean) {
    setOpenSections((prev) => {
      const updated = { ...prev };
      for (const id of ids) updated[id] = nextOpen;
      return updated;
    });
  }

  function matchesSearch(keywords: string): boolean {
    const q = sectionSearch.trim().toLowerCase();
    if (!q) return true;
    return keywords.toLowerCase().includes(q);
  }

  function isSectionOpen(id: string): boolean {
    if (sectionSearch.trim().length > 0) return true;
    return Boolean(openSections[id]);
  }

  function updatePageCopy<K extends keyof PagesCopyConfig>(key: K, value: PagesCopyConfig[K]) {
    setForm((p) => ({
      ...p,
      pages_copy: {
        ...p.pages_copy,
        [key]: value,
      },
    }));
  }

  function updateHomeField<K extends keyof SiteSettings['home_sections']>(
    key: K,
    value: SiteSettings['home_sections'][K]
  ) {
    setForm((p) => ({
      ...p,
      home_sections: {
        ...p.home_sections,
        [key]: value,
      },
    }));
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

  function updateMedia(key: keyof SiteSettings['media'], value: string) {
    setForm((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        [key]: value,
      },
    }));
  }

  function updateQuickNavLabel(index: number, value: string) {
    setForm((prev) => {
      const next = [
        ...(prev.home_sections.quick_nav_labels ??
          DEFAULT_SITE_SETTINGS.home_sections.quick_nav_labels),
      ];
      while (next.length < 7) {
        next.push(DEFAULT_SITE_SETTINGS.home_sections.quick_nav_labels[next.length] ?? 'Layanan');
      }
      next[index] = value;
      return {
        ...prev,
        home_sections: {
          ...prev.home_sections,
          quick_nav_labels: next,
        },
      };
    });
  }

  const toggleSectionVisibility = (key: keyof SiteSettings['sections']) => {
    setForm((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [key]: !prev.sections[key],
      },
    }));
  };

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
      setFeedback({ type: 'error', text: 'Pertanyaan FAQ minimal 5 karakter.' });
      requestAnimationFrame(() => focusErrorTarget(faqQuestionRef.current));
      return;
    }
    if (faqAnswer.trim().length < 5) {
      setFaqErrorField('answer');
      setFeedback({ type: 'error', text: 'Jawaban FAQ minimal 5 karakter.' });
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
        text: 'Foto berhasil diunggah ke Supabase Storage. Klik "Simpan Perubahan" di bawah agar aktif di website.',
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
      home_sections: {
        ...form.home_sections,
        quick_nav_labels:
          form.home_sections.quick_nav_labels.map((s) => s.trim()).filter(Boolean).length > 0
            ? form.home_sections.quick_nav_labels.map((s) => s.trim()).filter(Boolean)
            : DEFAULT_SITE_SETTINGS.home_sections.quick_nav_labels,
      },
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
        text: 'Seluruh perubahan teks, foto, tombol, dan pengaturan website berhasil disimpan & langsung aktif.',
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

  const TAB_CARD_IDS: Record<EditorPageTab, string[]> = {
    home: [
      'home-hero',
      'home-edit-video',
      'home-services',
      'home-3d',
      'home-produksi',
      'home-banner',
      'home-tentang',
      'home-portfolio',
    ],
    pricing: [
      'pricing-hero',
      'pricing-jasa',
      'pricing-bundling',
      'pricing-rental',
      'pricing-faq',
      'pricing-footer',
    ],
    portfolio: ['portfolio-hero', 'portfolio-cases', 'portfolio-testimonials', 'portfolio-footer'],
    checkout: ['checkout-hero', 'checkout-workspace', 'checkout-footer'],
    global: ['global-header', 'global-footer', 'global-capacity'],
    theme: ['theme-style', 'theme-visibility'],
  };

  const tabCardIds = TAB_CARD_IDS[activeTab];
  const allOpenInCurrentTab = tabCardIds.every((id) => Boolean(openSections[id]));

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-4 sm:gap-5 min-w-0">
      {/* Sticky Page-Mirrored Navigation Bar */}
      <div className="sticky top-[62px] sm:top-[84px] z-20 bg-surface/95 backdrop-blur-md border border-outline-variant rounded-md p-1.5 sm:p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-[0_10px_24px_-18px_rgba(0,83,219,0.22)]">
        {PAGE_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setSectionSearch('');
              }}
              className={`group shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded font-body text-xs sm:text-label-lg transition-all duration-200 active:scale-95 ${active
                ? 'bg-primary text-on-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.55)]'
                : 'bg-surface text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
            >
              <span
                className="material-symbols-outlined text-[18px] sm:text-title-md transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              >
                {t.icon}
              </span>
              <span className="sm:hidden whitespace-nowrap">{t.shortLabel}</span>
              <span className="hidden sm:inline whitespace-nowrap">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Page Overview Banner + Search + Expand/Collapse All */}
      <div className="bg-surface border border-outline-variant rounded-md p-4 sm:p-5 flex flex-col gap-3.5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="shrink-0 w-10 h-10 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shadow-[0_6px_14px_-6px_rgba(0,83,219,0.5)]">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {currentTabMeta.icon}
              </span>
            </span>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h2 className="font-headline text-title-lg text-on-surface">
                Editor {currentTabMeta.label}
              </h2>
              <p className="font-body text-xs sm:text-body-sm text-on-surface-variant leading-relaxed">
                {currentTabMeta.summary}
              </p>
            </div>
          </div>

          {currentTabMeta.routeHref && (
            <a
              href={currentTabMeta.routeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded border border-primary/40 bg-surface-container-low text-primary font-body text-xs sm:text-label-lg hover:bg-primary hover:text-on-primary transition-colors"
            >
              <span>Buka Halaman</span>
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                open_in_new
              </span>
            </a>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-outline-variant/70">
          <div className="relative flex-1 max-w-md">
            <span
              className="material-symbols-outlined text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={sectionSearch}
              onChange={(e) => setSectionSearch(e.target.value)}
              placeholder={`Cari bagian di ${currentTabMeta.label} (misal: hero, tombol, filter, foto)...`}
              className="w-full min-h-[38px] pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded font-body text-xs sm:text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setAllCardsInTab(tabCardIds, !allOpenInCurrentTab)}
            className="shrink-0 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant hover:border-primary hover:text-primary font-body text-xs sm:text-body-sm transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {allOpenInCurrentTab ? 'unfold_less' : 'unfold_more'}
            </span>
            <span>{allOpenInCurrentTab ? 'Ringkas Semua Seksi' : 'Buka Semua Seksi'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`animate-hero-down p-3.5 sm:p-4 rounded-md border flex items-center justify-between gap-3 ${feedback.type === 'success'
            ? 'bg-primary-container border-primary text-on-primary-container'
            : 'bg-error/10 border-error text-error'
            }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
              {feedback.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span className="font-body text-body-sm sm:text-body-md">{feedback.text}</span>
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
      {/* TAB 1: BERANDA (/) — TATA LETAK 1:1 PERSIS WEBSITE UTAMA          */}
      {/* ================================================================= */}
      {activeTab === 'home' && (
        <div key="home" className="tab-panel-enter flex flex-col gap-3.5">
          {/* 01: Hero — Background -> 7 Pills -> Centered Title -> Subtitle -> [CTA1 | CTA2] -> Gulir -> Tools Strip */}
          {matchesSearch(
            'hero utama latar belakang foto judul subjudul tombol mulai proyek portofolio gulir pill navigasi cepat running text software tools'
          ) && (
              <EditorSectionCard
                step="01"
                title="Hero Utama, Pill Navigasi Cepat & Running Text Tools"
                location="Beranda · Bagian Paling Atas (#beranda)"
                icon="wallpaper"
                previewText={form.hero_title}
                previewImage={form.media.hero_bg}
                open={isSectionOpen('home-hero')}
                onToggle={() => toggleCard('home-hero')}
              >
                {/* Background photo */}
                <EditorImageField
                  label="Foto Latar Belakang Hero Utama"
                  hint="Tampil di belakang seluruh teks Hero di bagian paling atas Beranda."
                  src={form.media.hero_bg}
                  onUrlChange={(url) => updateMedia('hero_bg', url)}
                  onUploadFile={(e) =>
                    uploadAsset(e, 'website', 'hero_bg', (url) => updateMedia('hero_bg', url))
                  }
                  uploading={uploadingKey === 'hero_bg'}
                  fallbackIcon="wallpaper"
                />

                {/* Visual Mirror of Hero Canvas (exact top-to-bottom centered order!) */}
                <div className="p-4 sm:p-5 rounded-md bg-gradient-to-b from-surface-container-high/45 via-surface to-surface border border-primary/20 flex flex-col items-center gap-4">
                  {/* 1. Top Pill Bar */}
                  <div className="w-full p-3 rounded-xl bg-surface/95 border border-outline-variant flex flex-col gap-2">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Baris Atas Hero · 7 Pill Navigasi Cepat (Running Text di Mobile)
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {QUICK_NAV_SLOTS.map((slotLabel, idx) => (
                        <input
                          key={slotLabel}
                          type="text"
                          aria-label={slotLabel}
                          value={
                            form.home_sections.quick_nav_labels?.[idx] ??
                            DEFAULT_SITE_SETTINGS.home_sections.quick_nav_labels[idx] ??
                            ''
                          }
                          onChange={(e) => updateQuickNavLabel(idx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-body text-xs text-center text-on-surface focus:border-primary focus:outline-none"
                        />
                      ))}
                    </div>
                  </div>

                  {/* 2. Centered Big Headline + Subtitle */}
                  <div className="w-full max-w-2xl flex flex-col gap-3">
                    <EditorField
                      label="Judul Utama Hero (Tengah Besar)"
                      kind="judul"
                      hint="Tekan Enter untuk memisah menjadi 2 baris seperti di website."
                      multiline
                      rows={2}
                      required
                      value={form.hero_title}
                      onChange={(v) => setForm((p) => ({ ...p, hero_title: v }))}
                    />
                    <EditorField
                      label="Penjelasan / Subjudul Hero (Tepat di Bawah Judul)"
                      kind="penjelasan"
                      multiline
                      rows={3}
                      required
                      value={form.hero_subtitle}
                      onChange={(v) => setForm((p) => ({ ...p, hero_subtitle: v }))}
                    />

                    {/* 3. Side-by-side CTA buttons (exact left blue | right white placement) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="p-2.5 rounded bg-primary/5 border border-primary/30">
                        <EditorField
                          label="Tombol Kiri (Biru Utama)"
                          kind="tombol"
                          required
                          value={form.hero_cta}
                          onChange={(v) => setForm((p) => ({ ...p, hero_cta: v }))}
                        />
                      </div>
                      <div className="p-2.5 rounded bg-surface border border-outline-variant">
                        <EditorField
                          label="Tombol Kanan (Putih Sekunder)"
                          kind="tombol"
                          value={form.hero_secondary_cta}
                          onChange={(v) => setForm((p) => ({ ...p, hero_secondary_cta: v }))}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 4. Scroll Cue at bottom center of Hero */}
                  <div className="w-full max-w-xs pt-1 flex flex-col items-center gap-1">
                    <EditorField
                      label="Teks Panah Gulir Bawah"
                      value={form.home_sections.hero_scroll_label}
                      onChange={(v) => updateHomeField('hero_scroll_label', v)}
                    />
                    <span
                      className="material-symbols-outlined text-title-md text-outline"
                      aria-hidden="true"
                    >
                      keyboard_arrow_down
                    </span>
                  </div>
                </div>

                {/* 5. Tools Marquee Strip directly below Hero */}
                <div className="p-3.5 rounded bg-surface border border-outline-variant">
                  <EditorField
                    label="Strip Running Text Software / Tools (Tepat di Bawah Hero)"
                    kind="data"
                    hint="Pisahkan dengan koma — berjalan otomatis dari kanan ke kiri."
                    value={marqueeText}
                    onChange={setMarqueeText}
                  />
                </div>
              </EditorSectionCard>
            )}

          {/* 02: Edit Video & Feed — EXACT 2-COLUMN MIRROR: Text Left (5) | Photo Right (7) */}
          {matchesSearch('edit video feed seksi 1 foto judul penjelasan tombol eksplorasi') && (
            <EditorSectionCard
              step="02"
              title="Seksi Edit Video & Edit Feed (Teks Kiri · Foto Kanan)"
              location="Beranda · Seksi 01 (#edit-video)"
              icon="movie_edit"
              previewText={form.home_sections.edit_video.title}
              previewImage={form.media.edit_video_img}
              open={isSectionOpen('home-edit-video')}
              onToggle={() => toggleCard('home-edit-video')}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-6 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3.5">
                  <EditorField
                    label="Judul Seksi"
                    kind="judul"
                    multiline
                    rows={2}
                    required
                    value={form.home_sections.edit_video.title}
                    onChange={(v) => updateSectionBlock('edit_video', 'title', v)}
                  />
                  <EditorField
                    label="Penjelasan Seksi"
                    kind="penjelasan"
                    multiline
                    rows={4}
                    value={form.home_sections.edit_video.description}
                    onChange={(v) => updateSectionBlock('edit_video', 'description', v)}
                  />
                  <EditorField
                    label="Tombol Aksi (CTA)"
                    kind="tombol"
                    value={form.home_sections.edit_video.cta_label}
                    onChange={(v) => updateSectionBlock('edit_video', 'cta_label', v)}
                  />
                </div>

                <div className="lg:col-span-6">
                  <EditorImageField
                    label="Foto Kanan — Edit Video & Edit Feed"
                    src={form.media.edit_video_img}
                    onUrlChange={(url) => updateMedia('edit_video_img', url)}
                    onUploadFile={(e) =>
                      uploadAsset(e, 'website', 'edit_video_img', (url) =>
                        updateMedia('edit_video_img', url)
                      )
                    }
                    uploading={uploadingKey === 'edit_video_img'}
                    fallbackIcon="movie_edit"
                    aspectClass="aspect-[4/3]"
                    stacked
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 03: Grid Layanan Kreatif — Centered Title/Desc Only (No section button on live website) */}
          {matchesSearch('layanan kreatif lengkap grid kartu judul penjelasan') && (
            <EditorSectionCard
              step="03"
              title="Seksi Grid Layanan Kreatif"
              location="Beranda · Seksi 02 (#layanan)"
              icon="grid_view"
              previewText={form.home_sections.services_intro.title}
              open={isSectionOpen('home-services')}
              onToggle={() => toggleCard('home-services')}
            >
              <div className="max-w-2xl mx-auto w-full flex flex-col gap-3.5">
                <EditorField
                  label="Judul Seksi (Tengah)"
                  kind="judul"
                  required
                  value={form.home_sections.services_intro.title}
                  onChange={(v) =>
                    updateHomeField('services_intro', {
                      ...form.home_sections.services_intro,
                      title: v,
                    })
                  }
                />
                <EditorField
                  label="Penjelasan Singkat (Tepat di Bawah Judul)"
                  kind="penjelasan"
                  multiline
                  rows={2}
                  value={form.home_sections.services_intro.description}
                  onChange={(v) =>
                    updateHomeField('services_intro', {
                      ...form.home_sections.services_intro,
                      description: v,
                    })
                  }
                />
              </div>
            </EditorSectionCard>
          )}

          {/* 04: 3D Animasi — EXACT 2-COLUMN MIRROR: Photo Left (7) | Text Right (5) */}
          {matchesSearch('3d animasi logo teks motion foto badge judul penjelasan tombol') && (
            <EditorSectionCard
              step="04"
              title="Seksi 3D Animasi Logo & Teks (Foto Kiri · Teks Kanan)"
              location="Beranda · Seksi 03 (#animasi-3d)"
              icon="view_in_ar"
              previewText={form.home_sections.animasi_3d.title}
              previewImage={form.media.animasi_3d_img}
              open={isSectionOpen('home-3d')}
              onToggle={() => toggleCard('home-3d')}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-6">
                  <EditorImageField
                    label="Foto Kiri — 3D Animasi Logo & Teks"
                    src={form.media.animasi_3d_img}
                    onUrlChange={(url) => updateMedia('animasi_3d_img', url)}
                    onUploadFile={(e) =>
                      uploadAsset(e, 'website', 'animasi_3d_img', (url) =>
                        updateMedia('animasi_3d_img', url)
                      )
                    }
                    uploading={uploadingKey === 'animasi_3d_img'}
                    fallbackIcon="view_in_ar"
                    aspectClass="aspect-[4/3]"
                    stacked
                  />
                </div>

                <div className="lg:col-span-6 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3.5">
                  <EditorField
                    label="Judul Seksi"
                    kind="judul"
                    multiline
                    rows={2}
                    required
                    value={form.home_sections.animasi_3d.title}
                    onChange={(v) => updateSectionBlock('animasi_3d', 'title', v)}
                  />
                  <EditorField
                    label="Penjelasan Seksi"
                    kind="penjelasan"
                    multiline
                    rows={4}
                    value={form.home_sections.animasi_3d.description}
                    onChange={(v) => updateSectionBlock('animasi_3d', 'description', v)}
                  />
                  <EditorField
                    label="Tombol Aksi (CTA)"
                    kind="tombol"
                    value={form.home_sections.animasi_3d.cta_label}
                    onChange={(v) => updateSectionBlock('animasi_3d', 'cta_label', v)}
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 05: Videographer & Photographer — EXACT 2-COLUMN MIRROR: Text Left | Photo Right */}
          {matchesSearch('videographer photographer produksi visual foto badge judul penjelasan tombol') && (
            <EditorSectionCard
              step="05"
              title="Seksi Videographer & Photographer (Teks Kiri · Foto Kanan)"
              location="Beranda · Seksi 04 (#produksi)"
              icon="videocam"
              previewText={form.home_sections.produksi.title}
              previewImage={form.media.produksi_img}
              open={isSectionOpen('home-produksi')}
              onToggle={() => toggleCard('home-produksi')}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-6 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3.5">
                  <EditorField
                    label="Judul Seksi"
                    kind="judul"
                    multiline
                    rows={2}
                    required
                    value={form.home_sections.produksi.title}
                    onChange={(v) => updateSectionBlock('produksi', 'title', v)}
                  />
                  <EditorField
                    label="Penjelasan Seksi"
                    kind="penjelasan"
                    multiline
                    rows={4}
                    value={form.home_sections.produksi.description}
                    onChange={(v) => updateSectionBlock('produksi', 'description', v)}
                  />
                  <EditorField
                    label="Tombol Aksi (CTA)"
                    kind="tombol"
                    value={form.home_sections.produksi.cta_label}
                    onChange={(v) => updateSectionBlock('produksi', 'cta_label', v)}
                  />
                </div>

                <div className="lg:col-span-6">
                  <EditorImageField
                    label="Foto Kanan — Videographer & Photographer"
                    src={form.media.produksi_img}
                    onUrlChange={(url) => updateMedia('produksi_img', url)}
                    onUploadFile={(e) =>
                      uploadAsset(e, 'website', 'produksi_img', (url) =>
                        updateMedia('produksi_img', url)
                      )
                    }
                    uploading={uploadingKey === 'produksi_img'}
                    fallbackIcon="videocam"
                    aspectClass="aspect-[4/3]"
                    stacked
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 06: Banner Lebar — Background Photo + Left-Aligned Text Stack */}
          {matchesSearch('banner pendekatan kreatif parallax latar foto badge judul penjelasan tombol diskusikan') && (
            <EditorSectionCard
              step="06"
              title="Banner Lebar Pendekatan Kreatif"
              location="Beranda · Seksi 05 (Banner Penuh)"
              icon="panorama"
              previewText={form.home_sections.banner.title}
              previewImage={form.media.banner_img}
              open={isSectionOpen('home-banner')}
              onToggle={() => toggleCard('home-banner')}
            >
              <EditorImageField
                label="Foto Latar Belakang Banner Penuh"
                src={form.media.banner_img}
                onUrlChange={(url) => updateMedia('banner_img', url)}
                onUploadFile={(e) =>
                  uploadAsset(e, 'website', 'banner_img', (url) => updateMedia('banner_img', url))
                }
                uploading={uploadingKey === 'banner_img'}
                fallbackIcon="panorama"
              />
              <div className="p-4 rounded-md bg-surface border border-outline-variant max-w-2xl flex flex-col gap-3.5">
                <EditorField
                  label="Judul Utama Banner"
                  kind="judul"
                  multiline
                  rows={2}
                  required
                  value={form.home_sections.banner.title}
                  onChange={(v) => updateSectionBlock('banner', 'title', v)}
                />
                <EditorField
                  label="Penjelasan Banner"
                  kind="penjelasan"
                  multiline
                  rows={3}
                  value={form.home_sections.banner.description}
                  onChange={(v) => updateSectionBlock('banner', 'description', v)}
                />
                <div className="max-w-xs">
                  <EditorField
                    label="Tombol Aksi Banner"
                    kind="tombol"
                    value={form.home_sections.banner.cta_label}
                    onChange={(v) => updateSectionBlock('banner', 'cta_label', v)}
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 07: Tentang ANINDITA — EXACT 2-COLUMN MIRROR: Photo Left | Text + 2 Buttons Right */}
          {matchesSearch('tentang anindita tim studio profil foto badge judul penjelasan tombol paket karya') && (
            <EditorSectionCard
              step="07"
              title="Seksi Tentang ANINDITA (Foto Kiri · Teks Kanan)"
              location="Beranda · Seksi 06 (#tentang)"
              icon="groups"
              previewText={form.home_sections.tentang.title}
              previewImage={form.media.tentang_img}
              open={isSectionOpen('home-tentang')}
              onToggle={() => toggleCard('home-tentang')}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-6">
                  <EditorImageField
                    label="Foto Kiri — Tim / Tentang ANINDITA"
                    src={form.media.tentang_img}
                    onUrlChange={(url) => updateMedia('tentang_img', url)}
                    onUploadFile={(e) =>
                      uploadAsset(e, 'website', 'tentang_img', (url) =>
                        updateMedia('tentang_img', url)
                      )
                    }
                    uploading={uploadingKey === 'tentang_img'}
                    fallbackIcon="groups"
                    aspectClass="aspect-[4/3]"
                    stacked
                  />
                </div>

                <div className="lg:col-span-6 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3.5">
                  <EditorField
                    label="Judul Seksi"
                    kind="judul"
                    required
                    value={form.home_sections.tentang.title}
                    onChange={(v) =>
                      updateHomeField('tentang', { ...form.home_sections.tentang, title: v })
                    }
                  />
                  <EditorField
                    label="Penjelasan Tentang Studio"
                    kind="penjelasan"
                    multiline
                    rows={4}
                    value={form.home_sections.tentang.description}
                    onChange={(v) =>
                      updateHomeField('tentang', { ...form.home_sections.tentang, description: v })
                    }
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <EditorField
                      label="Tombol Kiri (Biru)"
                      kind="tombol"
                      value={form.home_sections.tentang.cta_primary}
                      onChange={(v) =>
                        updateHomeField('tentang', {
                          ...form.home_sections.tentang,
                          cta_primary: v,
                        })
                      }
                    />
                    <EditorField
                      label="Tombol Kanan (Putih)"
                      kind="tombol"
                      value={form.home_sections.tentang.cta_secondary}
                      onChange={(v) =>
                        updateHomeField('tentang', {
                          ...form.home_sections.tentang,
                          cta_secondary: v,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 08: Karya & Proyek Terbaru — Section Title Only (No buttons on live website) */}
          {matchesSearch('karya proyek terbaru portofolio beranda judul') && (
            <EditorSectionCard
              step="08"
              title="Seksi Karya & Proyek Terbaru"
              location="Beranda · Seksi 07 (#portofolio)"
              icon="perm_media"
              previewText={form.home_sections.portfolio_intro.title}
              open={isSectionOpen('home-portfolio')}
              onToggle={() => toggleCard('home-portfolio')}
            >
              <div className="p-4 rounded-md bg-surface border border-outline-variant max-w-2xl">
                <EditorField
                  label="Judul Seksi (Kiri Atas)"
                  kind="judul"
                  required
                  value={form.home_sections.portfolio_intro.title}
                  onChange={(v) =>
                    updateHomeField('portfolio_intro', {
                      ...form.home_sections.portfolio_intro,
                      title: v,
                    })
                  }
                />
              </div>
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PAKET & HARGA (/paket-harga) — TATA LETAK 1:1 PERSIS WEB   */}
      {/* ================================================================= */}
      {activeTab === 'pricing' && (
        <div key="pricing" className="tab-panel-enter flex flex-col gap-3.5">
          {/* 01: Hero + 3-Tab Switcher sitting RIGHT at bottom of Hero like live page */}
          {matchesSearch('hero latar foto judul subjudul tombol 3 kategori layanan jasa paket bundling sewa alat') && (
            <EditorSectionCard
              step="01"
              title="Hero Paket & Harga + Tombol 3 Kategori Utama"
              location="Paket & Harga · Bagian Atas (/paket-harga)"
              icon="wallpaper"
              previewText={form.pages_copy.pricing_title}
              previewImage={form.media.pricing_hero_bg}
              open={isSectionOpen('pricing-hero')}
              onToggle={() => toggleCard('pricing-hero')}
            >
              <EditorImageField
                label="Foto Latar Belakang Hero Paket & Harga"
                src={form.media.pricing_hero_bg}
                onUrlChange={(url) => updateMedia('pricing_hero_bg', url)}
                onUploadFile={(e) =>
                  uploadAsset(e, 'website', 'pricing_hero_bg', (url) =>
                    updateMedia('pricing_hero_bg', url)
                  )
                }
                uploading={uploadingKey === 'pricing_hero_bg'}
                fallbackIcon="sell"
              />

              <div className="p-4 sm:p-5 rounded-md bg-gradient-to-b from-surface-container-high/40 via-surface to-surface border border-primary/20 flex flex-col items-center gap-4">
                <div className="w-full max-w-2xl flex flex-col gap-3">
                  <EditorField
                    label="Judul Utama Hero (Tengah)"
                    kind="judul"
                    required
                    value={form.pages_copy.pricing_title}
                    onChange={(v) => updatePageCopy('pricing_title', v)}
                  />
                  <EditorField
                    label="Penjelasan / Subjudul Hero (Tepat di Bawah Judul)"
                    kind="penjelasan"
                    multiline
                    rows={2}
                    value={form.pages_copy.pricing_subtitle}
                    onChange={(v) => updatePageCopy('pricing_subtitle', v)}
                  />
                </div>

                {/* Exact 3-segment switcher mirror right inside Hero */}
                <div className="w-full max-w-2xl p-3 rounded-2xl bg-surface border border-primary/30 shadow-sm flex flex-col gap-2">
                  <span className="font-body text-xs font-semibold text-on-surface text-center">
                    Tombol Switcher 3 Kategori (Tampil di Paket &amp; Harga serta Checkout)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <EditorField
                      label="Tab Kiri"
                      kind="filter"
                      required
                      value={form.pages_copy.catalog_tab_jasa}
                      onChange={(v) => updatePageCopy('catalog_tab_jasa', v)}
                    />
                    <EditorField
                      label="Tab Tengah"
                      kind="filter"
                      required
                      value={form.pages_copy.catalog_tab_bundling}
                      onChange={(v) => updatePageCopy('catalog_tab_bundling', v)}
                    />
                    <EditorField
                      label="Tab Kanan"
                      kind="filter"
                      required
                      value={form.pages_copy.catalog_tab_rental}
                      onChange={(v) => updatePageCopy('catalog_tab_rental', v)}
                    />
                  </div>
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 02: Tab Layanan Jasa — Promo (only if active discounts exist) -> Satuan Header (Left Text | Right 4 Pills) -> Card CTA */}
          {matchesSearch('layanan jasa promo diskon satuan tombol pesan filter semua edit video foto 3d') && (
            <EditorSectionCard
              step="02"
              title={
                hasJasaDiscount
                  ? 'Isi Tab 1: Layanan Jasa (Promo · Header + 4 Filter · Tombol)'
                  : 'Isi Tab 1: Layanan Jasa (Header + 4 Filter · Tombol)'
              }
              location="Paket & Harga · Saat Tab Layanan Jasa Aktif"
              icon="design_services"
              previewText={form.pages_copy.pricing_satuan_title}
              open={isSectionOpen('pricing-jasa')}
              onToggle={() => toggleCard('pricing-jasa')}
            >
              {/* Promo Block — only shown when live website renders Jasa discount carousel */}
              {hasJasaDiscount && (
                <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                  <span className="font-body text-xs font-semibold text-on-surface">
                    Bagian Atas · Carousel Highlight Harga Diskon Jasa
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <EditorField
                        label="Judul Highlight Diskon"
                        kind="judul"
                        value={form.pages_copy.pricing_discount_title}
                        onChange={(v) => updatePageCopy('pricing_discount_title', v)}
                      />
                      <EditorField
                        label="Penjelasan Highlight Diskon"
                        kind="penjelasan"
                        value={form.pages_copy.pricing_discount_subtitle}
                        onChange={(v) => updatePageCopy('pricing_discount_subtitle', v)}
                      />
                    </div>
                    <div className="md:col-span-4 flex flex-col justify-end">
                      <EditorField
                        label="Tombol Ambil Promo"
                        kind="tombol"
                        value={form.pages_copy.pricing_discount_cta}
                        onChange={(v) => updatePageCopy('pricing_discount_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Satuan Header Row Mirror: Left Info | Right 4 Filter Pills */}
              <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-4">
                <span className="font-body text-xs font-semibold text-on-surface">
                  Bagian Bawah · Header Layanan Satuan (Kiri Judul · Kanan 4 Pil Filter)
                </span>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <EditorField
                      label="Judul Seksi Layanan Satuan"
                      kind="judul"
                      value={form.pages_copy.pricing_satuan_title}
                      onChange={(v) => updatePageCopy('pricing_satuan_title', v)}
                    />
                    <EditorField
                      label="Penjelasan Layanan Satuan"
                      kind="penjelasan"
                      multiline
                      rows={2}
                      value={form.pages_copy.pricing_satuan_subtitle}
                      onChange={(v) => updatePageCopy('pricing_satuan_subtitle', v)}
                    />
                  </div>

                  <div className="lg:col-span-6 p-3.5 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      4 Pil Filter Jasa (Kanan Atas Daftar Kartu)
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <EditorField
                        label="Pil 1 (Semua)"
                        kind="filter"
                        value={form.pages_copy.pricing_jasa_filter_all}
                        onChange={(v) => updatePageCopy('pricing_jasa_filter_all', v)}
                      />
                      <EditorField
                        label="Pil 2 (Editing)"
                        kind="filter"
                        value={form.pages_copy.pricing_jasa_filter_editing}
                        onChange={(v) => updatePageCopy('pricing_jasa_filter_editing', v)}
                      />
                      <EditorField
                        label="Pil 3 (Produksi)"
                        kind="filter"
                        value={form.pages_copy.pricing_jasa_filter_produksi}
                        onChange={(v) => updatePageCopy('pricing_jasa_filter_produksi', v)}
                      />
                      <EditorField
                        label="Pil 4 (3D)"
                        kind="filter"
                        value={form.pages_copy.pricing_jasa_filter_3d}
                        onChange={(v) => updatePageCopy('pricing_jasa_filter_3d', v)}
                      />
                    </div>
                    <div className="pt-2 border-t border-outline-variant/60">
                      <EditorField
                        label="Tombol di Setiap Kartu Jasa (+ ...)"
                        kind="tombol"
                        value={form.pages_copy.pricing_satuan_cta}
                        onChange={(v) => updatePageCopy('pricing_satuan_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 03: Tab Paket Bundling — Promo (only if active bundling discounts exist) -> Centered Section Heading */}
          {matchesSearch('paket bundling hemat promo diskon judul penjelasan badge') && (
            <EditorSectionCard
              step="03"
              title="Isi Tab 2: Paket Bundling"
              location="Paket & Harga · Saat Tab Paket Bundling Aktif"
              icon="inventory_2"
              previewText={form.pages_copy.pricing_bundling_title}
              open={isSectionOpen('pricing-bundling')}
              onToggle={() => toggleCard('pricing-bundling')}
            >
              {hasBundlingDiscount && (
                <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                  <span className="font-body text-xs font-semibold text-on-surface">
                    Bagian Atas · Carousel Promo Diskon Bundling
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <EditorField
                        label="Judul Promo Diskon Bundling"
                        kind="judul"
                        value={form.pages_copy.pricing_bundling_discount_title}
                        onChange={(v) => updatePageCopy('pricing_bundling_discount_title', v)}
                      />
                      <EditorField
                        label="Penjelasan Promo Diskon Bundling"
                        kind="penjelasan"
                        value={form.pages_copy.pricing_bundling_discount_subtitle}
                        onChange={(v) => updatePageCopy('pricing_bundling_discount_subtitle', v)}
                      />
                    </div>
                    <div className="md:col-span-4 flex flex-col justify-end">
                      <EditorField
                        label="Tombol Promo Bundling"
                        kind="tombol"
                        value={form.pages_copy.pricing_bundling_discount_cta}
                        onChange={(v) => updatePageCopy('pricing_bundling_discount_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-md bg-surface border border-outline-variant max-w-2xl mx-auto w-full flex flex-col gap-3">
                <span className="font-body text-xs font-semibold text-on-surface text-center">
                  Bagian Utama · Header Kartu Paket Bundling (Tengah)
                </span>
                <EditorField
                  label="Judul Seksi Paket Bundling"
                  kind="judul"
                  value={form.pages_copy.pricing_bundling_title}
                  onChange={(v) => updatePageCopy('pricing_bundling_title', v)}
                />
                <EditorField
                  label="Penjelasan Seksi Paket Bundling"
                  kind="penjelasan"
                  multiline
                  rows={2}
                  value={form.pages_copy.pricing_bundling_subtitle}
                  onChange={(v) => updatePageCopy('pricing_bundling_subtitle', v)}
                />
              </div>
            </EditorSectionCard>
          )}

          {/* 04: Tab Sewa Alat — Promo (only if active rental discounts exist) -> Header (Left Text | Right 4 Filter Pills) -> Card CTA */}
          {matchesSearch('sewa alat kamera lensa gimbal aksesoris promo diskon filter tombol') && (
            <EditorSectionCard
              step="04"
              title={
                hasRentalDiscount
                  ? 'Isi Tab 3: Sewa Alat (Promo · Header + 4 Filter · Tombol)'
                  : 'Isi Tab 3: Sewa Alat (Header + 4 Filter · Tombol)'
              }
              location="Paket & Harga · Saat Tab Sewa Alat Aktif"
              icon="photo_camera"
              previewText={form.pages_copy.pricing_rental_title}
              open={isSectionOpen('pricing-rental')}
              onToggle={() => toggleCard('pricing-rental')}
            >
              {hasRentalDiscount && (
                <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                  <span className="font-body text-xs font-semibold text-on-surface">
                    Bagian Atas · Carousel Promo Diskon Sewa Alat
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <EditorField
                        label="Judul Promo Diskon Sewa Alat"
                        kind="judul"
                        value={form.pages_copy.pricing_rental_discount_title}
                        onChange={(v) => updatePageCopy('pricing_rental_discount_title', v)}
                      />
                      <EditorField
                        label="Penjelasan Promo Diskon Sewa Alat"
                        kind="penjelasan"
                        value={form.pages_copy.pricing_rental_discount_subtitle}
                        onChange={(v) => updatePageCopy('pricing_rental_discount_subtitle', v)}
                      />
                    </div>
                    <div className="md:col-span-4 flex flex-col justify-end">
                      <EditorField
                        label="Tombol Promo Sewa Alat"
                        kind="tombol"
                        value={form.pages_copy.pricing_rental_discount_cta}
                        onChange={(v) => updatePageCopy('pricing_rental_discount_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-4">
                <span className="font-body text-xs font-semibold text-on-surface">
                  Bagian Bawah · Header Daftar Peralatan (Kiri Judul · Kanan 4 Pil Filter)
                </span>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <EditorField
                      label="Judul Daftar Peralatan"
                      kind="judul"
                      value={form.pages_copy.pricing_rental_title}
                      onChange={(v) => updatePageCopy('pricing_rental_title', v)}
                    />
                    <EditorField
                      label="Penjelasan Daftar Peralatan"
                      kind="penjelasan"
                      multiline
                      rows={2}
                      value={form.pages_copy.pricing_rental_subtitle}
                      onChange={(v) => updatePageCopy('pricing_rental_subtitle', v)}
                    />
                  </div>

                  <div className="lg:col-span-6 p-3.5 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      4 Pil Filter Sewa Alat (Kanan Atas Daftar Alat)
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <EditorField
                        label="Pil 1 (Semua)"
                        kind="filter"
                        value={form.pages_copy.pricing_rental_filter_all}
                        onChange={(v) => updatePageCopy('pricing_rental_filter_all', v)}
                      />
                      <EditorField
                        label="Pil 2 (Kamera)"
                        kind="filter"
                        value={form.pages_copy.pricing_rental_filter_kamera}
                        onChange={(v) => updatePageCopy('pricing_rental_filter_kamera', v)}
                      />
                      <EditorField
                        label="Pil 3 (Lensa)"
                        kind="filter"
                        value={form.pages_copy.pricing_rental_filter_lensa}
                        onChange={(v) => updatePageCopy('pricing_rental_filter_lensa', v)}
                      />
                      <EditorField
                        label="Pil 4 (Gimbal & Aksesoris)"
                        kind="filter"
                        value={form.pages_copy.pricing_rental_filter_aksesoris}
                        onChange={(v) => updatePageCopy('pricing_rental_filter_aksesoris', v)}
                      />
                    </div>
                    <div className="pt-2 border-t border-outline-variant/60">
                      <EditorField
                        label="Tombol di Setiap Kartu Alat (+ ...)"
                        kind="tombol"
                        value={form.pages_copy.pricing_rental_cta}
                        onChange={(v) => updatePageCopy('pricing_rental_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 05: FAQ Harga */}
          {matchesSearch('faq pertanyaan sering diajukan jawaban tanya jawab') && (
            <EditorSectionCard
              step="05"
              title="Seksi FAQ Harga & Kelola Daftar Pertanyaan (Database)"
              location="Paket & Harga · Bagian Bawah (#faq-harga)"
              icon="quiz"
              previewText={`${form.pages_copy.pricing_faq_title} (${faqs.length} FAQ)`}
              open={isSectionOpen('pricing-faq')}
              onToggle={() => toggleCard('pricing-faq')}
            >
              <div className="max-w-2xl mx-auto w-full flex flex-col gap-3">
                <EditorField
                  label="Judul Seksi FAQ (Tengah)"
                  kind="judul"
                  value={form.pages_copy.pricing_faq_title}
                  onChange={(v) => updatePageCopy('pricing_faq_title', v)}
                />
                <EditorField
                  label="Subjudul Seksi FAQ"
                  kind="penjelasan"
                  value={form.pages_copy.pricing_faq_subtitle}
                  onChange={(v) => updatePageCopy('pricing_faq_subtitle', v)}
                />
              </div>

              <div className="p-3.5 sm:p-4 rounded bg-surface border border-outline-variant flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                    {editingFaqId ? 'Edit Pertanyaan FAQ' : 'Tambah Pertanyaan FAQ Baru'}
                  </span>
                  <span className="font-label text-[11px] text-primary tabular-nums">
                    {faqs.length} item di Supabase
                  </span>
                </div>

                <input
                  ref={faqQuestionRef}
                  type="text"
                  aria-invalid={faqErrorField === 'question'}
                  value={faqQuestion}
                  onChange={(e) => {
                    setFaqQuestion(e.target.value);
                    if (faqErrorField === 'question') setFaqErrorField(null);
                  }}
                  placeholder="Tulis pertanyaan FAQ..."
                  className={`px-3 py-2 bg-surface-container-low rounded font-body text-body-sm text-on-surface focus:outline-none ${faqErrorField === 'question'
                    ? 'border-2 border-error ring-4 ring-error/15'
                    : 'border border-outline-variant focus:border-primary'
                    }`}
                />
                <textarea
                  ref={faqAnswerRef}
                  rows={2}
                  aria-invalid={faqErrorField === 'answer'}
                  value={faqAnswer}
                  onChange={(e) => {
                    setFaqAnswer(e.target.value);
                    if (faqErrorField === 'answer') setFaqErrorField(null);
                  }}
                  placeholder="Tulis jawaban jelas & informatif..."
                  className={`px-3 py-2 bg-surface-container-low rounded font-body text-body-sm text-on-surface focus:outline-none ${faqErrorField === 'answer'
                    ? 'border-2 border-error ring-4 ring-error/15'
                    : 'border border-outline-variant focus:border-primary'
                    }`}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={faqBusy}
                    onClick={handleSaveFaq}
                    className="btn-motion min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-primary text-on-primary border border-primary font-body text-label-lg disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {editingFaqId ? 'save' : 'add'}
                    </span>
                    <span>
                      {faqBusy ? 'Menyimpan...' : editingFaqId ? 'Simpan FAQ' : 'Tambah FAQ'}
                    </span>
                  </button>
                  {editingFaqId && (
                    <button
                      type="button"
                      onClick={cancelEditFaq}
                      className="min-h-[38px] px-3.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant font-body text-body-sm hover:border-primary"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {faqs.length === 0 ? (
                  <p className="py-4 text-center font-body text-body-sm text-outline">
                    Belum ada FAQ tersimpan. Tambahkan lewat formulir di atas.
                  </p>
                ) : (
                  faqs.map((faq) => (
                    <div
                      key={faq.id}
                      className="p-3.5 rounded border border-outline-variant bg-surface flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <p className="font-title text-body-md font-semibold text-on-surface">
                          {faq.question}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {faq.answer}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => startEditFaq(faq)}
                          className="min-h-[34px] px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface-variant font-body text-xs hover:border-primary hover:text-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => handleToggleFaqPublish(faq)}
                          className="min-h-[34px] px-2.5 py-1 rounded border border-primary/50 bg-surface text-primary font-body text-xs hover:bg-surface-container-high"
                        >
                          {faq.is_published ? 'Sembunyikan' : 'Tayangkan'}
                        </button>
                        <button
                          type="button"
                          disabled={faqBusy}
                          onClick={() => handleDeleteFaq(faq.id)}
                          aria-label={`Hapus FAQ ${faq.question}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded border border-outline-variant text-outline hover:border-error hover:text-error"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </EditorSectionCard>
          )}

          {/* 06: Footer khusus Paket & Harga */}
          {matchesSearch('footer khusus paket harga subjudul kolaborasi') && (
            <EditorSectionCard
              step="06"
              title="Subjudul Footer Khusus Halaman Paket & Harga"
              location="Paket & Harga · Bagian Paling Bawah (#kontak)"
              icon="contact_mail"
              previewText={form.pages_copy.pricing_footer_subtitle}
              open={isSectionOpen('pricing-footer')}
              onToggle={() => toggleCard('pricing-footer')}
            >
              <EditorField
                label="Subjudul Footer Halaman Paket & Harga"
                kind="penjelasan"
                multiline
                rows={2}
                value={form.pages_copy.pricing_footer_subtitle}
                onChange={(v) => updatePageCopy('pricing_footer_subtitle', v)}
              />
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PORTOFOLIO (/portofolio) — TATA LETAK 1:1 PERSIS WEB       */}
      {/* ================================================================= */}
      {activeTab === 'portfolio' && (
        <div key="portfolio" className="tab-panel-enter flex flex-col gap-3.5">
          {/* 01: Hero + 3 Side-by-Side Live Metric Cards */}
          {matchesSearch('hero latar foto judul subjudul statistik metrik proyek selesai rating testimoni') && (
            <EditorSectionCard
              step="01"
              title="Hero Portofolio & 3 Kartu Statistik Realtime"
              location="Portofolio · Bagian Atas (/portofolio)"
              icon="analytics"
              previewText={form.pages_copy.portfolio_title}
              previewImage={form.media.portfolio_hero_bg}
              open={isSectionOpen('portfolio-hero')}
              onToggle={() => toggleCard('portfolio-hero')}
            >
              <EditorImageField
                label="Foto Latar Belakang Hero Portofolio"
                src={form.media.portfolio_hero_bg}
                onUrlChange={(url) => updateMedia('portfolio_hero_bg', url)}
                onUploadFile={(e) =>
                  uploadAsset(e, 'website', 'portfolio_hero_bg', (url) =>
                    updateMedia('portfolio_hero_bg', url)
                  )
                }
                uploading={uploadingKey === 'portfolio_hero_bg'}
                fallbackIcon="perm_media"
              />

              <div className="p-4 sm:p-5 rounded-md bg-gradient-to-b from-surface-container-high/40 via-surface to-surface border border-primary/20 flex flex-col items-center gap-4">
                <div className="w-full max-w-2xl flex flex-col gap-3">
                  <EditorField
                    label="Judul Hero Portofolio (Tengah)"
                    kind="judul"
                    required
                    value={form.pages_copy.portfolio_title}
                    onChange={(v) => updatePageCopy('portfolio_title', v)}
                  />
                  <EditorField
                    label="Penjelasan / Subjudul Hero"
                    kind="penjelasan"
                    multiline
                    rows={2}
                    value={form.pages_copy.portfolio_subtitle}
                    onChange={(v) => updatePageCopy('portfolio_subtitle', v)}
                  />
                </div>

                {/* Exact 3-card horizontal row mirror */}
                <div className="w-full max-w-4xl grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        key: 'portfolio_metric_1_label' as const,
                        preview: realPortfolioMetrics[0]?.value ?? '0',
                        hint: 'Otomatis dari pesanan "Selesai"',
                      },
                      {
                        key: 'portfolio_metric_2_label' as const,
                        preview: realPortfolioMetrics[1]?.value ?? '—',
                        hint: 'Otomatis dari rata-rata rating',
                      },
                      {
                        key: 'portfolio_metric_3_label' as const,
                        preview: realPortfolioMetrics[2]?.value ?? '0',
                        hint: 'Otomatis dari testimoni tayang',
                      },
                    ] as const
                  ).map((m, idx) => (
                    <div
                      key={m.key}
                      className="p-3.5 rounded-md bg-surface border border-outline-variant flex flex-col items-center text-center gap-2"
                    >
                      <span className="font-display text-headline-md text-primary tabular-nums">
                        {m.preview}
                      </span>
                      <input
                        type="text"
                        aria-label={`Label Statistik ${idx + 1}`}
                        value={form.pages_copy[m.key]}
                        onChange={(e) => updatePageCopy(m.key, e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded font-body text-xs sm:text-body-sm text-center text-on-surface focus:border-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-outline">{m.hint}</span>
                    </div>
                  ))}
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 02: Studi Kasus — Header Row (Left Title | Right 4 Pills) + Card Button */}
          {matchesSearch('studi kasus karya tombol buat proyek filter semua 3d foto video editing') && (
            <EditorSectionCard
              step="02"
              title="Seksi Studi Kasus (Kiri Judul · Kanan 4 Pil Filter)"
              location="Portofolio · Seksi Karya (#studi-kasus)"
              icon="work"
              previewText={form.pages_copy.portfolio_cases_title}
              open={isSectionOpen('portfolio-cases')}
              onToggle={() => toggleCard('portfolio-cases')}
            >
              <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-5 flex flex-col gap-3">
                    <EditorField
                      label="Judul Seksi Studi Kasus"
                      kind="judul"
                      value={form.pages_copy.portfolio_cases_title}
                      onChange={(v) => updatePageCopy('portfolio_cases_title', v)}
                    />
                  </div>

                  <div className="lg:col-span-7 p-3.5 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-2.5">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      4 Pil Filter Studi Kasus (Kanan Atas Grid Karya)
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <EditorField
                        label="Pil 1 (Semua)"
                        kind="filter"
                        value={form.pages_copy.portfolio_filter_all}
                        onChange={(v) => updatePageCopy('portfolio_filter_all', v)}
                      />
                      <EditorField
                        label="Pil 2 (3D)"
                        kind="filter"
                        value={form.pages_copy.portfolio_filter_3d}
                        onChange={(v) => updatePageCopy('portfolio_filter_3d', v)}
                      />
                      <EditorField
                        label="Pil 3 (Produksi)"
                        kind="filter"
                        value={form.pages_copy.portfolio_filter_produksi}
                        onChange={(v) => updatePageCopy('portfolio_filter_produksi', v)}
                      />
                      <EditorField
                        label="Pil 4 (Editing)"
                        kind="filter"
                        value={form.pages_copy.portfolio_filter_editing}
                        onChange={(v) => updatePageCopy('portfolio_filter_editing', v)}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant/60 max-w-sm">
                  <EditorField
                    label="Tombol di Bawah Setiap Kartu Studi Kasus"
                    kind="tombol"
                    value={form.pages_copy.portfolio_cases_cta}
                    onChange={(v) => updatePageCopy('portfolio_cases_cta', v)}
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {/* 03: Testimoni Klien — Centered Title */}
          {matchesSearch('testimoni kata klien rating slider') && (
            <EditorSectionCard
              step="03"
              title="Seksi Slider Testimoni Klien"
              location="Portofolio · Seksi Testimoni (#testimoni-klien)"
              icon="reviews"
              previewText={form.pages_copy.portfolio_testimonials_title}
              open={isSectionOpen('portfolio-testimonials')}
              onToggle={() => toggleCard('portfolio-testimonials')}
            >
              <div className="max-w-2xl mx-auto w-full flex flex-col gap-3">
                <EditorField
                  label="Judul Seksi Testimoni (Tengah)"
                  kind="judul"
                  value={form.pages_copy.portfolio_testimonials_title}
                  onChange={(v) => updatePageCopy('portfolio_testimonials_title', v)}
                />
              </div>
            </EditorSectionCard>
          )}

          {/* 04: Footer Khusus Portofolio */}
          {matchesSearch('footer portofolio subjudul kolaborasi') && (
            <EditorSectionCard
              step="04"
              title="Subjudul Footer Khusus Halaman Portofolio"
              location="Portofolio · Bagian Paling Bawah (#kontak)"
              icon="contact_mail"
              previewText={form.pages_copy.portfolio_footer_subtitle}
              open={isSectionOpen('portfolio-footer')}
              onToggle={() => toggleCard('portfolio-footer')}
            >
              <EditorField
                label="Subjudul Footer Halaman Portofolio"
                kind="penjelasan"
                multiline
                rows={2}
                value={form.pages_copy.portfolio_footer_subtitle}
                onChange={(v) => updatePageCopy('portfolio_footer_subtitle', v)}
              />
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: CHECKOUT (/checkout) — TATA LETAK 2-KOLOM PERSIS WEB       */}
      {/* ================================================================= */}
      {activeTab === 'checkout' && (
        <div key="checkout" className="tab-panel-enter flex flex-col gap-3.5">
          {/* 01: Centered Hero */}
          {matchesSearch('hero latar foto judul subjudul checkout keranjang whatsapp') && (
            <EditorSectionCard
              step="01"
              title="Hero & Foto Latar Checkout"
              location="Checkout · Bagian Atas (/checkout)"
              icon="wallpaper"
              previewText={form.pages_copy.checkout_title}
              previewImage={form.media.checkout_hero_bg}
              open={isSectionOpen('checkout-hero')}
              onToggle={() => toggleCard('checkout-hero')}
            >
              <EditorImageField
                label="Foto Latar Belakang Hero Checkout"
                src={form.media.checkout_hero_bg}
                onUrlChange={(url) => updateMedia('checkout_hero_bg', url)}
                onUploadFile={(e) =>
                  uploadAsset(e, 'website', 'checkout_hero_bg', (url) =>
                    updateMedia('checkout_hero_bg', url)
                  )
                }
                uploading={uploadingKey === 'checkout_hero_bg'}
                fallbackIcon="shopping_bag"
              />
              <div className="max-w-2xl mx-auto w-full flex flex-col gap-3">
                <EditorField
                  label="Judul Hero Checkout (Tengah)"
                  kind="judul"
                  required
                  value={form.pages_copy.checkout_title}
                  onChange={(v) => updatePageCopy('checkout_title', v)}
                />
                <EditorField
                  label="Penjelasan / Subjudul Hero Checkout"
                  kind="penjelasan"
                  multiline
                  rows={2}
                  value={form.pages_copy.checkout_subtitle}
                  onChange={(v) => updatePageCopy('checkout_subtitle', v)}
                />
              </div>
            </EditorSectionCard>
          )}

          {/* 02: EXACT 7/5 2-Column Mirror of Checkout Workspace! */}
          {matchesSearch(
            'katalog tambah layanan bundling sewa alat tombol masuk keranjang kosong form brief target selesai deadline ringkasan dp whatsapp kirim salin mobile'
          ) && (
              <EditorSectionCard
                step="02"
                title="Workspace Checkout 2 Kolom (Kiri Katalog/Form · Kanan Ringkasan WA)"
                location="Checkout · Tata Letak Utama (Persis Posisi Website)"
                icon="view_column"
                previewText={`${form.pages_copy.checkout_catalog_title} · ${form.pages_copy.checkout_submit_label}`}
                open={isSectionOpen('checkout-workspace')}
                onToggle={() => toggleCard('checkout-workspace')}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* LEFT COLUMN (7 cols): 1. Katalog -> 2. Keranjang -> 3. Form Brief */}
                  <div className="lg:col-span-7 flex flex-col gap-4">
                    {/* Blok 1: Katalog Tambah Item */}
                    <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/60">
                        <span className="font-body text-xs font-semibold text-on-surface">
                          Blok Kiri 1 · Katalog Tambah Item
                        </span>
                        <div className="inline-flex p-0.5 rounded-lg bg-surface-container-low border border-outline-variant gap-0.5">
                          {(
                            [
                              ['jasa', form.pages_copy.catalog_tab_jasa || 'Layanan Jasa'],
                              ['bundling', form.pages_copy.catalog_tab_bundling || 'Paket Bundling'],
                              ['sewa-alat', form.pages_copy.catalog_tab_rental || 'Sewa Alat'],
                            ] as const
                          ).map(([gKey, gLabel]) => (
                            <button
                              key={gKey}
                              type="button"
                              onClick={() => setCheckoutCatalogPreviewTab(gKey)}
                              className={`px-2.5 py-1 rounded text-[11px] font-body font-medium transition-colors ${checkoutCatalogPreviewTab === gKey
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface-variant hover:text-primary'
                                }`}
                            >
                              {gLabel}
                            </button>
                          ))}
                        </div>
                      </div>

                      {checkoutCatalogPreviewTab === 'jasa' && (
                        <div className="flex flex-col gap-3">
                          <EditorField
                            label="Judul Katalog (Tab Layanan Jasa)"
                            kind="judul"
                            value={form.pages_copy.checkout_catalog_title}
                            onChange={(v) => updatePageCopy('checkout_catalog_title', v)}
                          />
                          <EditorField
                            label="Penjelasan Katalog (Tab Layanan Jasa)"
                            kind="penjelasan"
                            value={form.pages_copy.checkout_catalog_subtitle}
                            onChange={(v) => updatePageCopy('checkout_catalog_subtitle', v)}
                          />
                        </div>
                      )}

                      {checkoutCatalogPreviewTab === 'bundling' && (
                        <div className="flex flex-col gap-3">
                          <EditorField
                            label="Judul Katalog (Tab Paket Bundling)"
                            kind="judul"
                            value={form.pages_copy.checkout_bundling_title}
                            onChange={(v) => updatePageCopy('checkout_bundling_title', v)}
                          />
                          <EditorField
                            label="Penjelasan Katalog (Tab Paket Bundling)"
                            kind="penjelasan"
                            value={form.pages_copy.checkout_bundling_subtitle}
                            onChange={(v) => updatePageCopy('checkout_bundling_subtitle', v)}
                          />
                        </div>
                      )}

                      {checkoutCatalogPreviewTab === 'sewa-alat' && (
                        <div className="flex flex-col gap-3">
                          <EditorField
                            label="Judul Katalog (Tab Sewa Alat)"
                            kind="judul"
                            value={form.pages_copy.checkout_rental_title}
                            onChange={(v) => updatePageCopy('checkout_rental_title', v)}
                          />
                          <EditorField
                            label="Penjelasan Katalog (Tab Sewa Alat)"
                            kind="penjelasan"
                            value={form.pages_copy.checkout_rental_subtitle}
                            onChange={(v) => updatePageCopy('checkout_rental_subtitle', v)}
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant/60">
                        <EditorField
                          label="Tombol Tambah (+)"
                          kind="tombol"
                          value={form.pages_copy.checkout_add_cta}
                          onChange={(v) => updatePageCopy('checkout_add_cta', v)}
                        />
                        <EditorField
                          label="Teks Tombol Setelah Diklik (✓)"
                          value={form.pages_copy.checkout_added_cta}
                          onChange={(v) => updatePageCopy('checkout_added_cta', v)}
                        />
                      </div>
                    </div>

                    {/* Blok 2: Keranjang Pesanan (No primary button on live website) */}
                    <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                      <span className="font-body text-xs font-semibold text-on-surface">
                        Blok Kiri 2 · Keranjang Pesanan Anda
                      </span>
                      <EditorField
                        label="Judul Keranjang"
                        kind="judul"
                        value={form.pages_copy.checkout_cart_title}
                        onChange={(v) => updatePageCopy('checkout_cart_title', v)}
                      />
                      <EditorField
                        label="Judul saat Keranjang Kosong"
                        kind="judul"
                        value={form.pages_copy.checkout_empty_title}
                        onChange={(v) => updatePageCopy('checkout_empty_title', v)}
                      />
                      <EditorField
                        label="Penjelasan saat Keranjang Kosong"
                        kind="penjelasan"
                        value={form.pages_copy.checkout_empty_subtitle}
                        onChange={(v) => updatePageCopy('checkout_empty_subtitle', v)}
                      />
                    </div>

                    {/* Blok 3: Form Brief & Target Selesai */}
                    <div className="p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                      <span className="font-body text-xs font-semibold text-on-surface">
                        Blok Kiri 3 · Detail Pemesan &amp; Brief
                      </span>
                      <EditorField
                        label="Judul Formulir Brief"
                        kind="judul"
                        value={form.pages_copy.checkout_form_title}
                        onChange={(v) => updatePageCopy('checkout_form_title', v)}
                      />
                      <EditorField
                        label="Penjelasan Formulir Brief"
                        kind="penjelasan"
                        value={form.pages_copy.checkout_form_subtitle}
                        onChange={(v) => updatePageCopy('checkout_form_subtitle', v)}
                      />
                      <EditorField
                        label="Pilihan Dropdown Target Selesai (1 opsi per baris)"
                        kind="data"
                        multiline
                        rows={3}
                        value={deadlineOptionsText}
                        onChange={setDeadlineOptionsText}
                      />
                      <EditorField
                        label="Placeholder Catatan / Referensi Brief"
                        kind="penjelasan"
                        multiline
                        rows={2}
                        value={form.pages_copy.checkout_notes_placeholder}
                        onChange={(v) => updatePageCopy('checkout_notes_placeholder', v)}
                      />
                    </div>
                  </div>

                  {/* RIGHT COLUMN (5 cols): Sticky Ringkasan Pesanan & WhatsApp */}
                  <div className="lg:col-span-5 p-4 rounded-md bg-surface border-2 border-primary/30 flex flex-col gap-3.5">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Kolom Kanan · Ringkasan Pesanan &amp; WhatsApp
                    </span>
                    <EditorField
                      label="Judul Total Estimasi"
                      kind="judul"
                      value={form.pages_copy.checkout_summary_title}
                      onChange={(v) => updatePageCopy('checkout_summary_title', v)}
                    />
                    <EditorField
                      label="Persentase Estimasi DP Awal (%)"
                      kind="data"
                      type="number"
                      min={0}
                      max={100}
                      hint="Contoh: 50 = DP 50% dari total pesanan."
                      value={String(form.pages_copy.checkout_dp_percent)}
                      onChange={(v) =>
                        updatePageCopy(
                          'checkout_dp_percent',
                          Math.max(0, Math.min(100, Number(v) || 0))
                        )
                      }
                    />
                    <EditorField
                      label="Judul Pratinjau Template Chat WA"
                      kind="judul"
                      value={form.pages_copy.checkout_wa_preview_title}
                      onChange={(v) => updatePageCopy('checkout_wa_preview_title', v)}
                    />
                    <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-3">
                      <EditorField
                        label="Tombol Utama (Biru · Kirim WA)"
                        kind="tombol"
                        value={form.pages_copy.checkout_submit_label}
                        onChange={(v) => updatePageCopy('checkout_submit_label', v)}
                      />
                      <EditorField
                        label="Tombol Sekunder (Putih · Salin Chat)"
                        kind="tombol"
                        value={form.pages_copy.checkout_copy_label}
                        onChange={(v) => updatePageCopy('checkout_copy_label', v)}
                      />
                      <EditorField
                        label="Tombol Checkout pada Bar Melayang Mobile"
                        kind="tombol"
                        value={form.pages_copy.checkout_mobile_cta}
                        onChange={(v) => updatePageCopy('checkout_mobile_cta', v)}
                      />
                    </div>
                  </div>
                </div>
              </EditorSectionCard>
            )}

          {/* 03: Footer Khusus Checkout */}
          {matchesSearch('footer khusus checkout subjudul kolaborasi') && (
            <EditorSectionCard
              step="03"
              title="Subjudul Footer Khusus Halaman Checkout"
              location="Checkout · Bagian Paling Bawah (#kontak)"
              icon="contact_mail"
              previewText={form.pages_copy.checkout_footer_subtitle}
              open={isSectionOpen('checkout-footer')}
              onToggle={() => toggleCard('checkout-footer')}
            >
              <EditorField
                label="Subjudul Footer Halaman Checkout"
                kind="penjelasan"
                multiline
                rows={2}
                value={form.pages_copy.checkout_footer_subtitle}
                onChange={(v) => updatePageCopy('checkout_footer_subtitle', v)}
              />
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: HEADER, FOOTER & KONTAK — MIRROR BAR HEADER & FOOTER 2-KOL */}
      {/* ================================================================= */}
      {activeTab === 'global' && (
        <div key="global" className="tab-panel-enter flex flex-col gap-3.5">
          {/* 01: Exact Top Header Mirror: Left Logo | Center 4 Nav Tabs | Right CTA Button */}
          {matchesSearch(
            'header logo studio tinggi px nama brand menu navigasi beranda paket harga portofolio checkout keranjang tombol hubungi kami'
          ) && (
              <EditorSectionCard
                step="01"
                title="Bar Header Website (Kiri Logo · Tengah 4 Menu · Kanan Tombol CTA)"
                location="Tampil di Bagian Paling Atas Semua Halaman"
                icon="web_asset"
                previewImage={form.logo_url}
                previewText={`${form.studio_name} · ${form.home_sections.header_cta_label}`}
                open={isSectionOpen('global-header')}
                onToggle={() => toggleCard('global-header')}
              >
                {/* Left-to-Right Visual Mirror of the Header Bar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Kiri: Logo & Nama Brand */}
                  <div className="lg:col-span-4 flex flex-col gap-3">
                    <EditorImageField
                      label="Logo Kiri Header"
                      src={form.logo_url}
                      onUrlChange={(url) => setForm((p) => ({ ...p, logo_url: url }))}
                      onUploadFile={(e) =>
                        uploadAsset(e, 'branding', 'logo_url', (url) =>
                          setForm((p) => ({ ...p, logo_url: url }))
                        )
                      }
                      uploading={uploadingKey === 'logo_url'}
                      contain
                      previewHeightPx={form.logo_height}
                      stacked
                    />
                    <div className="p-3.5 rounded-md bg-surface border border-outline-variant grid grid-cols-2 gap-3">
                      <EditorField
                        label="Nama Brand"
                        kind="judul"
                        required
                        value={form.studio_name}
                        onChange={(v) => setForm((p) => ({ ...p, studio_name: v }))}
                      />
                      <EditorField
                        label="Tinggi Logo (px)"
                        kind="data"
                        type="number"
                        min={20}
                        max={64}
                        value={String(form.logo_height)}
                        onChange={(v) =>
                          setForm((p) => ({
                            ...p,
                            logo_height: Math.max(20, Math.min(64, Number(v) || 32)),
                          }))
                        }
                      />
                    </div>
                  </div>

                  {/* Tengah: 4 Tab Navigasi Desktop & Mobile */}
                  <div className="lg:col-span-5 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Tengah Header &amp; Footer Mobile · 4 Tab Navigasi
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <EditorField
                        label="Tab 1 (Beranda)"
                        kind="filter"
                        value={form.home_sections.nav_home_label}
                        onChange={(v) => updateHomeField('nav_home_label', v)}
                      />
                      <EditorField
                        label="Tab 3 (Portofolio)"
                        kind="filter"
                        value={form.home_sections.nav_portfolio_label}
                        onChange={(v) => updateHomeField('nav_portfolio_label', v)}
                      />
                      <EditorField
                        label="Tab 2 Desktop"
                        kind="filter"
                        value={form.home_sections.nav_pricing_label}
                        onChange={(v) => updateHomeField('nav_pricing_label', v)}
                      />
                      <EditorField
                        label="Tab 2 Mobile (Singkat)"
                        kind="filter"
                        value={form.home_sections.nav_pricing_short}
                        onChange={(v) => updateHomeField('nav_pricing_short', v)}
                      />
                      <EditorField
                        label="Tab 4 Desktop"
                        kind="filter"
                        value={form.home_sections.nav_checkout_label}
                        onChange={(v) => updateHomeField('nav_checkout_label', v)}
                      />
                      <EditorField
                        label="Tab 4 Mobile (Singkat)"
                        kind="filter"
                        value={form.home_sections.nav_checkout_short}
                        onChange={(v) => updateHomeField('nav_checkout_short', v)}
                      />
                    </div>
                  </div>

                  {/* Kanan: Tombol Biru CTA */}
                  <div className="lg:col-span-3 p-4 rounded-md bg-primary/5 border border-primary/30 flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Kanan Atas Header
                    </span>
                    <EditorField
                      label="Tombol CTA Biru"
                      kind="tombol"
                      required
                      hint="Mengarah ke seksi Mari Berkolaborasi di bawah halaman."
                      value={form.home_sections.header_cta_label}
                      onChange={(v) => updateHomeField('header_cta_label', v)}
                    />
                  </div>
                </div>
              </EditorSectionCard>
            )}

          {/* 02: Exact Footer 2-Column Mirror (Left Heading/Email/WA | Right Form + CTA | Bottom Copyright/Sosmed) */}
          {matchesSearch(
            'footer mari berkolaborasi formulir kontak email whatsapp instagram youtube tombol kirim pesan placeholder hak cipta copyright'
          ) && (
              <EditorSectionCard
                step="02"
                title="Footer & Formulir Kolaborasi (Kiri Info Kontak · Kanan Form Pesan)"
                location="Tampil di Bagian Paling Bawah Semua Halaman (#kontak)"
                icon="contact_mail"
                previewText={form.home_sections.footer.title}
                open={isSectionOpen('global-footer')}
                onToggle={() => toggleCard('global-footer')}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Kiri Footer */}
                  <div className="lg:col-span-5 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Kolom Kiri Footer · Ajakan &amp; Kontak Langsung
                    </span>
                    <EditorField
                      label="Judul Utama Footer"
                      kind="judul"
                      required
                      value={form.home_sections.footer.title}
                      onChange={(v) =>
                        updateHomeField('footer', { ...form.home_sections.footer, title: v })
                      }
                    />
                    <EditorField
                      label="Penjelasan Footer Utama"
                      kind="penjelasan"
                      multiline
                      rows={3}
                      value={form.home_sections.footer.subtitle}
                      onChange={(v) =>
                        updateHomeField('footer', { ...form.home_sections.footer, subtitle: v })
                      }
                    />
                    <EditorField
                      label="Email Resmi Studio"
                      kind="data"
                      type="email"
                      required
                      value={form.email}
                      onChange={(v) => setForm((p) => ({ ...p, email: v }))}
                    />
                    <EditorField
                      label="Nomor WhatsApp Admin"
                      kind="data"
                      required
                      hint="Dipakai di tautan WhatsApp Footer & Checkout."
                      value={form.wa_number}
                      onChange={(v) => setForm((p) => ({ ...p, wa_number: v }))}
                    />
                  </div>

                  {/* Kanan Footer */}
                  <div className="lg:col-span-7 p-4 rounded-md bg-surface border border-outline-variant flex flex-col gap-3">
                    <span className="font-body text-xs font-semibold text-on-surface">
                      Kolom Kanan Footer · Formulir Kirim Pesan
                    </span>
                    <EditorField
                      label="Placeholder Kolom Detail Proyek"
                      kind="penjelasan"
                      multiline
                      rows={3}
                      value={form.home_sections.footer_notes_placeholder}
                      onChange={(v) => updateHomeField('footer_notes_placeholder', v)}
                    />
                    <div className="max-w-xs sm:ml-auto w-full">
                      <EditorField
                        label="Tombol Kirim Pesan (Kanan Bawah Form)"
                        kind="tombol"
                        required
                        value={form.home_sections.footer.cta_label}
                        onChange={(v) =>
                          updateHomeField('footer', { ...form.home_sections.footer, cta_label: v })
                        }
                      />
                    </div>

                    {/* Baris Paling Bawah Footer: Copyright + Sosmed */}
                    <div className="pt-3 mt-1 border-t border-outline-variant/70 flex flex-col gap-3">
                      <span className="font-body text-xs font-semibold text-outline">
                        Baris Paling Bawah · Hak Cipta &amp; Media Sosial
                      </span>
                      <EditorField
                        label="Teks Hak Cipta (Copyright)"
                        kind="data"
                        required
                        value={form.copyright_text}
                        onChange={(v) => setForm((p) => ({ ...p, copyright_text: v }))}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <EditorField
                          label="URL Instagram"
                          kind="data"
                          value={form.instagram_url}
                          onChange={(v) => setForm((p) => ({ ...p, instagram_url: v }))}
                        />
                        <EditorField
                          label="URL YouTube"
                          kind="data"
                          value={form.youtube_url}
                          onChange={(v) => setForm((p) => ({ ...p, youtube_url: v }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </EditorSectionCard>
            )}

          {/* 03: Kapasitas Studio (Admin Ringkasan Widget) */}
          {matchesSearch('kapasitas studio slot produksi minggu ini catatan') && (
            <EditorSectionCard
              step="03"
              title="Kapasitas Studio Minggu Ini (Widget Ringkasan Admin)"
              location="Dashboard Admin · Tab Ringkas"
              icon="speed"
              previewText={`${form.studio_capacity_percent}% · ${form.studio_capacity_note}`}
              open={isSectionOpen('global-capacity')}
              onToggle={() => toggleCard('global-capacity')}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4">
                  <EditorField
                    label="Persentase Kapasitas (%)"
                    kind="data"
                    type="number"
                    min={0}
                    max={100}
                    value={String(form.studio_capacity_percent)}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        studio_capacity_percent: Math.max(0, Math.min(100, Number(v) || 0)),
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-8">
                  <EditorField
                    label="Catatan Slot Produksi"
                    kind="penjelasan"
                    value={form.studio_capacity_note}
                    onChange={(v) => setForm((p) => ({ ...p, studio_capacity_note: v }))}
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6: TEMA & VISIBILITAS SEKSI                                   */}
      {/* ================================================================= */}
      {activeTab === 'theme' && (
        <div key="theme" className="tab-panel-enter flex flex-col gap-3.5">
          {matchesSearch('tema font tipografi sudut radius kartu tombol gaya visual') && (
            <EditorSectionCard
              step="01"
              title="Pasangan Font & Sudut Kartu"
              location="Gaya Visual Global Seluruh Website"
              icon="palette"
              previewText={`${form.font_pair} · ${form.radius_style}`}
              open={isSectionOpen('theme-style')}
              onToggle={() => toggleCard('theme-style')}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                    Pasangan Font
                  </span>
                  <StudioSelect
                    value={form.font_pair}
                    ariaLabel="Pasangan Font"
                    options={[
                      {
                        value: 'redhat-instrument' as FontPair,
                        label: 'Red Hat Text + Instrument Sans',
                      },
                      { value: 'plusjakarta' as FontPair, label: 'Plus Jakarta Sans + Inter' },
                      { value: 'space-grotesk' as FontPair, label: 'Space Grotesk + DM Sans' },
                    ]}
                    onChange={(val) => setForm((p) => ({ ...p, font_pair: val }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-surface border border-outline-variant rounded-lg font-body text-body-sm text-on-surface"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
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
                    className="w-full min-h-[42px] px-3 py-2 bg-surface border border-outline-variant rounded-lg font-body text-body-sm text-on-surface"
                  />
                </div>
              </div>
            </EditorSectionCard>
          )}

          {matchesSearch('visibilitas tampilkan sembunyikan menu seksi grid 3d paket portofolio checkout footer') && (
            <EditorSectionCard
              step="02"
              title="Tampilkan / Sembunyikan Menu & Seksi Website"
              location="Kontrol Visibilitas Halaman Publik"
              icon="visibility"
              previewText={`${Object.values(form.sections).filter(Boolean).length} dari 6 seksi aktif`}
              open={isSectionOpen('theme-visibility')}
              onToggle={() => toggleCard('theme-visibility')}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(
                  [
                    ['services_grid', 'Grid Layanan Kreatif (Beranda)'],
                    ['showcase_3d', 'Seksi 3D Animasi (Beranda)'],
                    ['pricing_page', 'Menu Tab Paket & Harga'],
                    ['case_studies', 'Menu Tab Portofolio'],
                    ['checkout_wa', 'Menu Tab Checkout WA'],
                    ['footer_contact', 'Formulir Kolaborasi Footer'],
                  ] as const
                ).map(([key, label]) => {
                  const checked = form.sections[key];
                  return (
                    <label
                      key={key}
                      className={`p-3.5 rounded border flex items-center justify-between gap-3 cursor-pointer transition-colors ${checked
                        ? 'bg-surface border-primary/40 hover:border-primary'
                        : 'bg-surface-container-low border-outline-variant opacity-80'
                        }`}
                    >
                      <span className="font-body text-body-sm text-on-surface">{label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSectionVisibility(key)}
                        className="w-5 h-5 rounded text-primary border-outline-variant focus:ring-primary shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </EditorSectionCard>
          )}
        </div>
      )}

      {/* Persistent Sticky Bottom Save Bar */}
      <div
        className={`sticky bottom-[calc(6.2rem+env(safe-area-inset-bottom))] lg:bottom-3 z-20 bg-surface/95 backdrop-blur-md rounded-md p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_14px_30px_-18px_rgba(0,83,219,0.28)] border-2 transition-colors ${hasUnsavedChanges ? 'border-primary' : 'border-outline-variant'
          }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${hasUnsavedChanges ? 'bg-primary animate-pulse' : 'bg-emerald-500'
              }`}
            aria-hidden="true"
          />
          <p className="font-body text-xs sm:text-body-sm text-on-surface-variant truncate">
            {hasUnsavedChanges
              ? 'Ada perubahan yang belum disimpan — klik Simpan Perubahan agar langsung aktif di website.'
              : 'Semua konten website sudah tersinkron dengan Supabase.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="btn-motion flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-surface text-primary font-body text-xs sm:text-label-lg px-3 sm:px-4 py-2 rounded border border-primary hover:bg-surface-container-high disabled:opacity-60"
          >
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingKey !== null}
            className="btn-motion btn-auto-sheen flex-[2] sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-body text-xs sm:text-label-lg px-4 sm:px-5 py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${saving ? 'animate-spin' : ''}`}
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
