'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SafeImage } from '@/components/SafeImage';
import { AdminSiteEditorPanel } from '@/components/admin/AdminSiteEditorPanel';
import { AdminPortfolioPanel } from '@/components/admin/AdminPortfolioPanel';
import {
  buildWhatsAppLink,
  formatRelativeTimeId,
  formatRupiah,
  shortenDriveLink,
} from '@/lib/format';
import type {
  AdminUserProfile,
  InquiryRecord,
  InquiryStatus,
  OrderRecord,
  OrderWorkflowStage,
  PortfolioItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
} from '@/types/studio';

interface AdminDashboardClientProps {
  admin: AdminUserProfile;
  initialOrders: OrderRecord[];
  initialInquiries: InquiryRecord[];
  initialServices: ServiceItem[];
  initialPortfolio: PortfolioItem[];
  initialTestimonials: TestimonialItem[];
  initialSettings: SiteSettings;
}

type AdminTab = 'overview' | 'orders' | 'packages' | 'portfolio' | 'inquiries' | 'site-editor';

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Ringkasan Studio',
  orders: 'Pesanan Masuk',
  packages: 'Kelola Paket & Harga',
  portfolio: 'Portofolio & Testimoni',
  inquiries: 'Pesan Kolaborasi',
  'site-editor': 'Konten & Tampilan Website',
};

const WORKFLOW_STAGES: OrderWorkflowStage[] = [
  'Menunggu DP',
  'Proses Produksi',
  'Revisi',
  'Selesai',
  'Dibatalkan',
];

function stageBadgeClass(stage: OrderWorkflowStage): string {
  if (stage === 'Selesai') return 'bg-primary text-on-primary';
  if (stage === 'Proses Produksi') return 'bg-primary-container text-on-primary-container';
  if (stage === 'Revisi') return 'bg-surface-container-high text-on-primary-container';
  if (stage === 'Dibatalkan') return 'bg-error/10 text-error';
  return 'bg-surface-container text-on-surface-variant';
}

export function AdminDashboardClient({
  admin,
  initialOrders,
  initialInquiries,
  initialServices,
  initialPortfolio,
  initialTestimonials,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>(initialInquiries);
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialPortfolio);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(initialTestimonials);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);

  // Orders filter & detail modal
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit package modal
  const [showPkgModal, setShowPkgModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServiceItem | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgSubtitle, setPkgSubtitle] = useState('');
  const [pkgCategoryLabel, setPkgCategoryLabel] = useState('Video & Motion');
  const [pkgCategory, setPkgCategory] = useState<'editing' | 'produksi' | '3d' | 'bundling'>(
    'editing'
  );
  const [pkgServiceType, setPkgServiceType] = useState<'satuan' | 'bundling'>('satuan');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgEstimate, setPkgEstimate] = useState('2–3 Hari Kerja');
  const [pkgShortDesc, setPkgShortDesc] = useState('');
  const [pkgFeaturesText, setPkgFeaturesText] = useState('');
  const [pkgSaving, setPkgSaving] = useState(false);

  // Derived KPI metrics from live Supabase state
  const kpis = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.workflow_stage !== 'Selesai' && o.workflow_stage !== 'Dibatalkan'
    );
    const revenue = orders
      .filter((o) => o.workflow_stage !== 'Dibatalkan')
      .reduce((sum, o) => sum + o.total, 0);
    const waitingReview = orders.filter((o) => o.workflow_stage === 'Revisi').length;
    const newInquiries = inquiries.filter((i) => i.status === 'new').length;
    return {
      activeOrders: activeOrders.length,
      revenue,
      waitingReview,
      totalInquiries: inquiries.length,
      newInquiries,
    };
  }, [orders, inquiries]);

  // Dynamic service popularity breakdown
  const serviceBreakdown = useMemo(() => {
    const buckets: Record<string, { count: number; color: string }> = {
      'Edit Video Reels & TikTok': { count: 0, color: 'bg-primary' },
      'Edit 3D Animasi Logo & Text': { count: 0, color: 'bg-primary' },
      'Paket Studio Populer & Bundling': { count: 0, color: 'bg-secondary' },
      'Videographer, Photographer & Feed': { count: 0, color: 'bg-secondary' },
    };
    let total = 0;
    for (const o of orders) {
      for (const item of o.items) {
        const qty = Math.max(1, item.qty);
        total += qty;
        const key = `${item.id} ${item.name}`.toLowerCase();
        if (key.includes('3d')) {
          buckets['Edit 3D Animasi Logo & Text'].count += qty;
        } else if (
          key.includes('paket') ||
          key.includes('studio') ||
          key.includes('starter') ||
          key.includes('produksi-penuh')
        ) {
          buckets['Paket Studio Populer & Bundling'].count += qty;
        } else if (key.includes('video') && !key.includes('videographer')) {
          buckets['Edit Video Reels & TikTok'].count += qty;
        } else {
          buckets['Videographer, Photographer & Feed'].count += qty;
        }
      }
    }
    return Object.entries(buckets).map(([label, meta]) => ({
      label,
      color: meta.color,
      percent: total > 0 ? Math.round((meta.count / total) * 100) : 25,
    }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'all' || o.workflow_stage === statusFilter;
      const matchQuery =
        !q ||
        o.customer_name.toLowerCase().includes(q) ||
        o.service_summary.toLowerCase().includes(q) ||
        o.order_code.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [orders, orderSearch, statusFilter]);

  async function refreshAll() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/dashboard');
      if (res.ok) {
        const json = await res.json();
        setOrders(json.orders);
        setInquiries(json.inquiries);
        setServices(json.services);
        setPortfolio(json.portfolio);
        setTestimonials(json.testimonials);
        setSettings(json.settings);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleOrderStageChange(orderId: string, nextStage: OrderWorkflowStage) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, workflow_stage: nextStage, status_label: nextStage } : o))
    );
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workflow_stage: nextStage }),
    });
    if (res.ok) {
      const json = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.order : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(json.order);
    }
  }

  async function handleDeleteOrder(orderId: string) {
    if (!window.confirm('Hapus pesanan ini dari database?')) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setSelectedOrder(null);
    }
  }

  async function handleTogglePackage(pkg: ServiceItem) {
    const nextActive = !pkg.is_active;
    setServices((prev) =>
      prev.map((s) => (s.id === pkg.id ? { ...s, is_active: nextActive } : s))
    );
    const res = await fetch(`/api/services/${encodeURIComponent(pkg.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: nextActive }),
    });
    if (res.ok) {
      const json = await res.json();
      setServices((prev) => prev.map((s) => (s.id === pkg.id ? json.service : s)));
    }
  }

  async function handleDeletePackage(id: string) {
    if (!window.confirm('Hapus layanan/paket ini dari katalog?')) return;
    const res = await fetch(`/api/services/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
    }
  }

  function openNewPackageModal() {
    setEditingPkg(null);
    setPkgName('');
    setPkgSubtitle('');
    setPkgCategoryLabel('Video & Motion');
    setPkgCategory('editing');
    setPkgServiceType('satuan');
    setPkgPrice('');
    setPkgEstimate('2–3 Hari Kerja');
    setPkgShortDesc('');
    setPkgFeaturesText('');
    setShowPkgModal(true);
  }

  function openEditPackageModal(pkg: ServiceItem) {
    setEditingPkg(pkg);
    setPkgName(pkg.title);
    setPkgSubtitle(pkg.subtitle || '');
    setPkgCategoryLabel(pkg.category_label || 'Video & Motion');
    setPkgCategory(pkg.category);
    setPkgServiceType(pkg.service_type);
    setPkgPrice(String(pkg.price));
    setPkgEstimate(pkg.estimate || '2–3 Hari Kerja');
    setPkgShortDesc(pkg.short_desc || '');
    setPkgFeaturesText((pkg.features ?? []).join('\n'));
    setShowPkgModal(true);
  }

  async function handleSavePackage(e: FormEvent) {
    e.preventDefault();
    const numericPrice = Number(pkgPrice);
    if (!pkgName.trim() || !Number.isFinite(numericPrice)) return;
    setPkgSaving(true);
    const features = pkgFeaturesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      if (editingPkg) {
        const res = await fetch(`/api/services/${encodeURIComponent(editingPkg.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: pkgName.trim(),
            subtitle: pkgSubtitle.trim(),
            package: pkgName.trim(),
            category: pkgCategory,
            category_label: pkgCategoryLabel,
            service_type: pkgServiceType,
            price: numericPrice,
            estimate: pkgEstimate.trim(),
            short_desc: pkgShortDesc.trim(),
            features,
          }),
        });
        const json = await res.json();
        if (res.ok && json.service) {
          setServices((prev) => prev.map((s) => (s.id === editingPkg.id ? json.service : s)));
          setShowPkgModal(false);
        }
      } else {
        const res = await fetch('/api/services', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: pkgName.trim(),
            subtitle: pkgSubtitle.trim(),
            package: pkgName.trim(),
            category: pkgCategory,
            category_label: pkgCategoryLabel,
            service_type: pkgServiceType,
            price: numericPrice,
            estimate: pkgEstimate.trim(),
            short_desc: pkgShortDesc.trim(),
            features,
            is_active: true,
          }),
        });
        const json = await res.json();
        if (res.ok && json.service) {
          setServices((prev) => [json.service, ...prev]);
          setShowPkgModal(false);
          setActiveTab('packages');
        }
      }
    } finally {
      setPkgSaving(false);
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  }

  async function handleDeleteInquiry(id: string) {
    if (!window.confirm('Hapus pesan kolaborasi ini?')) return;
    const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setInquiries((prev) => prev.filter((i) => i.id !== id));
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const navItems: { tab: AdminTab; label: string; icon: string; badge?: number }[] = [
    { tab: 'overview', label: 'Ringkasan', icon: 'dashboard' },
    { tab: 'orders', label: 'Pesanan Masuk', icon: 'shopping_bag', badge: orders.length },
    { tab: 'packages', label: 'Paket & Harga', icon: 'sell' },
    { tab: 'portfolio', label: 'Portofolio', icon: 'perm_media' },
    { tab: 'inquiries', label: 'Pesan Kolaborasi', icon: 'chat', badge: kpis.newInquiries },
    { tab: 'site-editor', label: 'Konten & Tampilan Web', icon: 'tune' },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-container-low text-on-surface">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-on-surface/40 z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Persistent Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-surface border-r border-outline-variant flex flex-col justify-between min-h-screen transition-transform duration-state-change ease-state-change lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-lg">
          {/* Brand Mark & Admin Badge */}
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
            <Link
              href="/"
              className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
            >
              <img
                src={settings.logo_url || '/images/anindita-logo-blue.png'}
                alt={settings.studio_name}
                className="h-7 w-auto object-contain"
              />
            </Link>
            <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-gutter-sm py-gutter-xs rounded-full uppercase">
              Admin
            </span>
          </div>

          {/* Primary Admin Navigation */}
          <nav aria-label="Menu Admin ANINDITA" className="flex flex-col gap-gutter-xs">
            {navItems.map((item) => {
              const isActive = activeTab === item.tab;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.tab);
                    setSidebarOpen(false);
                  }}
                  className={`flex items-center justify-between gap-gutter-sm w-full px-gutter-md py-3 rounded font-body text-label-lg transition-colors duration-state-change ease-state-change ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <span className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums ${
                        isActive
                          ? 'bg-surface/20 text-on-primary'
                          : 'bg-surface-container-high text-on-primary-container'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Studio Shortcut & Profile */}
        <div className="p-gutter-lg border-t border-outline-variant flex flex-col gap-gutter-md bg-gradient-to-b from-surface to-surface-container">
          <Link
            href="/"
            className="flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded border border-outline-variant bg-surface text-primary font-body text-label-lg hover:border-primary hover:bg-surface-container-low transition-colors duration-state-change ease-state-change"
          >
            <span>Lihat Website Publik</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              open_in_new
            </span>
          </Link>

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <SafeImage
                src={admin.avatar_url}
                alt={admin.display_name}
                className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
                fallbackIcon="person"
                fallbackLabel=""
              />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface truncate">
                  {admin.display_name}
                </span>
                <span className="font-label text-label-sm text-outline truncate">
                  {admin.role_title}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar Admin"
              aria-label="Keluar Admin"
              className="w-9 h-9 rounded border border-outline-variant bg-surface text-outline hover:text-error hover:border-error inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                menu
              </span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline text-headline-md text-on-surface">
                {TAB_TITLES[activeTab]}
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Pantau pesanan masuk, brief Google Drive, dan performa layanan ANINDITA secara
                langsung dari Supabase.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm w-full sm:w-auto">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              title="Sinkronkan ulang data Supabase"
              className="inline-flex items-center justify-center w-10 h-10 rounded bg-surface text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-colors"
            >
              <span
                className={`material-symbols-outlined text-title-md ${
                  refreshing ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                refresh
              </span>
            </button>

            <button
              type="button"
              onClick={openNewPackageModal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-gutter-md py-2.5 rounded border border-primary hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span>Tambah Paket</span>
            </button>

            <Link
              href="/checkout"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                receipt_long
              </span>
              <span>Buka Checkout WA</span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-gutter-lg xl:p-gutter-xl flex flex-col gap-gutter-xl bg-gradient-to-b from-surface-container-low via-surface to-surface-container">
          {/* OVERVIEW & ORDERS */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <section className="flex flex-col gap-gutter-xl">
              {/* 4 Glanceable KPI Metric Cards */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
                  <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-outline uppercase">
                        Pesanan Aktif
                      </span>
                      <span className="w-9 h-9 rounded-full bg-surface-container-high text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          movie_edit
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                        {kpis.activeOrders}
                      </span>
                      <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full tabular-nums">
                        {orders.length} total
                      </span>
                    </div>
                  </article>

                  <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-outline uppercase">
                        Total Omzet Tercatat
                      </span>
                      <span className="w-9 h-9 rounded-full bg-surface-container-high text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          payments
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-headline text-headline-md text-primary tabular-nums">
                        {formatRupiah(kpis.revenue)}
                      </span>
                      <span className="font-label text-label-sm bg-surface-container text-on-surface-variant px-2 py-0.5 rounded-full">
                        Live DB
                      </span>
                    </div>
                  </article>

                  <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-outline uppercase">
                        Menunggu Revisi
                      </span>
                      <span className="w-9 h-9 rounded-full bg-surface-container-high text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          rate_review
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                        {kpis.waitingReview}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        Video &amp; 3D Logo
                      </span>
                    </div>
                  </article>

                  <article className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-outline uppercase">
                        Pesan Kolaborasi
                      </span>
                      <span className="w-9 h-9 rounded-full bg-surface-container-high text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          mark_chat_unread
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                        {kpis.totalInquiries}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {kpis.newInquiries} baru
                      </span>
                    </div>
                  </article>
                </div>
              )}

              {/* Orders Table Card */}
              <section className="bg-surface border border-outline-variant rounded-md overflow-hidden flex flex-col">
                <div className="p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Daftar Pesanan Masuk
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Kelola status produksi, verifikasi DP, dan cek tautan file Google Drive klien.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <div className="relative">
                      <span
                        className="material-symbols-outlined text-title-md text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Cari pemesan atau layanan..."
                        className="pl-10 pr-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none w-64"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-xs" role="group">
                      {(['all', 'Menunggu DP', 'Proses Produksi', 'Revisi', 'Selesai'] as const).map(
                        (st) => {
                          const active = statusFilter === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatusFilter(st)}
                              className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                                active
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                              }`}
                            >
                              {st === 'all' ? 'Semua' : st === 'Proses Produksi' ? 'Produksi' : st}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant">
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase">
                          ID &amp; Pemesan
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase">
                          Layanan / Paket
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase">
                          Link Google Drive
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase">
                          Total
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase">
                          Status
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase text-right">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-outline"
                          >
                            Tidak ada pesanan yang cocok dengan filter saat ini.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="hover:bg-surface-container-low transition-colors duration-state-change"
                          >
                            <td className="px-gutter-md py-gutter-md align-middle">
                              <div className="flex flex-col">
                                <span className="font-label text-label-sm text-primary tabular-nums">
                                  {o.order_code}
                                </span>
                                <span className="font-title text-title-md text-on-surface">
                                  {o.customer_name}
                                </span>
                              </div>
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle font-body text-body-sm text-on-surface-variant max-w-xs">
                              {o.service_summary}
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle">
                              {o.drive_link ? (
                                <a
                                  href={o.drive_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
                                >
                                  <span
                                    className="material-symbols-outlined text-title-md"
                                    aria-hidden="true"
                                  >
                                    folder_shared
                                  </span>
                                  <span>{shortenDriveLink(o.drive_link)}</span>
                                </a>
                              ) : (
                                <span className="font-body text-body-sm text-outline">—</span>
                              )}
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle font-title text-title-md text-on-surface tabular-nums">
                              {formatRupiah(o.total)}
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle">
                              <select
                                value={o.workflow_stage}
                                aria-label={`Ubah status ${o.order_code}`}
                                onChange={(e) =>
                                  handleOrderStageChange(
                                    o.id,
                                    e.target.value as OrderWorkflowStage
                                  )
                                }
                                className={`rounded-full px-3 py-1 font-label text-label-sm border border-outline-variant focus:border-primary focus:outline-none ${stageBadgeClass(
                                  o.workflow_stage
                                )}`}
                              >
                                {WORKFLOW_STAGES.map((st) => (
                                  <option key={st} value={st} className="bg-surface text-on-surface">
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-gutter-md py-gutter-md align-middle text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(o)}
                                className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded border border-outline-variant bg-surface text-primary font-body text-label-lg hover:border-primary hover:bg-surface-container-low transition-colors"
                              >
                                <span>Detail</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Two-column Bottom Section */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
                  {/* Recent Collaboration Inquiries */}
                  <section className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg h-full">
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <h2 className="font-headline text-title-lg text-on-surface">
                          Pesan Kolaborasi Terbaru
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('inquiries')}
                          className="font-body text-label-lg text-primary hover:underline"
                        >
                          Lihat Semua
                        </button>
                      </div>

                      <div className="flex flex-col gap-gutter-sm">
                        {inquiries.slice(0, 2).map((inq) => (
                          <article
                            key={inq.id}
                            className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs"
                          >
                            <div className="flex items-center justify-between gap-gutter-sm">
                              <span className="font-title text-title-md text-on-surface">
                                {inq.first_name} {inq.last_name}
                                {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                              </span>
                              <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full">
                                {inq.service_label}
                              </span>
                            </div>
                            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                              {inq.project_details || 'Ingin berdiskusi mengenai proyek kreatif.'}
                            </p>
                            <div className="flex items-center justify-between pt-gutter-xs">
                              <span className="font-label text-label-sm text-outline tabular-nums">
                                {formatRelativeTimeId(inq.created_at)}
                              </span>
                              <a
                                href={buildWhatsAppLink(
                                  inq.whatsapp || settings.wa_number,
                                  `Halo ${inq.first_name}, terima kasih telah menghubungi ANINDITA Creative Studio terkait ${inq.service_label}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline"
                              >
                                <span>Balas WhatsApp</span>
                                <span
                                  className="material-symbols-outlined text-title-md"
                                  aria-hidden="true"
                                >
                                  arrow_forward
                                </span>
                              </a>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Service Popularity Breakdown */}
                  <section className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg h-full">
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <h2 className="font-headline text-title-lg text-on-surface">
                          Permintaan Layanan Teratas
                        </h2>
                        <span className="font-label text-label-sm text-outline uppercase">
                          Realtime
                        </span>
                      </div>

                      <div className="flex flex-col gap-gutter-md">
                        {serviceBreakdown.map((item) => (
                          <div key={item.label} className="flex flex-col gap-gutter-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-body text-body-md text-on-surface">
                                {item.label}
                              </span>
                              <span className="font-label text-label-md text-primary tabular-nums">
                                {item.percent}%
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                              <div
                                className={`h-full ${item.color} rounded-full`}
                                style={{ width: `${Math.max(4, item.percent)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-gutter-md rounded bg-gradient-to-r from-surface-container to-surface-container-high border border-outline-variant flex items-center justify-between gap-gutter-md">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-title text-title-md text-on-primary-container">
                          Kapasitas Studio Minggu Ini
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {settings.studio_capacity_note}
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-primary tabular-nums">
                        {settings.studio_capacity_percent}%
                      </span>
                    </div>
                  </section>
                </div>
              )}
            </section>
          )}

          {/* PACKAGES TAB */}
          {activeTab === 'packages' && (
            <section className="flex flex-col gap-gutter-lg">
              <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Katalog Layanan &amp; Paket Harga
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Aktifkan, edit, atau tambahkan layanan yang tampil di halaman Paket &amp;
                      Harga serta Checkout WhatsApp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewPackageModal}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add
                    </span>
                    <span>Tambah Layanan / Paket</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
                  {services.map((pkg) => (
                    <article
                      key={pkg.id}
                      className="p-gutter-lg rounded-md border border-outline-variant bg-surface-container-low flex flex-col justify-between gap-gutter-md h-full"
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-label text-label-sm text-primary uppercase">
                            {pkg.category_label} ·{' '}
                            {pkg.service_type === 'bundling' ? 'Bundling' : 'Satuan'}
                          </span>
                          <span
                            className={`font-label text-label-sm px-2 py-0.5 rounded-full ${
                              pkg.is_active
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-surface-container text-outline'
                            }`}
                          >
                            {pkg.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                        <h3 className="font-headline text-title-lg text-on-surface">{pkg.title}</h3>
                        <p className="font-headline text-headline-md text-primary tabular-nums">
                          {formatRupiah(pkg.price)}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                          {pkg.short_desc}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-sm border-t border-outline-variant">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePackage(pkg)}
                            className={`px-3 py-1.5 rounded border border-primary font-body text-label-lg ${
                              pkg.is_active
                                ? 'bg-surface text-primary hover:bg-surface-container-high'
                                : 'bg-primary text-on-primary'
                            }`}
                          >
                            {pkg.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPackageModal(pkg)}
                            className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant font-body text-label-lg hover:border-primary hover:text-primary"
                          >
                            Edit
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePackage(pkg.id)}
                          aria-label={`Hapus ${pkg.title}`}
                          className="text-outline hover:text-error p-1"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* PORTFOLIO & TESTIMONIALS TAB */}
          {activeTab === 'portfolio' && (
            <AdminPortfolioPanel
              portfolio={portfolio}
              testimonials={testimonials}
              onPortfolioChange={setPortfolio}
              onTestimonialsChange={setTestimonials}
            />
          )}

          {/* INQUIRIES TAB */}
          {activeTab === 'inquiries' && (
            <section className="flex flex-col gap-gutter-lg">
              <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Semua Pesan Formulir Kolaborasi
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Pesan masuk dari bagian &ldquo;Halo, mari berkolaborasi.&rdquo; di seluruh
                    halaman website ANINDITA.
                  </p>
                </div>

                {inquiries.length === 0 ? (
                  <p className="py-gutter-xl text-center font-body text-body-md text-outline">
                    Belum ada pesan kolaborasi masuk.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
                    {inquiries.map((inq) => (
                      <article
                        key={inq.id}
                        className="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-gutter-md h-full"
                      >
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-primary uppercase">
                              {inq.service_label}
                            </span>
                            <select
                              value={inq.status}
                              onChange={(e) =>
                                handleInquiryStatus(inq.id, e.target.value as InquiryStatus)
                              }
                              className="rounded-full px-2.5 py-0.5 font-label text-label-sm bg-surface border border-outline-variant"
                            >
                              <option value="new">Baru</option>
                              <option value="replied">Dibalas</option>
                              <option value="archived">Arsip</option>
                            </select>
                          </div>
                          <h3 className="font-title text-title-md text-on-surface">
                            {inq.first_name} {inq.last_name}
                            {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                          </h3>
                          <span className="font-label text-label-sm text-outline">{inq.email}</span>
                          <p className="font-body text-body-sm text-on-surface-variant pt-1">
                            {inq.project_details || 'Tidak ada catatan tambahan.'}
                          </p>
                        </div>

                        <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-2">
                          <a
                            href={buildWhatsAppLink(
                              inq.whatsapp || settings.wa_number,
                              `Halo ${inq.first_name}, terima kasih telah mengirim pesan kolaborasi ke ANINDITA terkait ${inq.service_label}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-body text-label-lg text-primary hover:underline"
                          >
                            <span>Hubungi {inq.whatsapp || 'WhatsApp'}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            aria-label="Hapus pesan"
                            className="text-outline hover:text-error p-1"
                          >
                            <span
                              className="material-symbols-outlined text-title-md"
                              aria-hidden="true"
                            >
                              delete
                            </span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SITE EDITOR TAB */}
          {activeTab === 'site-editor' && (
            <AdminSiteEditorPanel settings={settings} onUpdated={setSettings} />
          )}
        </main>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-outline-variant rounded-md max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-primary uppercase">
                  {selectedOrder.order_code}
                </span>
                <h3 className="font-headline text-title-lg text-on-surface">
                  Detail Pesanan Klien
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup detail pesanan"
                className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-outline">Pemesan</span>
                <span className="font-title text-title-md text-on-surface text-right">
                  {selectedOrder.customer_name} ({selectedOrder.customer_phone})
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-outline">Layanan</span>
                <span className="font-body text-body-md text-on-surface text-right">
                  {selectedOrder.service_summary}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-outline">Target Selesai</span>
                <span className="font-body text-body-sm text-on-surface">
                  {selectedOrder.deadline}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-outline">Total / DP 50%</span>
                <span className="font-title text-title-md text-primary tabular-nums">
                  {formatRupiah(selectedOrder.total)} ({formatRupiah(selectedOrder.dp_amount)})
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                <span className="font-label text-label-md text-outline uppercase">
                  Link File Google Drive
                </span>
                {selectedOrder.drive_link ? (
                  <a
                    href={selectedOrder.drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-body-sm text-primary underline break-all"
                  >
                    {selectedOrder.drive_link}
                  </a>
                ) : (
                  <span className="font-body text-body-sm text-outline">Belum dilampirkan</span>
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                <span className="font-label text-label-md text-outline uppercase">
                  Catatan Brief
                </span>
                <p className="font-body text-body-sm text-on-surface-variant bg-surface-container-low p-gutter-sm rounded border border-outline-variant">
                  {selectedOrder.brief_notes || 'Tidak ada catatan khusus.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <button
                type="button"
                onClick={() => handleDeleteOrder(selectedOrder.id)}
                className="font-body text-label-lg text-error hover:underline"
              >
                Hapus Pesanan
              </button>
              <a
                href={buildWhatsAppLink(
                  selectedOrder.customer_phone || settings.wa_number,
                  `Halo ${selectedOrder.customer_name}, kami dari tim admin ANINDITA ingin menindaklanjuti pesanan ${selectedOrder.order_code} (${selectedOrder.service_summary}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span>Follow-up via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Package Modal */}
      {showPkgModal && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSavePackage}
            className="bg-surface border border-outline-variant rounded-md max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-title-lg text-on-surface">
                {editingPkg ? 'Edit Layanan / Paket' : 'Tambah Layanan / Paket'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPkgModal(false)}
                aria-label="Tutup form paket"
                className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Nama Layanan</span>
                <input
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Contoh: Edit Video YouTube 10 Menit"
                  className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Subjudul / Tagline
                </span>
                <input
                  type="text"
                  value={pkgSubtitle}
                  onChange={(e) => setPkgSubtitle(e.target.value)}
                  placeholder="Contoh: Reels, TikTok, YouTube & Iklan"
                  className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Tipe</span>
                  <select
                    value={pkgServiceType}
                    onChange={(e) =>
                      setPkgServiceType(e.target.value as 'satuan' | 'bundling')
                    }
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                  >
                    <option value="satuan">Satuan</option>
                    <option value="bundling">Paket Bundling</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Kategori</span>
                  <select
                    value={pkgCategory}
                    onChange={(e) => {
                      const val = e.target.value as 'editing' | 'produksi' | '3d' | 'bundling';
                      setPkgCategory(val);
                      const labels = {
                        editing: 'Video & Motion',
                        produksi: 'Foto & Feed',
                        '3d': '3D Animasi',
                        bundling: 'Bundling',
                      };
                      setPkgCategoryLabel(labels[val]);
                    }}
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                  >
                    <option value="editing">Edit Video &amp; Feed</option>
                    <option value="produksi">Foto &amp; Video</option>
                    <option value="3d">3D Animasi</option>
                    <option value="bundling">Bundling</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Harga (Rp)</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={50000}
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(e.target.value)}
                    placeholder="750000"
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Estimasi</span>
                  <input
                    type="text"
                    value={pkgEstimate}
                    onChange={(e) => setPkgEstimate(e.target.value)}
                    placeholder="2–3 Hari Kerja"
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Deskripsi</span>
                <textarea
                  rows={2}
                  value={pkgShortDesc}
                  onChange={(e) => setPkgShortDesc(e.target.value)}
                  placeholder="Deskripsi singkat layanan..."
                  className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Daftar Fitur / Rincian (1 poin per baris)
                </span>
                <textarea
                  rows={3}
                  value={pkgFeaturesText}
                  onChange={(e) => setPkgFeaturesText(e.target.value)}
                  placeholder="4x Edit Video Reels / TikTok&#10;2x revisi terstruktur"
                  className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <button
                type="submit"
                disabled={pkgSaving}
                className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60"
              >
                <span>{pkgSaving ? 'Menyimpan...' : 'Simpan Paket'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
