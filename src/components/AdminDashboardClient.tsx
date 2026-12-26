'use client';

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { hasAdminTabSessionActive, logoutAdminSession } from '@/lib/admin-session';
import { SafeImage } from '@/components/SafeImage';
import { AnimatedCounter } from '@/components/motion/MotionPrimitives';
import { AdminSiteEditorPanel } from '@/components/admin/AdminSiteEditorPanel';
import { AdminPortfolioPanel } from '@/components/admin/AdminPortfolioPanel';
import { AdminMobileBottomNav } from '@/components/admin/AdminMobileBottomNav';
import { CatalogGroupSwitch } from '@/components/CatalogGroupSwitch';
import { StudioSelect } from '@/components/StudioSelect';
import {
  buildWhatsAppLink,
  formatRelativeTimeId,
  formatRupiah,
  shortenDriveLink,
} from '@/lib/format';
import {
  getCatalogGroup,
  type AdminUserProfile,
  type CatalogGroup,
  type FaqItem,
  type InquiryRecord,
  type InquiryStatus,
  type OrderRecord,
  type OrderWorkflowStage,
  type PortfolioItem,
  type ServiceCategory,
  type ServiceItem,
  type SiteSettings,
  type TestimonialItem,
} from '@/types/studio';

interface AdminDashboardClientProps {
  admin: AdminUserProfile;
  initialOrders: OrderRecord[];
  initialInquiries: InquiryRecord[];
  initialServices: ServiceItem[];
  initialPortfolio: PortfolioItem[];
  initialTestimonials: TestimonialItem[];
  initialFaqs: FaqItem[];
  initialSettings: SiteSettings;
}

type AdminTab = 'overview' | 'orders' | 'packages' | 'portfolio' | 'inquiries' | 'site-editor';

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Ringkasan Studio',
  orders: 'Pesanan Masuk',
  packages: 'Paket & Harga',
  portfolio: 'Portofolio & Testimoni',
  inquiries: 'Pesan Kolaborasi',
  'site-editor': 'Konten & Tampilan Website',
};

const TAB_SUBTITLES: Record<AdminTab, string> = {
  overview: 'Pantau ringkasan pesanan aktif, omzet, pesan baru, dan kapasitas studio secara real-time.',
  orders: 'Kelola status pengerjaan, verifikasi DP, link Google Drive, dan cetak invoice PDF.',
  packages: 'Atur daftar layanan jasa, paket bundling, sewa alat, serta sorotan promo diskon.',
  portfolio: 'Kelola karya foto/video studi kasus dan testimoni klien yang tampil di website.',
  inquiries: 'Tindak lanjuti pesan formulir kolaborasi dari calon klien secara cepat.',
  'site-editor': 'Sunting seluruh teks, foto, tautan, font, dan visibilitas halaman website utama.',
};

const WORKFLOW_STAGES: OrderWorkflowStage[] = [
  'Menunggu DP',
  'Proses Produksi',
  'Revisi',
  'Selesai',
  'Dibatalkan',
];

const WORKFLOW_STAGE_OPTIONS = WORKFLOW_STAGES.map((st) => ({ value: st, label: st }));

const INQUIRY_STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: 'new', label: 'Baru' },
  { value: 'replied', label: 'Dibalas' },
  { value: 'archived', label: 'Arsip' },
];

const PACKAGE_TYPE_OPTIONS: { value: 'satuan' | 'bundling'; label: string }[] = [
  { value: 'satuan', label: 'Satuan' },
  { value: 'bundling', label: 'Paket Bundling' },
];

const PACKAGE_CATEGORY_OPTIONS: {
  value: ServiceCategory;
  label: string;
}[] = [
    { value: 'editing', label: 'Edit Video & Feed' },
    { value: 'produksi', label: 'Foto & Video' },
    { value: '3d', label: '3D Animasi' },
    { value: 'bundling', label: 'Bundling' },
    { value: 'sewa-alat', label: 'Sewa Alat' },
  ];

const MAX_DISCOUNT_HIGHLIGHTS = 10;

function stageBadgeClass(stage: OrderWorkflowStage): string {
  if (stage === 'Selesai') return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
  if (stage === 'Proses Produksi') return 'bg-blue-50 text-blue-700 border-blue-200/90';
  if (stage === 'Revisi') return 'bg-violet-50 text-violet-700 border-violet-200/90';
  if (stage === 'Dibatalkan') return 'bg-red-50 text-red-700 border-red-200/90';
  return 'bg-amber-50 text-amber-800 border-amber-200/90';
}

export function AdminDashboardClient({
  admin,
  initialOrders,
  initialInquiries,
  initialServices,
  initialPortfolio,
  initialTestimonials,
  initialFaqs,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [sessionGate, setSessionGate] = useState<'checking' | 'verified' | 'redirecting'>('checking');
  const [leavingAdmin, setLeavingAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [tabDirection, setTabDirection] = useState<'forward' | 'backward' | 'none'>('none');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [adminProfile, setAdminProfile] = useState<AdminUserProfile>(admin);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>(initialInquiries);
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialPortfolio);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(initialTestimonials);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);

  // Admin profile & password editor modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'password'>('profile');
  const [profileName, setProfileName] = useState(admin.display_name);
  const [profileRole, setProfileRole] = useState(admin.role_title);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(admin.avatar_url);
  const [profileUploading, setProfileUploading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [resetEmailSending, setResetEmailSending] = useState(false);
  const [resetEmailCooldown, setResetEmailCooldown] = useState(0);

  // Orders & Inquiries filter + detail modal
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit package modal
  const [discountGroupTab, setDiscountGroupTab] = useState<CatalogGroup>('jasa');
  const [pkgGroupFilter, setPkgGroupFilter] = useState<'all' | CatalogGroup>('all');
  const [showPkgModal, setShowPkgModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServiceItem | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgSubtitle, setPkgSubtitle] = useState('');
  const [pkgCategoryLabel, setPkgCategoryLabel] = useState('Video & Motion');
  const [pkgCategory, setPkgCategory] = useState<ServiceCategory>('editing');
  const [pkgServiceType, setPkgServiceType] = useState<'satuan' | 'bundling'>('satuan');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgOriginalPrice, setPkgOriginalPrice] = useState('');
  const [pkgPromoBadge, setPkgPromoBadge] = useState('');
  const [pkgIsDiscountHighlight, setPkgIsDiscountHighlight] = useState(false);
  const [pkgEstimate, setPkgEstimate] = useState('2–3 Hari Kerja');
  const [pkgShortDesc, setPkgShortDesc] = useState('');
  const [pkgFeaturesText, setPkgFeaturesText] = useState('');
  const [pkgMediaUrl, setPkgMediaUrl] = useState('');
  const [pkgUploadingImg, setPkgUploadingImg] = useState(false);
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
        if (json.admin) setAdminProfile(json.admin);
        setOrders(json.orders);
        setInquiries(json.inquiries);
        setServices(json.services);
        setPortfolio(json.portfolio);
        setTestimonials(json.testimonials);
        if (Array.isArray(json.faqs)) setFaqs(json.faqs);
        setSettings(json.settings);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleOrderStageChange(orderId: string, nextStage: OrderWorkflowStage) {
    const prevOrders = orders;
    const prevSelected = selectedOrder;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, workflow_stage: nextStage, status_label: nextStage } : o
      )
    );
    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, workflow_stage: nextStage, status_label: nextStage });
    }
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_stage: nextStage }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      const json = await res.json().catch(() => null);
      if (res.ok && json?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? json.order : o)));
        if (selectedOrder?.id === orderId) setSelectedOrder(json.order);
      } else {
        setOrders(prevOrders);
        setSelectedOrder(prevSelected);
        window.alert(json?.error || 'Gagal memperbarui status pesanan.');
      }
    } catch {
      setOrders(prevOrders);
      setSelectedOrder(prevSelected);
      window.alert('Terjadi gangguan jaringan saat memperbarui status pesanan.');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    if (!window.confirm('Hapus pesanan ini dari database?')) return;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { method: 'DELETE' });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        setSelectedOrder(null);
      } else {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal menghapus pesanan.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat menghapus pesanan.');
    }
  }

  async function handleDownloadInvoice(order: OrderRecord) {
    setDownloadingInvoiceId(order.id);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/invoice`);
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal membuat PDF invoice.');
        return;
      }

      const blob = await res.blob();
      const safeCode = (order.order_code || order.id).replace(/[^a-zA-Z0-9-_]/g, '');
      const safeCustomer = (order.customer_name || 'Klien')
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32);
      const filename = `INVOICE-${safeCode}${safeCustomer ? `-${safeCustomer}` : ''}.pdf`;

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      window.alert('Terjadi gangguan jaringan saat mengunduh invoice PDF.');
    } finally {
      setDownloadingInvoiceId(null);
    }
  }

  async function handleTogglePackage(pkg: ServiceItem) {
    const prevServices = services;
    const nextActive = !pkg.is_active;
    setServices((prev) =>
      prev.map((s) => (s.id === pkg.id ? { ...s, is_active: nextActive } : s))
    );
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(pkg.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextActive }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      const json = await res.json().catch(() => null);
      if (res.ok && json?.service) {
        setServices((prev) => prev.map((s) => (s.id === pkg.id ? json.service : s)));
      } else {
        setServices(prevServices);
        window.alert(json?.error || 'Gagal memperbarui status aktif layanan.');
      }
    } catch {
      setServices(prevServices);
      window.alert('Terjadi gangguan jaringan saat memperbarui layanan.');
    }
  }

  async function handleDeletePackage(id: string) {
    if (!window.confirm('Hapus layanan/paket ini dari katalog?')) return;
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      if (res.ok) {
        setServices((prev) => prev.filter((s) => s.id !== id));
      } else {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal menghapus layanan/paket.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat menghapus layanan/paket.');
    }
  }

  async function handleToggleDiscountHighlight(pkg: ServiceItem) {
    const targetGroup = getCatalogGroup(pkg);
    const groupLabel =
      targetGroup === 'sewa-alat'
        ? 'Sewa Alat'
        : targetGroup === 'bundling'
          ? 'Paket Bundling'
          : 'Layanan Jasa';
    const currentGroupHighlights = services.filter(
      (s) => s.is_discount_highlight && s.id !== pkg.id && getCatalogGroup(s) === targetGroup
    );
    if (!pkg.is_discount_highlight && currentGroupHighlights.length >= MAX_DISCOUNT_HIGHLIGHTS) {
      window.alert(
        `Maksimal ${MAX_DISCOUNT_HIGHLIGHTS} item untuk Highlight Diskon ${groupLabel} sudah penuh. Lepas salah satu highlight di kategori ${groupLabel} terlebih dahulu.`
      );
      return;
    }

    const nextHighlight = !pkg.is_discount_highlight;
    const patch: Record<string, unknown> = { is_discount_highlight: nextHighlight };
    if (nextHighlight) {
      // Auto-suggest an original price (+25% rounded) if admin toggles highlight on a service that has no original_price yet
      if (!pkg.original_price || pkg.original_price <= pkg.price) {
        patch.original_price = Math.round((pkg.price * 1.25) / 50000) * 50000;
        if (!pkg.promo_badge) patch.promo_badge = 'DISKON 20%';
      }
    } else {
      // Clear strikethrough price and promo badge when discount is removed
      patch.original_price = null;
      patch.promo_badge = '';
    }

    try {
      const res = await fetch(`/api/services/${encodeURIComponent(pkg.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      const json = await res.json().catch(() => null);
      if (res.ok && json?.service) {
        setServices((prev) => prev.map((s) => (s.id === pkg.id ? json.service : s)));
        if (nextHighlight) {
          setDiscountGroupTab(getCatalogGroup(json.service));
        }
      } else {
        window.alert(json?.error || 'Gagal memperbarui status diskon layanan.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat memperbarui status diskon.');
    }
  }

  async function handlePkgImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPkgUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'services');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.url) {
        setPkgMediaUrl(json.url);
      } else {
        window.alert(json?.error || 'Gagal mengunggah foto layanan.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat mengunggah foto layanan.');
    } finally {
      setPkgUploadingImg(false);
      e.target.value = '';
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
    setPkgOriginalPrice('');
    setPkgPromoBadge('');
    setPkgIsDiscountHighlight(false);
    setPkgEstimate('2–3 Hari Kerja');
    setPkgShortDesc('');
    setPkgFeaturesText('');
    setPkgMediaUrl('');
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
    setPkgOriginalPrice(pkg.original_price ? String(pkg.original_price) : '');
    setPkgPromoBadge(pkg.promo_badge || '');
    setPkgIsDiscountHighlight(Boolean(pkg.is_discount_highlight));
    setPkgEstimate(pkg.estimate || '2–3 Hari Kerja');
    setPkgShortDesc(pkg.short_desc || '');
    setPkgFeaturesText((pkg.features ?? []).join('\n'));
    setPkgMediaUrl(pkg.media_url || '');
    setShowPkgModal(true);
  }

  async function handleSavePackage(e: FormEvent) {
    e.preventDefault();
    const numericPrice = Number(pkgPrice);
    if (!pkgName.trim() || !Number.isFinite(numericPrice)) return;
    const numericOriginal = pkgOriginalPrice.trim() ? Number(pkgOriginalPrice) : null;

    if (pkgIsDiscountHighlight) {
      const targetGroup = getCatalogGroup({
        service_type: pkgServiceType,
        category: pkgCategory,
        category_label: pkgCategoryLabel,
        subtitle: pkgSubtitle,
      });
      const groupLabel =
        targetGroup === 'sewa-alat'
          ? 'Sewa Alat'
          : targetGroup === 'bundling'
            ? 'Paket Bundling'
            : 'Layanan Jasa';
      const otherGroupHighlights = services.filter(
        (s) => s.is_discount_highlight && s.id !== editingPkg?.id && getCatalogGroup(s) === targetGroup
      );
      if (otherGroupHighlights.length >= MAX_DISCOUNT_HIGHLIGHTS) {
        window.alert(
          `Maksimal ${MAX_DISCOUNT_HIGHLIGHTS} item untuk Highlight Diskon ${groupLabel} sudah penuh. Lepas salah satu highlight di kategori ${groupLabel} terlebih dahulu.`
        );
        return;
      }
    }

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
            unit_label:
              pkgCategory === 'sewa-alat'
                ? '/ hari'
                : pkgServiceType === 'bundling'
                  ? '/ paket'
                  : editingPkg.unit_label === '/ hari'
                    ? '/ layanan'
                    : editingPkg.unit_label,
            price: numericPrice,
            original_price: numericOriginal && numericOriginal > 0 ? numericOriginal : null,
            promo_badge: pkgPromoBadge.trim(),
            is_discount_highlight: pkgIsDiscountHighlight,
            estimate: pkgEstimate.trim(),
            short_desc: pkgShortDesc.trim(),
            media_url: pkgMediaUrl.trim(),
            features,
          }),
        });
        const json = await res.json();
        if (res.ok && json.service) {
          setServices((prev) => prev.map((s) => (s.id === editingPkg.id ? json.service : s)));
          if (json.service.is_discount_highlight) {
            setDiscountGroupTab(getCatalogGroup(json.service));
          }
          setShowPkgModal(false);
        } else {
          window.alert(json.error || 'Gagal memperbarui layanan.');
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
            original_price: numericOriginal && numericOriginal > 0 ? numericOriginal : null,
            promo_badge: pkgPromoBadge.trim(),
            is_discount_highlight: pkgIsDiscountHighlight,
            estimate: pkgEstimate.trim(),
            short_desc: pkgShortDesc.trim(),
            media_url: pkgMediaUrl.trim(),
            features,
            is_active: true,
          }),
        });
        const json = await res.json();
        if (res.ok && json.service) {
          setServices((prev) => [json.service, ...prev]);
          if (json.service.is_discount_highlight) {
            setDiscountGroupTab(getCatalogGroup(json.service));
          }
          setShowPkgModal(false);
          setActiveTab('packages');
        } else {
          window.alert(json.error || 'Gagal menambahkan layanan.');
        }
      }
    } finally {
      setPkgSaving(false);
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    const prevInquiries = inquiries;
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    try {
      const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setInquiries(prevInquiries);
        window.alert(err?.error || 'Gagal memperbarui status pesan.');
      }
    } catch {
      setInquiries(prevInquiries);
      window.alert('Terjadi gangguan jaringan saat memperbarui status pesan.');
    }
  }

  async function handleDeleteInquiry(id: string) {
    if (!window.confirm('Hapus pesan kolaborasi ini?')) return;
    try {
      const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.status === 401) {
        window.location.assign('/admin/login');
        return;
      }
      if (res.ok) {
        setInquiries((prev) => prev.filter((i) => i.id !== id));
      } else {
        const err = await res.json().catch(() => null);
        window.alert(err?.error || 'Gagal menghapus pesan kolaborasi.');
      }
    } catch {
      window.alert('Terjadi gangguan jaringan saat menghapus pesan kolaborasi.');
    }
  }

  // Enforce strict per-tab admin login gate: opening /admin in a fresh tab or after exiting
  // always logs out any residual cookie and sends the user back to /admin/login first.
  useEffect(() => {
    if (hasAdminTabSessionActive()) {
      setSessionGate('verified');
      return;
    }

    setSessionGate('redirecting');
    void logoutAdminSession().finally(() => {
      window.location.replace('/admin/login');
    });
  }, []);

  async function handleLogout() {
    if (leavingAdmin) return;
    setLeavingAdmin(true);
    await logoutAdminSession();
    window.location.assign('/admin/login');
  }

  async function handleLeaveAdmin(destination = '/') {
    if (leavingAdmin) return;
    setLeavingAdmin(true);
    await logoutAdminSession();
    window.location.assign(destination);
  }

  useEffect(() => {
    if (resetEmailCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResetEmailCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resetEmailCooldown]);

  function openProfileModal(initialTab: 'profile' | 'password' = 'profile') {
    setProfileModalTab(initialTab);
    setProfileName(adminProfile.display_name);
    setProfileRole(adminProfile.role_title);
    setProfileAvatarUrl(adminProfile.avatar_url);
    setProfileError(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setPasswordError(null);
    setPasswordSuccess(null);
    setSidebarOpen(false);
    setShowProfileModal(true);
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword.trim()) {
      setPasswordError('Masukkan kata sandi saat ini terlebih dahulu.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('Kata sandi baru harus berbeda dari kata sandi saat ini.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'change',
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPasswordError(json.error || 'Gagal memperbarui kata sandi.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(json.message || 'Kata sandi akun admin berhasil diperbarui.');
    } catch {
      setPasswordError('Terjadi gangguan jaringan saat mengubah kata sandi.');
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleSendResetFromAdmin() {
    if (resetEmailSending || resetEmailCooldown > 0) return;
    setPasswordError(null);
    setPasswordSuccess(null);
    setResetEmailSending(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminProfile.email }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (typeof json.retry_after === 'number' && json.retry_after > 0) {
          setResetEmailCooldown(json.retry_after);
        }
        setPasswordError(json.error || 'Gagal mengirim email reset kata sandi.');
        return;
      }
      setResetEmailCooldown(30);
      setPasswordSuccess(
        `Tautan reset kata sandi telah dikirim ke ${adminProfile.email}. Periksa kotak masuk atau folder Spam Anda.`
      );
    } catch {
      setPasswordError('Terjadi gangguan jaringan saat mengirim email reset.');
    } finally {
      setResetEmailSending(false);
    }
  }

  async function handleProfileAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileUploading(true);
    setProfileError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'avatars');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        setProfileAvatarUrl(json.url);
      } else {
        setProfileError(json.error || 'Gagal mengunggah foto profil admin.');
      }
    } catch {
      setProfileError('Terjadi gangguan jaringan saat mengunggah foto profil.');
    } finally {
      setProfileUploading(false);
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    const cleanName = profileName.trim();
    const cleanRole = profileRole.trim();
    if (cleanName.length < 2) {
      setProfileError('Nama tampilan admin minimal 2 karakter.');
      return;
    }
    if (cleanRole.length < 2) {
      setProfileError('Jabatan admin minimal 2 karakter.');
      return;
    }
    setProfileSaving(true);
    setProfileError(null);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: cleanName,
          role_title: cleanRole,
          avatar_url: profileAvatarUrl.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.admin) {
        setProfileError(json.error || 'Gagal menyimpan profil admin.');
        return;
      }
      setAdminProfile(json.admin);
      setShowProfileModal(false);
      router.refresh();
    } catch {
      setProfileError('Terjadi gangguan jaringan saat menyimpan profil.');
    } finally {
      setProfileSaving(false);
    }
  }

  // Lock background body scroll on mobile when drawer or any modal is open + close on Escape
  useEffect(() => {
    const hasOverlay = sidebarOpen || Boolean(selectedOrder) || showPkgModal || showProfileModal;
    if (!hasOverlay) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedOrder) setSelectedOrder(null);
        else if (showProfileModal) setShowProfileModal(false);
        else if (showPkgModal) setShowPkgModal(false);
        else if (sidebarOpen) setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen, selectedOrder, showPkgModal, showProfileModal]);

  const navItems: {
    tab: AdminTab;
    label: string;
    shortLabel: string;
    icon: string;
    badge?: number;
    badgeTitle?: string;
  }[] = [
      { tab: 'overview', label: 'Ringkasan', shortLabel: 'Ringkas', icon: 'dashboard' },
      {
        tab: 'orders',
        label: 'Pesanan Masuk',
        shortLabel: 'Pesanan',
        icon: 'shopping_bag',
        badge: kpis.activeOrders,
        badgeTitle: `${kpis.activeOrders} pesanan belum selesai`,
      },
      { tab: 'packages', label: 'Paket & Harga', shortLabel: 'Paket', icon: 'sell' },
      { tab: 'portfolio', label: 'Portofolio', shortLabel: 'Porto', icon: 'perm_media' },
      {
        tab: 'inquiries',
        label: 'Pesan Kolaborasi',
        shortLabel: 'Pesan',
        icon: 'chat',
        badge: kpis.newInquiries,
        badgeTitle: `${kpis.newInquiries} pesan belum selesai`,
      },
      { tab: 'site-editor', label: 'Konten & Tampilan Web', shortLabel: 'Konten', icon: 'tune' },
    ];

  function selectAdminTab(nextTab: AdminTab) {
    if (nextTab !== activeTab) {
      const prevIdx = navItems.findIndex((item) => item.tab === activeTab);
      const nextIdx = navItems.findIndex((item) => item.tab === nextTab);
      if (prevIdx >= 0 && nextIdx >= 0) {
        setTabDirection(nextIdx > prevIdx ? 'forward' : 'backward');
      } else {
        setTabDirection('none');
      }
      setActiveTab(nextTab);
    }
    setSidebarOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const tabTransitionClass =
    tabDirection === 'forward'
      ? 'animate-mobile-tab-forward lg:tab-panel-enter'
      : tabDirection === 'backward'
        ? 'animate-mobile-tab-backward lg:tab-panel-enter'
        : 'tab-panel-enter';

  if (sessionGate !== 'verified') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 px-4 text-center">
        <span
          className="material-symbols-outlined text-[26px] text-primary animate-spin"
          aria-hidden="true"
        >
          progress_activity
        </span>
        <p className="font-body text-[13.5px] text-slate-500">
          {sessionGate === 'redirecting'
            ? 'Sesi admin berakhir. Mengarahkan ke halaman login...'
            : 'Memverifikasi sesi admin...'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="modal-backdrop-enter fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Persistent Fixed Admin Sidebar (stays pinned while dashboard scrolls) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:z-40 w-[82vw] max-w-[264px] lg:w-[256px] h-dvh bg-white border-r border-slate-200/90 flex flex-col justify-between overflow-y-auto transition-transform duration-300 ease-surface-enter lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col gap-5 p-4 sm:p-5">
          {/* Brand Mark */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/80">
            <button
              type="button"
              onClick={() => void handleLeaveAdmin('/')}
              disabled={leavingAdmin}
              title="Keluar admin & buka website utama"
              className="flex items-center gap-2 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded disabled:opacity-50"
            >
              <img
                src={settings.logo_url || '/images/anindita-logo-blue.png'}
                alt={settings.studio_name}
                className="h-[26px] w-auto object-contain"
              />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu admin"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Primary Admin Navigation */}
          <nav aria-label="Menu Admin ANINDITA" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.tab;
              return (
                <button
                  key={item.tab}
                  type="button"
                  aria-label={item.label}
                  onClick={() => selectAdminTab(item.tab)}
                  className={`group relative flex items-center justify-between gap-2.5 w-full px-3 py-2.5 rounded-[8px] font-body text-[13.5px] transition-colors duration-150 ${isActive
                    ? 'bg-blue-50/95 text-primary font-semibold'
                    : 'bg-transparent text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary"
                    />
                  )}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[19px] shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.shortLabel}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      key={item.badge}
                      title={item.badgeTitle}
                      aria-label={item.badgeTitle}
                      className={`min-w-[20px] h-[20px] px-1.5 rounded-full inline-flex items-center justify-center font-body text-[11px] font-semibold leading-none tabular-nums shrink-0 ${isActive
                        ? 'bg-primary text-white'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200/80'
                        }`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Studio Shortcut & Account Dock */}
        <div className="p-4 border-t border-slate-200/80 flex flex-col gap-3 bg-slate-50/60">
          <button
            type="button"
            onClick={() => void handleLeaveAdmin('/')}
            disabled={leavingAdmin}
            className="group w-full h-[38px] flex items-center justify-between gap-2 px-3 rounded-[8px] border border-slate-200/95 bg-white text-slate-700 hover:text-primary hover:border-slate-300 font-body text-[13px] font-medium transition-colors disabled:opacity-60"
          >
            <span>{leavingAdmin ? 'Mengakhiri sesi...' : 'Lihat Website Publik'}</span>
            <span
              className="material-symbols-outlined text-[16px] text-slate-400 group-hover:text-primary transition-colors"
              aria-hidden="true"
            >
              open_in_new
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => openProfileModal('profile')}
              title="Ubah foto, profil & kata sandi akun admin"
              className="group flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-[8px] p-1 -m-1 hover:bg-slate-200/50 transition-colors"
            >
              <SafeImage
                src={adminProfile.avatar_url}
                alt={adminProfile.display_name}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                fallbackIcon="person"
                fallbackLabel=""
              />
              <div className="flex flex-col min-w-0">
                <span className="font-body text-[13px] font-semibold text-slate-900 group-hover:text-primary truncate transition-colors">
                  {adminProfile.display_name}
                </span>
                <span className="font-body text-[11.5px] text-slate-500 truncate">
                  {adminProfile.role_title}
                </span>
              </div>
            </button>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => openProfileModal('password')}
                title="Ubah Kata Sandi Admin"
                aria-label="Ubah Kata Sandi Admin"
                className="w-8 h-8 rounded-[7px] text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  key
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar Admin"
                aria-label="Keluar Admin"
                className="w-8 h-8 rounded-[7px] text-slate-500 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  logout
                </span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full lg:pl-[256px]">
        {/* Top Header Bar — Clean 56px mobile bar, refined 68px desktop header */}
        <header className="fixed top-0 left-0 lg:left-[256px] right-0 z-30 h-14 sm:h-[68px] bg-white/90 backdrop-blur-md border-b border-slate-200/90 px-3.5 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-[15.5px] sm:text-[18px] font-semibold tracking-[-0.015em] text-slate-900 truncate leading-tight">
                {TAB_TITLES[activeTab]}
              </h1>
              <p className="hidden sm:block font-body text-[12.5px] text-slate-500 truncate">
                {TAB_SUBTITLES[activeTab]}
              </p>
            </div>
          </div>

          {/* Mobile Quick Actions (< sm) */}
          <div className="sm:hidden flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              title="Sinkronkan ulang data"
              aria-label="Sinkronkan ulang data"
              className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <span
                className={`material-symbols-outlined text-[19px] ${refreshing ? 'animate-spin' : ''
                  }`}
                aria-hidden="true"
              >
                refresh
              </span>
            </button>

            <button
              type="button"
              onClick={openNewPackageModal}
              title="Tambah Layanan / Paket Baru"
              aria-label="Tambah Layanan atau Paket Baru"
              className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-primary hover:bg-[#0044B8] text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                add
              </span>
            </button>

            <button
              type="button"
              onClick={() => openProfileModal('profile')}
              title={`Profil & Kata Sandi ${adminProfile.display_name}`}
              aria-label="Pengaturan Profil dan Kata Sandi Admin"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full overflow-hidden border border-slate-200 hover:border-primary transition-colors"
            >
              <SafeImage
                src={adminProfile.avatar_url}
                alt={adminProfile.display_name}
                className="w-full h-full object-cover"
                fallbackIcon="person"
                fallbackLabel=""
              />
            </button>
          </div>

          {/* Tablet & Desktop Actions (sm+) */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              title="Sinkronkan ulang data Supabase"
              aria-label="Sinkronkan ulang data Supabase"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 h-[36px] px-3 rounded-[8px] bg-white text-slate-600 border border-slate-200/95 hover:bg-slate-50 hover:text-slate-900 font-body text-[13px] font-medium transition-colors"
            >
              <span
                className={`material-symbols-outlined text-[17px] ${refreshing ? 'animate-spin' : ''
                  }`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span className="hidden md:inline">Sinkronkan</span>
            </button>

            <button
              type="button"
              onClick={openNewPackageModal}
              className="h-[36px] inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13px] font-medium px-3.5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors"
            >
              <span className="material-symbols-outlined text-[17px] shrink-0" aria-hidden="true">
                add
              </span>
              <span className="truncate">Tambah Paket</span>
            </button>
          </div>
        </header>

        {/* Main Content (offset below fixed top header & cleared above AdminMobileBottomNav on < lg) */}
        <main className="flex-1 px-3.5 pb-28 pt-[68px] sm:px-6 sm:pb-28 sm:pt-[88px] lg:pb-8 xl:px-7 xl:pt-[90px] flex flex-col gap-5 sm:gap-6 bg-[#F8FAFC] min-w-0">
          {/* OVERVIEW & ORDERS */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <section
              key={activeTab}
              className={`${tabTransitionClass} flex flex-col gap-5 sm:gap-6`}
            >
              {/* 4 Clickable Executive KPI Metric Cards */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 items-stretch">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      selectAdminTab('orders');
                    }}
                    className="group text-left bg-white border border-slate-200/90 hover:border-slate-300 rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[12.5px] font-medium text-slate-500">
                        Pesanan Aktif
                      </span>
                      <span className="w-8 h-8 shrink-0 rounded-[8px] bg-blue-50 text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          shopping_bag
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.activeOrders}
                        className="font-headline text-[24px] sm:text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums"
                      />
                      <span className="font-body text-[12px] text-slate-500 tabular-nums">
                        {orders.length} total
                      </span>
                    </div>
                  </button>

                  <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[12.5px] font-medium text-slate-500">
                        Total Omzet
                      </span>
                      <span className="w-8 h-8 shrink-0 rounded-[8px] bg-emerald-50 text-emerald-600 inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          payments
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-1.5 min-w-0">
                      <AnimatedCounter
                        value={kpis.revenue}
                        currency
                        className="font-headline text-[17px] sm:text-[22px] font-semibold tracking-tight text-slate-900 tabular-nums truncate"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('Revisi');
                      selectAdminTab('orders');
                    }}
                    className="group text-left bg-white border border-slate-200/90 hover:border-slate-300 rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[12.5px] font-medium text-slate-500">
                        Menunggu Revisi
                      </span>
                      <span className="w-8 h-8 shrink-0 rounded-[8px] bg-violet-50 text-violet-600 inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          rate_review
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.waitingReview}
                        className="font-headline text-[24px] sm:text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums"
                      />
                      <span className="font-body text-[12px] text-slate-500">
                        Tahap revisi
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectAdminTab('inquiries')}
                    className="group text-left bg-white border border-slate-200/90 hover:border-slate-300 rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-[12.5px] font-medium text-slate-500">
                        Pesan Kolaborasi
                      </span>
                      <span className="w-8 h-8 shrink-0 rounded-[8px] bg-amber-50 text-amber-600 inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          chat
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.totalInquiries}
                        className="font-headline text-[24px] sm:text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums"
                      />
                      <span className="font-body text-[12px] text-primary font-medium">
                        {kpis.newInquiries} baru
                      </span>
                    </div>
                  </button>
                </div>
              )}

              {/* Orders Table & Mobile Cards */}
              <section className="bg-white border border-slate-200/90 rounded-[12px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
                <div className="p-4 sm:p-5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-headline text-[16px] font-semibold text-slate-900">
                      Daftar Pesanan Masuk
                    </h2>
                    <p className="font-body text-[13px] text-slate-500">
                      Kelola status produksi, verifikasi DP, link Google Drive, dan cetak invoice PDF.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto">
                    <div className="relative w-full sm:w-60">
                      <span
                        className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Cari pemesan, ID, layanan..."
                        className="w-full h-[38px] pl-9 pr-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none transition-all"
                      />
                    </div>

                    <div
                      className="flex sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-[9px] bg-slate-100/90 border border-slate-200/70"
                      role="group"
                    >
                      {(['all', 'Menunggu DP', 'Proses Produksi', 'Revisi', 'Selesai'] as const).map(
                        (st) => {
                          const active = statusFilter === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatusFilter(st)}
                              className={`shrink-0 px-2.5 py-1 rounded-[6px] font-body text-[12.5px] font-medium transition-all ${active
                                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                                : 'text-slate-600 hover:text-slate-900'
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

                {/* Mobile Orders Card List (< md) — Independent Scroll Container */}
                <div
                  className={`md:hidden divide-y divide-slate-200/80 overflow-y-auto overscroll-contain studio-scroll ${activeTab === 'overview' ? 'max-h-[430px]' : 'max-h-[68dvh]'
                    }`}
                >
                  {filteredOrders.length === 0 ? (
                    <div className="p-8 text-center font-body text-[13.5px] text-slate-500">
                      Tidak ada pesanan yang cocok dengan filter saat ini.
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <article key={o.id} className="p-4 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-[11px] text-primary tabular-nums">
                              {o.order_code}
                            </span>
                            <span className="font-body text-[14.5px] font-semibold text-slate-900">
                              {o.customer_name}
                            </span>
                          </div>
                          <span className="font-headline text-[14.5px] font-semibold text-slate-900 tabular-nums shrink-0">
                            {formatRupiah(o.total)}
                          </span>
                        </div>

                        <p className="font-body text-[13px] text-slate-600 leading-relaxed">
                          {o.service_summary}
                        </p>

                        {o.drive_link && (
                          <a
                            href={o.drive_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-body text-[12.5px] font-medium text-primary hover:underline truncate"
                          >
                            <span
                              className="material-symbols-outlined text-[16px] shrink-0"
                              aria-hidden="true"
                            >
                              folder_shared
                            </span>
                            <span className="truncate">{shortenDriveLink(o.drive_link)}</span>
                          </a>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                          <StudioSelect
                            value={o.workflow_stage}
                            options={WORKFLOW_STAGE_OPTIONS}
                            ariaLabel={`Ubah status ${o.order_code}`}
                            onChange={(nextStage) => handleOrderStageChange(o.id, nextStage)}
                            menuMinWidth={172}
                            className={`flex-1 min-w-0 h-[36px] rounded-[8px] px-3 py-1 font-body text-[12.5px] font-medium border ${stageBadgeClass(
                              o.workflow_stage
                            )}`}
                          />

                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(o)}
                            disabled={downloadingInvoiceId === o.id}
                            title={`Unduh Invoice PDF ${o.order_code}`}
                            aria-label={`Unduh Invoice PDF ${o.order_code}`}
                            className="shrink-0 h-[36px] w-[36px] inline-flex items-center justify-center rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:text-primary hover:border-slate-300 transition-colors disabled:opacity-60"
                          >
                            <span
                              className={`material-symbols-outlined text-[18px] ${downloadingInvoiceId === o.id ? 'animate-spin' : ''
                                }`}
                              aria-hidden="true"
                            >
                              {downloadingInvoiceId === o.id ? 'progress_activity' : 'picture_as_pdf'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="shrink-0 h-[36px] inline-flex items-center gap-1 px-3 rounded-[8px] border border-slate-200 bg-white text-slate-700 hover:text-primary hover:border-slate-300 font-body text-[13px] font-medium transition-colors"
                          >
                            <span>Detail</span>
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>

                {/* Desktop Orders Table (md+) — Independent Scroll Container with Sticky Header */}
                <div
                  className={`hidden md:block overflow-y-auto overflow-x-auto overscroll-contain studio-scroll ${activeTab === 'overview'
                    ? 'max-h-[420px]'
                    : 'max-h-[calc(100dvh-260px)] min-h-[360px]'
                    }`}
                >
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-50 shadow-[inset_0_-1px_0_#E2E8F0]">
                      <tr>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 bg-slate-50">
                          ID &amp; Pemesan
                        </th>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 bg-slate-50">
                          Layanan / Paket
                        </th>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 bg-slate-50">
                          Google Drive
                        </th>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 bg-slate-50">
                          Total
                        </th>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 bg-slate-50">
                          Status
                        </th>
                        <th className="px-4 py-3 font-body text-[12px] font-medium text-slate-500 text-right bg-slate-50">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-10 text-center font-body text-[13.5px] text-slate-500"
                          >
                            Tidak ada pesanan yang cocok dengan filter saat ini.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="hover:bg-slate-50/80 transition-colors"
                          >
                            <td className="px-4 py-3.5 align-middle">
                              <div className="flex flex-col">
                                <span className="font-label text-[11px] text-primary tabular-nums">
                                  {o.order_code}
                                </span>
                                <span className="font-body text-[13.5px] font-semibold text-slate-900">
                                  {o.customer_name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 align-middle font-body text-[13px] text-slate-600 max-w-xs">
                              {o.service_summary}
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              {o.drive_link ? (
                                <a
                                  href={o.drive_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 font-body text-[12.5px] font-medium text-primary hover:underline"
                                >
                                  <span
                                    className="material-symbols-outlined text-[16px]"
                                    aria-hidden="true"
                                  >
                                    folder_shared
                                  </span>
                                  <span>{shortenDriveLink(o.drive_link)}</span>
                                </a>
                              ) : (
                                <span className="font-body text-[13px] text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 align-middle font-body text-[13.5px] font-semibold text-slate-900 tabular-nums">
                              {formatRupiah(o.total)}
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <StudioSelect
                                value={o.workflow_stage}
                                options={WORKFLOW_STAGE_OPTIONS}
                                ariaLabel={`Ubah status ${o.order_code}`}
                                onChange={(nextStage) => handleOrderStageChange(o.id, nextStage)}
                                menuMinWidth={172}
                                className={`h-[32px] rounded-[7px] px-2.5 py-1 font-body text-[12px] font-medium border ${stageBadgeClass(
                                  o.workflow_stage
                                )}`}
                              />
                            </td>
                            <td className="px-4 py-3.5 align-middle text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadInvoice(o)}
                                  disabled={downloadingInvoiceId === o.id}
                                  title={`Unduh Invoice PDF ${o.order_code}`}
                                  aria-label={`Unduh Invoice PDF ${o.order_code}`}
                                  className="h-[32px] w-[32px] inline-flex items-center justify-center rounded-[7px] border border-slate-200 bg-white text-slate-600 hover:text-primary hover:border-slate-300 transition-colors disabled:opacity-60"
                                >
                                  <span
                                    className={`material-symbols-outlined text-[17px] ${downloadingInvoiceId === o.id ? 'animate-spin' : ''
                                      }`}
                                    aria-hidden="true"
                                  >
                                    {downloadingInvoiceId === o.id
                                      ? 'progress_activity'
                                      : 'picture_as_pdf'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(o)}
                                  className="h-[32px] inline-flex items-center px-3 rounded-[7px] border border-slate-200 bg-white text-slate-700 hover:text-primary hover:border-slate-300 font-body text-[12.5px] font-medium transition-colors"
                                >
                                  <span>Detail</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {filteredOrders.length > 0 && (
                  <div className="px-4 sm:px-5 py-2.5 bg-slate-50/70 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-slate-500">
                    <span className="tabular-nums">
                      Menampilkan {filteredOrders.length} dari {orders.length} pesanan masuk
                    </span>
                    {activeTab === 'overview' && filteredOrders.length > 5 && (
                      <button
                        type="button"
                        onClick={() => selectAdminTab('orders')}
                        className="font-body text-[12.5px] font-medium text-primary hover:underline"
                      >
                        Lihat semua di tab Pesanan
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Two-column Bottom Section */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
                  {/* Recent Collaboration Inquiries */}
                  <section className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4 h-full min-w-0">
                    <div className="flex flex-col gap-3.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-headline text-[15.5px] font-semibold text-slate-900">
                          Pesan Kolaborasi Terbaru
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectAdminTab('inquiries')}
                          className="font-body text-[12.5px] font-medium text-primary hover:underline shrink-0"
                        >
                          Lihat Semua
                        </button>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        {inquiries.length === 0 ? (
                          <p className="py-6 text-center font-body text-[13px] text-slate-400">
                            Belum ada pesan kolaborasi masuk.
                          </p>
                        ) : (
                          inquiries.slice(0, 2).map((inq) => (
                            <article
                              key={inq.id}
                              className={`p-3.5 rounded-[10px] bg-slate-50/75 border border-slate-200/80 hover:border-slate-300 flex flex-col gap-1.5 min-w-0 transition-colors ${inq.status === 'new' ? 'border-l-[3px] border-l-primary' : ''
                                }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="font-body text-[13.5px] font-semibold text-slate-900 break-words">
                                  {inq.first_name} {inq.last_name}
                                  {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                                </span>
                                <span className="font-body text-[11.5px] text-slate-500 shrink-0">
                                  {inq.service_label}
                                </span>
                              </div>
                              <p className="font-body text-[13px] text-slate-600 line-clamp-2 break-words">
                                {inq.project_details || 'Ingin berdiskusi mengenai proyek kreatif.'}
                              </p>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                                <span className="font-body text-[11.5px] text-slate-400 tabular-nums">
                                  {formatRelativeTimeId(inq.created_at)}
                                </span>
                                <a
                                  href={buildWhatsAppLink(
                                    inq.whatsapp || settings.wa_number,
                                    `Halo ${inq.first_name}, terima kasih telah menghubungi ANINDITA Creative Studio terkait ${inq.service_label}.`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group inline-flex items-center gap-1 font-body text-[12.5px] font-medium text-primary hover:underline"
                                >
                                  <span>Balas WhatsApp</span>
                                  <span
                                    className="material-symbols-outlined text-[15px] transition-transform group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                  >
                                    arrow_forward
                                  </span>
                                </a>
                              </div>
                            </article>
                          ))
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Service Popularity Breakdown */}
                  <section className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-5 h-full min-w-0">
                    <div className="flex flex-col gap-4">
                      <h2 className="font-headline text-[15.5px] font-semibold text-slate-900">
                        Permintaan Layanan Teratas
                      </h2>

                      <div className="flex flex-col gap-3.5">
                        {serviceBreakdown.map((item, bIdx) => (
                          <div key={item.label} className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-body text-[13px] text-slate-700 min-w-0">
                                {item.label}
                              </span>
                              <span className="font-body text-[12.5px] font-semibold text-slate-900 tabular-nums shrink-0">
                                {item.percent}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${item.color} rounded-full bar-animated`}
                                style={{
                                  width: `${Math.max(4, item.percent)}%`,
                                  animationDelay: `${bIdx * 90}ms`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-body text-[13px] font-semibold text-slate-900">
                          Kapasitas Studio Minggu Ini
                        </span>
                        <span className="font-body text-[12.5px] text-slate-500">
                          {settings.studio_capacity_note}
                        </span>
                      </div>
                      <AnimatedCounter
                        value={`${settings.studio_capacity_percent}%`}
                        className="font-headline text-[20px] font-semibold text-primary tabular-nums shrink-0"
                      />
                    </div>
                  </section>
                </div>
              )}
            </section>
          )}

          {/* PACKAGES TAB */}
          {activeTab === 'packages' && (
            <section key="packages" className={`${tabTransitionClass} flex flex-col gap-gutter-lg`}>
              {/* Highlighted Discount Deals Manager — Separated by Tab (Layanan Jasa | Paket Bundling | Sewa Alat) */}
              {(() => {
                const groupDiscountDeals = services
                  .filter(
                    (s) => s.is_discount_highlight && getCatalogGroup(s) === discountGroupTab
                  )
                  .slice(0, MAX_DISCOUNT_HIGHLIGHTS);
                const emptyDiscountCopy =
                  discountGroupTab === 'sewa-alat'
                    ? 'Belum ada peralatan sewa yang disorot sebagai Highlight Diskon.'
                    : discountGroupTab === 'bundling'
                      ? 'Belum ada paket bundling yang disorot sebagai Highlight Diskon.'
                      : 'Belum ada layanan jasa yang disorot sebagai Highlight Diskon.';

                return (
                  <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <h2 className="font-headline text-[16px] font-semibold text-slate-900">
                          Highlight Harga Sedang Diskon
                        </h2>
                        <p className="font-body text-[13px] text-slate-500">
                          Dipisahkan per tab (maks. {MAX_DISCOUNT_HIGHLIGHTS} item per kategori) agar
                          promo Layanan Jasa, Paket Bundling, dan Sewa Alat tetap rapi.
                        </p>
                      </div>

                      <div className="w-full lg:w-[420px] shrink-0">
                        <CatalogGroupSwitch
                          value={discountGroupTab}
                          onChange={setDiscountGroupTab}
                          labels={{
                            jasa: settings.pages_copy.catalog_tab_jasa,
                            bundling: settings.pages_copy.catalog_tab_bundling,
                            'sewa-alat': settings.pages_copy.catalog_tab_rental,
                          }}
                          variant="card"
                          ariaLabel="Pilih kategori Highlight Harga Sedang Diskon"
                        />
                      </div>
                    </div>

                    {groupDiscountDeals.length === 0 ? (
                      <p
                        key={`empty-${discountGroupTab}`}
                        className="tab-panel-enter p-5 rounded-[10px] bg-slate-50 border border-dashed border-slate-200 font-body text-[13px] text-slate-500 text-center"
                      >
                        {emptyDiscountCopy} Klik <strong>Jadikan Diskon</strong> pada katalog di
                        bawah untuk menambahkan.
                      </p>
                    ) : (
                      <div
                        key={discountGroupTab}
                        className="tab-panel-enter grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-stretch"
                      >
                        {groupDiscountDeals.map((deal) => {
                          const hasDisc =
                            typeof deal.original_price === 'number' &&
                            deal.original_price > deal.price;
                          const pct =
                            hasDisc && deal.original_price
                              ? Math.round(
                                ((deal.original_price - deal.price) / deal.original_price) * 100
                              )
                              : 0;
                          return (
                            <article
                              key={deal.id}
                              className="p-4 rounded-[10px] bg-slate-50/60 hover:bg-white border border-slate-200/90 hover:border-slate-300 flex flex-col justify-between gap-3 h-full transition-colors"
                            >
                              <div className="flex flex-col gap-1">
                                <h3 className="font-body text-[14px] font-semibold text-slate-900">
                                  {deal.title}
                                </h3>
                                <div className="flex flex-wrap items-baseline gap-2">
                                  <span className="font-headline text-[17px] font-semibold text-primary tabular-nums">
                                    {formatRupiah(deal.price)}
                                  </span>
                                  {hasDisc && deal.original_price && (
                                    <span className="font-body text-[12.5px] text-slate-400 line-through tabular-nums">
                                      {formatRupiah(deal.original_price)}
                                    </span>
                                  )}
                                  {hasDisc && (
                                    <span className="font-body text-[12px] font-medium text-emerald-700 tabular-nums">
                                      Hemat {pct}%
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pt-2.5 border-t border-slate-200/75">
                                <button
                                  type="button"
                                  onClick={() => openEditPackageModal(deal)}
                                  className="flex-1 h-[34px] px-3 rounded-[7px] bg-primary hover:bg-[#0044B8] text-white font-body text-[12.5px] font-medium transition-colors"
                                >
                                  Edit Promo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleDiscountHighlight(deal)}
                                  className="h-[34px] px-3 rounded-[7px] border border-slate-200 bg-white text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50/50 font-body text-[12.5px] font-medium transition-colors"
                                >
                                  Lepas
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4 sm:gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-headline text-[16px] font-semibold text-slate-900">
                      Katalog Layanan Jasa &amp; Sewa Alat
                    </h2>
                    <p className="font-body text-[13px] text-slate-500">
                      Aktifkan, edit harga/diskon, atau tambahkan layanan jasa, bundling, dan sewa
                      alat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewPackageModal}
                    className="w-full sm:w-auto h-[38px] inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13px] font-medium px-3.5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      add
                    </span>
                    <span>Tambah Layanan / Alat</span>
                  </button>
                </div>

                {/* Clean 4-Segment Group Filter */}
                <div
                  role="tablist"
                  aria-label="Filter katalog berdasarkan kategori"
                  className="relative grid grid-cols-4 w-full sm:w-auto sm:self-start sm:min-w-[480px] p-1 rounded-[9px] bg-slate-100/90 border border-slate-200/75 select-none"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 grid grid-cols-4"
                  >
                    <span
                      style={{
                        transform:
                          pkgGroupFilter === 'all'
                            ? 'translate3d(0%, 0, 0)'
                            : pkgGroupFilter === 'jasa'
                              ? 'translate3d(100%, 0, 0)'
                              : pkgGroupFilter === 'bundling'
                                ? 'translate3d(200%, 0, 0)'
                                : 'translate3d(300%, 0, 0)',
                      }}
                      className="h-full w-full rounded-[7px] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                    />
                  </div>
                  {(
                    [
                      { key: 'all', label: 'Semua', shortLabel: 'Semua', count: services.length },
                      {
                        key: 'jasa',
                        label: 'Layanan Jasa',
                        shortLabel: 'Jasa',
                        count: services.filter((s) => getCatalogGroup(s) === 'jasa').length,
                      },
                      {
                        key: 'bundling',
                        label: 'Paket Bundling',
                        shortLabel: 'Bundling',
                        count: services.filter((s) => getCatalogGroup(s) === 'bundling').length,
                      },
                      {
                        key: 'sewa-alat',
                        label: 'Sewa Alat',
                        shortLabel: 'Sewa',
                        count: services.filter((s) => getCatalogGroup(s) === 'sewa-alat').length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = pkgGroupFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPkgGroupFilter(tab.key);
                          if (tab.key !== 'all') {
                            setDiscountGroupTab(tab.key);
                          }
                        }}
                        className={`relative z-10 min-h-[34px] px-1.5 sm:px-3 py-1 rounded-[7px] inline-flex items-center justify-center gap-1 font-body text-[12px] sm:text-[13px] font-medium transition-colors duration-150 ${active
                          ? 'text-slate-900 font-semibold'
                          : 'text-slate-500 hover:text-slate-900'
                          }`}
                      >
                        <span className="sm:hidden truncate">{tab.shortLabel}</span>
                        <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-stretch">
                  {services
                    .filter((pkg) =>
                      pkgGroupFilter === 'all' ? true : getCatalogGroup(pkg) === pkgGroupFilter
                    )
                    .map((pkg) => {
                      const hasDisc =
                        typeof pkg.original_price === 'number' && pkg.original_price > pkg.price;
                      return (
                        <article
                          key={pkg.id}
                          className={`p-4 rounded-[10px] border bg-white hover:border-slate-300 flex flex-col justify-between gap-4 h-full transition-colors ${pkg.is_discount_highlight
                            ? 'border-blue-300/90'
                            : 'border-slate-200/90'
                            } ${!pkg.is_active ? 'opacity-70' : ''}`}
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-body text-[15px] font-semibold text-slate-900 leading-snug">
                                {pkg.title}
                              </h3>
                              <span
                                title={pkg.is_active ? 'Tayang di website' : 'Nonaktif'}
                                className="shrink-0 mt-1 inline-flex items-center gap-1.5 font-body text-[11.5px] text-slate-500"
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${pkg.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                                    }`}
                                  aria-hidden="true"
                                />
                                <span>{pkg.is_active ? 'Aktif' : 'Nonaktif'}</span>
                              </span>
                            </div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <p className="font-headline text-[19px] font-semibold text-slate-900 tabular-nums">
                                {formatRupiah(pkg.price)}
                              </p>
                              {hasDisc && pkg.original_price && (
                                <span className="font-body text-[12.5px] text-slate-400 line-through tabular-nums">
                                  {formatRupiah(pkg.original_price)}
                                </span>
                              )}
                            </div>
                            <p className="font-body text-[13px] text-slate-500 line-clamp-2 leading-relaxed">
                              {pkg.short_desc}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditPackageModal(pkg)}
                                className="h-[32px] px-2.5 rounded-[7px] bg-primary hover:bg-[#0044B8] text-white font-body text-[12.5px] font-medium transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePackage(pkg)}
                                className="h-[32px] px-2.5 rounded-[7px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-body text-[12.5px] font-medium transition-colors"
                              >
                                {pkg.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleDiscountHighlight(pkg)}
                                className={`h-[32px] px-2.5 rounded-[7px] border font-body text-[12.5px] font-medium transition-colors ${pkg.is_discount_highlight
                                  ? 'border-blue-200 bg-blue-50 text-primary hover:bg-blue-100/70'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                  }`}
                              >
                                {pkg.is_discount_highlight ? 'Lepas Diskon' : 'Jadikan Diskon'}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeletePackage(pkg.id)}
                              aria-label={`Hapus ${pkg.title}`}
                              className="h-[32px] w-[32px] rounded-[7px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <span
                                className="material-symbols-outlined text-[18px]"
                                aria-hidden="true"
                              >
                                delete
                              </span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                </div>
              </div>
            </section>
          )}

          {/* PORTFOLIO & TESTIMONIALS TAB */}
          {activeTab === 'portfolio' && (
            <div key="portfolio" className={tabTransitionClass}>
              <AdminPortfolioPanel
                portfolio={portfolio}
                testimonials={testimonials}
                onPortfolioChange={setPortfolio}
                onTestimonialsChange={setTestimonials}
              />
            </div>
          )}

          {/* INQUIRIES TAB */}
          {activeTab === 'inquiries' && (
            <section key="inquiries" className={`${tabTransitionClass} flex flex-col gap-5`}>
              {(() => {
                const visibleInquiries = inquiries.filter(
                  (inq) => inquiryFilter === 'all' || inq.status === inquiryFilter
                );
                return (
                  <div className="bg-white border border-slate-200/90 rounded-[12px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <h2 className="font-headline text-[16px] font-semibold text-slate-900">
                          Semua Pesan Formulir Kolaborasi
                        </h2>
                        <p className="font-body text-[13px] text-slate-500">
                          Pesan masuk dari bagian &ldquo;Halo, mari berkolaborasi.&rdquo; di seluruh
                          halaman website.
                        </p>
                      </div>

                      <div
                        className="flex items-center gap-1 p-1 rounded-[9px] bg-slate-100/90 border border-slate-200/70 self-start"
                        role="group"
                      >
                        {(
                          [
                            { key: 'all', label: 'Semua' },
                            { key: 'new', label: 'Baru' },
                            { key: 'replied', label: 'Dibalas' },
                            { key: 'archived', label: 'Arsip' },
                          ] as const
                        ).map((opt) => {
                          const active = inquiryFilter === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => setInquiryFilter(opt.key)}
                              className={`px-2.5 py-1 rounded-[6px] font-body text-[12.5px] font-medium transition-all ${active
                                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                                : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {visibleInquiries.length === 0 ? (
                      <p className="py-10 text-center font-body text-[13.5px] text-slate-500">
                        {inquiries.length === 0
                          ? 'Belum ada pesan kolaborasi masuk.'
                          : 'Tidak ada pesan pada kategori status ini.'}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-stretch">
                        {visibleInquiries.map((inq) => (
                          <article
                            key={inq.id}
                            className={`p-4 rounded-[10px] bg-white border border-slate-200/90 hover:border-slate-300 flex flex-col justify-between gap-4 h-full min-w-0 transition-colors ${inq.status === 'new' ? 'border-l-[3px] border-l-primary' : ''
                              }`}
                          >
                            <div className="flex flex-col gap-1.5 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-body text-[12px] font-medium text-slate-500">
                                  {inq.service_label}
                                </span>
                                <StudioSelect
                                  value={inq.status}
                                  options={INQUIRY_STATUS_OPTIONS}
                                  ariaLabel={`Ubah status pesan ${inq.first_name}`}
                                  align="right"
                                  menuMinWidth={136}
                                  onChange={(nextStatus) => handleInquiryStatus(inq.id, nextStatus)}
                                  className={`h-[30px] rounded-[7px] px-2.5 py-0.5 font-body text-[12px] font-medium border ${inq.status === 'new'
                                    ? 'bg-blue-50 text-primary border-blue-200/90'
                                    : inq.status === 'replied'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                />
                              </div>
                              <h3 className="font-body text-[14.5px] font-semibold text-slate-900 break-words pt-0.5">
                                {inq.first_name} {inq.last_name}
                                {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                              </h3>
                              <span className="font-body text-[12px] text-slate-500 break-all">
                                {inq.email}
                              </span>
                              <p className="font-body text-[13px] text-slate-600 pt-1 break-words leading-relaxed">
                                {inq.project_details || 'Tidak ada catatan tambahan.'}
                              </p>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                              <a
                                href={buildWhatsAppLink(
                                  inq.whatsapp || settings.wa_number,
                                  `Halo ${inq.first_name}, terima kasih telah mengirim pesan kolaborasi ke ANINDITA terkait ${inq.service_label}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-body text-[13px] font-medium text-primary hover:underline truncate min-w-0"
                              >
                                <span className="truncate">
                                  Hubungi {inq.whatsapp || 'WhatsApp'}
                                </span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                aria-label="Hapus pesan"
                                className="h-[32px] w-[32px] rounded-[7px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                              >
                                <span
                                  className="material-symbols-outlined text-[18px]"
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
                );
              })()}
            </section>
          )}

          {/* SITE EDITOR TAB */}
          {activeTab === 'site-editor' && (
            <div key="site-editor" className={tabTransitionClass}>
              <AdminSiteEditorPanel
                settings={settings}
                services={services}
                orders={orders}
                testimonials={testimonials}
                faqs={faqs}
                onFaqsChange={setFaqs}
                onUpdated={setSettings}
              />
            </div>
          )}
        </main>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card-enter bg-white border border-slate-200/95 rounded-[14px] max-w-lg w-full p-5 sm:p-6 flex flex-col gap-5 max-h-[90dvh] overflow-y-auto shadow-[0_24px_60px_-16px_rgba(15,23,42,0.24)]">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-label text-[11.5px] text-primary tabular-nums">
                  {selectedOrder.order_code}
                </span>
                <h3 className="font-headline text-[18px] font-semibold text-slate-900">
                  Detail Pesanan Klien
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup detail pesanan"
                className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-[9px] bg-slate-50 border border-slate-200/75 flex flex-col gap-0.5">
                <span className="font-body text-[11.5px] text-slate-500">Pemesan</span>
                <span className="font-body text-[13.5px] font-semibold text-slate-900 break-words">
                  {selectedOrder.customer_name}
                </span>
                <span className="font-body text-[12px] text-slate-500">
                  {selectedOrder.customer_phone}
                </span>
              </div>
              <div className="p-3 rounded-[9px] bg-slate-50 border border-slate-200/75 flex flex-col gap-0.5">
                <span className="font-body text-[11.5px] text-slate-500">
                  Total / DP {settings.pages_copy.checkout_dp_percent ?? 50}%
                </span>
                <span className="font-headline text-[16px] font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(selectedOrder.total)}
                </span>
                <span className="font-body text-[12px] text-primary tabular-nums">
                  DP {formatRupiah(selectedOrder.dp_amount)}
                </span>
              </div>
              <div className="sm:col-span-2 p-3 rounded-[9px] bg-slate-50 border border-slate-200/75 flex flex-col gap-0.5">
                <span className="font-body text-[11.5px] text-slate-500">Layanan &amp; Target</span>
                <span className="font-body text-[13.5px] font-medium text-slate-900 break-words">
                  {selectedOrder.service_summary}
                </span>
                <span className="font-body text-[12px] text-slate-500">
                  Target selesai: {selectedOrder.deadline}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-body text-[12.5px] font-medium text-slate-700">
                  Link File Google Drive
                </span>
                {selectedOrder.drive_link ? (
                  <a
                    href={selectedOrder.drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-[13px] text-primary hover:underline break-all"
                  >
                    {selectedOrder.drive_link}
                  </a>
                ) : (
                  <span className="font-body text-[13px] text-slate-400">Belum dilampirkan</span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-body text-[12.5px] font-medium text-slate-700">
                  Catatan Brief
                </span>
                <p className="font-body text-[13px] text-slate-700 bg-slate-50 p-3 rounded-[8px] border border-slate-200/80 break-words leading-relaxed">
                  {selectedOrder.brief_notes || 'Tidak ada catatan khusus.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-4 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => handleDeleteOrder(selectedOrder.id)}
                className="h-[38px] sm:h-auto inline-flex items-center justify-center font-body text-[13px] font-medium text-red-600 hover:underline"
              >
                Hapus Pesanan
              </button>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={downloadingInvoiceId === selectedOrder.id}
                  onClick={() => handleDownloadInvoice(selectedOrder)}
                  className="h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-white text-slate-700 hover:text-primary hover:border-slate-300 font-body text-[13px] font-medium px-3.5 rounded-[8px] border border-slate-200/95 transition-colors disabled:opacity-60"
                >
                  <span
                    className={`material-symbols-outlined text-[17px] ${downloadingInvoiceId === selectedOrder.id ? 'animate-spin' : ''
                      }`}
                    aria-hidden="true"
                  >
                    {downloadingInvoiceId === selectedOrder.id
                      ? 'progress_activity'
                      : 'picture_as_pdf'}
                  </span>
                  <span>
                    {downloadingInvoiceId === selectedOrder.id
                      ? 'Membuat PDF...'
                      : 'Cetak Invoice'}
                  </span>
                </button>
                <a
                  href={buildWhatsAppLink(
                    selectedOrder.customer_phone || settings.wa_number,
                    `Halo ${selectedOrder.customer_name}, kami dari tim admin ANINDITA ingin menindaklanjuti pesanan ${selectedOrder.order_code} (${selectedOrder.service_summary}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-[#0044B8] text-white font-body text-[13px] font-medium px-4 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    chat
                  </span>
                  <span>Follow-up WA</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Package Modal */}
      {showPkgModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPkgModal(false);
          }}
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSavePackage}
            className="modal-card-enter bg-white border border-slate-200/95 rounded-[14px] max-w-lg w-full p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto shadow-[0_24px_60px_-16px_rgba(15,23,42,0.24)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
              <h3 className="font-headline text-[18px] font-semibold text-slate-900">
                {editingPkg ? 'Edit Layanan / Paket' : 'Tambah Layanan / Paket'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPkgModal(false)}
                aria-label="Tutup form paket"
                className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">
                  Foto Layanan (Tampil di Highlight Diskon)
                </span>
                {pkgMediaUrl && (
                  <div className="aspect-[4/3] w-full rounded-[8px] overflow-hidden border border-slate-200 bg-slate-50 mb-1">
                    <SafeImage
                      src={pkgMediaUrl}
                      alt={pkgName || 'Preview Foto Layanan'}
                      className="w-full h-full object-cover"
                      fallbackIcon="perm_media"
                    />
                  </div>
                )}
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={pkgMediaUrl}
                    onChange={(e) => setPkgMediaUrl(e.target.value)}
                    placeholder="https://... atau klik Unggah"
                    className="flex-1 min-w-0 w-full h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                  <label className="shrink-0 h-[40px] inline-flex items-center px-3.5 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-body text-[13px] font-medium cursor-pointer transition-colors">
                    {pkgUploadingImg ? '...' : 'Unggah'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={pkgUploadingImg}
                      onChange={handlePkgImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">
                  Nama Layanan
                </span>
                <input
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Contoh: Edit Video YouTube 10 Menit"
                  className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">
                  Subjudul / Tagline
                </span>
                <input
                  type="text"
                  value={pkgSubtitle}
                  onChange={(e) => setPkgSubtitle(e.target.value)}
                  placeholder="Contoh: Reels, TikTok, YouTube & Iklan"
                  className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">Tipe</span>
                  <StudioSelect
                    value={pkgServiceType}
                    options={PACKAGE_TYPE_OPTIONS}
                    ariaLabel="Tipe layanan"
                    onChange={(val) => {
                      setPkgServiceType(val);
                      if (val === 'bundling') {
                        setPkgCategory('bundling');
                        setPkgCategoryLabel('Bundling');
                      } else if (pkgCategory === 'bundling') {
                        setPkgCategory('editing');
                        setPkgCategoryLabel('Video & Motion');
                      }
                    }}
                    className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">Kategori</span>
                  <StudioSelect
                    value={pkgCategory}
                    options={PACKAGE_CATEGORY_OPTIONS}
                    ariaLabel="Kategori layanan"
                    onChange={(val) => {
                      setPkgCategory(val);
                      const labels: Record<ServiceCategory, string> = {
                        editing: 'Video & Motion',
                        produksi: 'Foto & Feed',
                        '3d': '3D Animasi',
                        bundling: 'Bundling',
                        'sewa-alat': 'Sewa Alat',
                      };
                      setPkgCategoryLabel(labels[val]);
                      if (val === 'bundling') {
                        setPkgServiceType('bundling');
                      } else if (pkgServiceType === 'bundling') {
                        setPkgServiceType('satuan');
                      }
                      if (val === 'sewa-alat' && pkgEstimate === '2–3 Hari Kerja') {
                        setPkgEstimate('1 Hari');
                      }
                    }}
                    className="w-full min-w-0 h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Harga Jual / Promo (Rp)
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(e.target.value)}
                    placeholder="750000"
                    className="h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 tabular-nums focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Harga Normal / Coret (Opsional)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={pkgOriginalPrice}
                    onChange={(e) => setPkgOriginalPrice(e.target.value)}
                    placeholder="Kosongkan jika tidak diskon"
                    className="h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 tabular-nums focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>
              </div>

              {/* Discount Promo Settings Box */}
              <div className="p-3.5 rounded-[9px] bg-slate-50 border border-slate-200/90 flex flex-col gap-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pkgIsDiscountHighlight}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setPkgIsDiscountHighlight(checked);
                      if (!checked) {
                        setPkgOriginalPrice('');
                        setPkgPromoBadge('');
                      }
                    }}
                    className="mt-0.5 rounded text-primary border-slate-300 focus:ring-primary"
                  />
                  <span className="font-body text-[13px] text-slate-700 leading-snug">
                    Tampilkan di <strong>Highlight Harga Sedang Diskon</strong> (maks.{' '}
                    {MAX_DISCOUNT_HIGHLIGHTS} item per kategori)
                  </span>
                </label>

                {Number(pkgOriginalPrice) > Number(pkgPrice) && Number(pkgPrice) >= 0 && (
                  <p className="font-body text-[12px] font-medium text-emerald-700">
                    Pratinjau hemat: {formatRupiah(Number(pkgOriginalPrice) - Number(pkgPrice))} (
                    {Math.round(
                      ((Number(pkgOriginalPrice) - Number(pkgPrice)) /
                        Number(pkgOriginalPrice)) *
                      100
                    )}
                    %)
                  </p>
                )}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">Estimasi</span>
                <input
                  type="text"
                  value={pkgEstimate}
                  onChange={(e) => setPkgEstimate(e.target.value)}
                  placeholder="2–3 Hari Kerja"
                  className="h-[40px] px-3 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">Deskripsi</span>
                <textarea
                  rows={2}
                  value={pkgShortDesc}
                  onChange={(e) => setPkgShortDesc(e.target.value)}
                  placeholder="Deskripsi singkat layanan..."
                  className="px-3 py-2 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-medium text-slate-700">
                  Daftar Fitur / Rincian (1 poin per baris)
                </span>
                <textarea
                  rows={3}
                  value={pkgFeaturesText}
                  onChange={(e) => setPkgFeaturesText(e.target.value)}
                  placeholder="4x Edit Video Reels / TikTok&#10;2x revisi terstruktur"
                  className="px-3 py-2 bg-white border border-slate-300/90 rounded-[8px] font-body text-[13.5px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3.5 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => setShowPkgModal(false)}
                className="h-[40px] px-4 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 text-slate-700 font-body text-[13.5px] font-medium transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pkgSaving}
                className="h-[40px] inline-flex items-center justify-center bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13.5px] font-medium px-5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors disabled:opacity-60"
              >
                <span>{pkgSaving ? 'Menyimpan...' : 'Simpan Paket'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Account Settings Modal: Profil & Foto | Ubah Kata Sandi */}
      {showProfileModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card-enter bg-white border border-slate-200/95 rounded-[14px] max-w-md w-full p-5 sm:p-6 flex flex-col gap-5 max-h-[90dvh] overflow-y-auto shadow-[0_24px_60px_-16px_rgba(15,23,42,0.24)]">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
              <div className="flex flex-col gap-0.5 min-w-0">
                <h3 className="font-headline text-[18px] font-semibold text-slate-900 leading-snug">
                  Pengaturan Akun Admin
                </h3>
                <span className="font-body text-[12.5px] text-slate-500 truncate">
                  {adminProfile.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                aria-label="Tutup pengaturan akun admin"
                className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {/* Clean 2-Tab Segmented Switcher */}
            <div
              role="tablist"
              aria-label="Pilih tab pengaturan akun admin"
              className="relative grid grid-cols-2 p-1 rounded-[9px] bg-slate-100/90 border border-slate-200/75 select-none"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-1 grid grid-cols-2">
                <span
                  style={{
                    transform:
                      profileModalTab === 'profile'
                        ? 'translate3d(0%, 0, 0)'
                        : 'translate3d(100%, 0, 0)',
                  }}
                  className="h-full w-full rounded-[7px] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                />
              </div>
              <button
                type="button"
                role="tab"
                aria-selected={profileModalTab === 'profile'}
                onClick={() => {
                  setProfileModalTab('profile');
                  setProfileError(null);
                }}
                className={`relative z-10 min-h-[34px] px-3 py-1 rounded-[7px] inline-flex items-center justify-center gap-1.5 font-body text-[13px] font-medium transition-colors ${profileModalTab === 'profile'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <span>Profil &amp; Foto</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={profileModalTab === 'password'}
                onClick={() => {
                  setProfileModalTab('password');
                  setPasswordError(null);
                  setPasswordSuccess(null);
                }}
                className={`relative z-10 min-h-[34px] px-3 py-1 rounded-[7px] inline-flex items-center justify-center gap-1.5 font-body text-[13px] font-medium transition-colors ${profileModalTab === 'password'
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <span>Ubah Kata Sandi</span>
              </button>
            </div>

            {profileModalTab === 'profile' ? (
              <form
                key="tab-profile"
                onSubmit={handleSaveProfile}
                className="tab-panel-enter flex flex-col gap-4"
              >
                {/* Foto Profil Admin Upload Block */}
                <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200/80 flex flex-col gap-3">
                  <span className="font-body text-[12.5px] font-medium text-slate-700">
                    Foto Profil Akun Admin
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <SafeImage
                      src={profileAvatarUrl}
                      alt={profileName || 'Foto Profil Admin'}
                      className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
                      fallbackIcon="person"
                      fallbackLabel=""
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="h-[34px] inline-flex items-center gap-1.5 px-3 rounded-[7px] border border-slate-200/95 bg-white hover:bg-slate-100/70 text-slate-700 font-body text-[12.5px] font-medium cursor-pointer transition-colors">
                          <span
                            className={`material-symbols-outlined text-[16px] ${profileUploading ? 'animate-spin' : ''
                              }`}
                            aria-hidden="true"
                          >
                            {profileUploading ? 'progress_activity' : 'photo_camera'}
                          </span>
                          <span>{profileUploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={profileUploading}
                            onChange={handleProfileAvatarUpload}
                            className="hidden"
                          />
                        </label>
                        {profileAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setProfileAvatarUrl('')}
                            className="h-[34px] px-3 rounded-[7px] border border-slate-200 bg-white text-[12.5px] font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={profileAvatarUrl}
                        onChange={(e) => setProfileAvatarUrl(e.target.value)}
                        placeholder="Atau tempel URL foto profil (https://...)"
                        className="w-full min-w-0 h-[36px] px-3 bg-white border border-slate-300/90 rounded-[7px] font-body text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Nama Tampilan
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Nama Admin"
                    className="w-full min-w-0 h-[42px] px-3.5 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[13px] font-medium text-slate-700">
                    Jabatan
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileRole}
                    onChange={(e) => setProfileRole(e.target.value)}
                    placeholder="Studio Manager"
                    className="w-full min-w-0 h-[42px] px-3.5 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                  />
                </label>

                {profileError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-[8px] bg-red-50 border border-red-200 text-red-700 font-body text-[13px]"
                  >
                    {profileError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="h-[40px] px-4 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 text-slate-700 font-body text-[13.5px] font-medium transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving || profileUploading}
                    className="h-[40px] inline-flex items-center justify-center bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13.5px] font-medium px-5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors disabled:opacity-60"
                  >
                    <span>{profileSaving ? 'Menyimpan...' : 'Simpan Profil'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <form
                key="tab-password"
                onSubmit={handleChangePassword}
                noValidate
                className="tab-panel-enter flex flex-col gap-4"
              >
                {passwordError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-[8px] bg-red-50 border border-red-200 text-red-700 font-body text-[13px] flex items-start gap-2"
                  >
                    <span
                      className="material-symbols-outlined text-[17px] shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      error
                    </span>
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordSuccess && (
                  <div
                    role="status"
                    className="px-3.5 py-2.5 rounded-[8px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-body text-[13px] flex items-start gap-2"
                  >
                    <span
                      className="material-symbols-outlined text-[17px] text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                {/* Kata Sandi Saat Ini */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="admin-current-pw"
                      className="font-body text-[13px] font-medium text-slate-700"
                    >
                      Kata Sandi Saat Ini
                    </label>
                    <button
                      type="button"
                      disabled={resetEmailSending || resetEmailCooldown > 0}
                      onClick={handleSendResetFromAdmin}
                      className="font-body text-[12.5px] font-medium text-primary hover:text-[#003EA8] transition-colors disabled:opacity-50"
                    >
                      {resetEmailSending
                        ? 'Mengirim...'
                        : resetEmailCooldown > 0
                          ? `Kirim ulang (${resetEmailCooldown}d)`
                          : 'Lupa kata sandi?'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-current-pw"
                      type={showCurrentPw ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                      }}
                      placeholder="Masukkan kata sandi saat ini"
                      className="w-full h-[42px] pl-3.5 pr-10 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((p) => !p)}
                      aria-label={showCurrentPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showCurrentPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Kata Sandi Baru */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-new-pw"
                    className="font-body text-[13px] font-medium text-slate-700"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="admin-new-pw"
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                      }}
                      placeholder="Minimal 8 karakter"
                      className="w-full h-[42px] pl-3.5 pr-10 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((p) => !p)}
                      aria-label={showNewPw ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showNewPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  {newPassword && (
                    <div className="flex flex-col gap-1 pt-0.5">
                      <div className="grid grid-cols-3 gap-1.5 h-[3px]">
                        {(() => {
                          let pts = 0;
                          if (newPassword.length >= 8) pts += 1;
                          if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) pts += 1;
                          if (/\d/.test(newPassword)) pts += 1;
                          if (/[^A-Za-z0-9]/.test(newPassword) || newPassword.length >= 12) pts += 1;
                          const lvl = newPassword.length < 8 || pts <= 1 ? 1 : pts <= 2 ? 2 : 3;
                          const cls =
                            lvl === 1 ? 'bg-red-500' : lvl === 2 ? 'bg-amber-500' : 'bg-emerald-500';
                          return [1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={`rounded-full transition-colors ${lvl >= step ? cls : 'bg-slate-200'
                                }`}
                            />
                          ));
                        })()}
                      </div>
                      <span className="font-body text-[11.5px] text-slate-500">
                        Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                      </span>
                    </div>
                  )}
                </div>

                {/* Konfirmasi Kata Sandi Baru */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-confirm-pw"
                    className="font-body text-[13px] font-medium text-slate-700"
                  >
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="admin-confirm-pw"
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                      }}
                      placeholder="Ketik ulang kata sandi baru"
                      className="w-full h-[42px] pl-3.5 pr-10 bg-white border border-slate-300/90 rounded-[8px] font-body text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-[3px] focus:ring-primary/12 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((p) => !p)}
                      aria-label={showConfirmPw ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-700 inline-flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showConfirmPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="h-[40px] px-4 rounded-[8px] border border-slate-200/95 bg-white hover:bg-slate-50 text-slate-700 font-body text-[13.5px] font-medium transition-colors"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="h-[40px] inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-[#0044B8] active:bg-[#003999] text-white font-body text-[13.5px] font-medium px-5 rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors disabled:opacity-60"
                  >
                    {passwordSaving && (
                      <span
                        className="material-symbols-outlined text-[17px] animate-spin"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                    )}
                    <span>{passwordSaving ? 'Menyimpan...' : 'Ubah Kata Sandi'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Mobile & Tablet (< lg) Curved-Notch White Bottom Navigation Bar */}
      <AdminMobileBottomNav
        items={navItems}
        activeTab={activeTab}
        onSelectTab={selectAdminTab}
      />
    </div>
  );
}
