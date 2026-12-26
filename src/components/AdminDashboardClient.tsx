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

  // Orders filter & detail modal
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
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
      <div className="min-h-screen bg-surface-container-low flex flex-col items-center justify-center gap-3 px-4 text-center">
        <span
          className="material-symbols-outlined text-[30px] text-primary animate-spin"
          aria-hidden="true"
        >
          progress_activity
        </span>
        <p className="font-body text-body-sm text-on-surface-variant">
          {sessionGate === 'redirecting'
            ? 'Sesi admin berakhir. Mengarahkan ke halaman login...'
            : 'Memverifikasi sesi admin...'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-container-low text-on-surface">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="modal-backdrop-enter fixed inset-0 bg-on-surface/40 backdrop-blur-[2px] z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Persistent Fixed Admin Sidebar (stays pinned while dashboard scrolls) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:z-40 w-[85vw] max-w-72 lg:w-72 h-dvh bg-surface border-r border-outline-variant flex flex-col justify-between overflow-y-auto transition-transform duration-300 ease-surface-enter lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col gap-gutter-lg p-5 sm:p-gutter-lg">
          {/* Brand Mark & Admin Badge */}
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
            <button
              type="button"
              onClick={() => void handleLeaveAdmin('/')}
              disabled={leavingAdmin}
              title="Keluar admin & buka website utama"
              className="flex items-center gap-gutter-sm transition-transform duration-200 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded disabled:opacity-60"
            >
              <img
                src={settings.logo_url || '/images/anindita-logo-blue.png'}
                alt={settings.studio_name}
                className="h-7 w-auto object-contain"
              />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu admin"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded bg-surface-container text-on-surface border border-outline-variant active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Primary Admin Navigation */}
          <nav aria-label="Menu Admin ANINDITA" className="flex flex-col gap-gutter-xs">
            {navItems.map((item, idx) => {
              const isActive = activeTab === item.tab;
              return (
                <button
                  key={item.tab}
                  type="button"
                  aria-label={item.label}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  onClick={() => selectAdminTab(item.tab)}
                  className={`animate-hero-up group flex items-center justify-between gap-gutter-sm w-full px-gutter-md py-3 rounded font-body text-label-lg transition-all duration-200 active:scale-[0.98] ${isActive
                    ? 'bg-primary text-on-primary shadow-[0_10px_22px_-12px_rgba(0,83,219,0.6)]'
                    : 'bg-surface text-on-surface-variant hover:bg-surface-container hover:translate-x-1 hover:text-primary'
                    }`}
                >
                  <span className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:scale-110"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span>{item.shortLabel}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      key={item.badge}
                      title={item.badgeTitle}
                      aria-label={item.badgeTitle}
                      className={`animate-badge-pop min-w-[22px] h-[22px] px-1.5 rounded-full inline-flex items-center justify-center font-label text-[11px] font-semibold leading-none tabular-nums shrink-0 transition-colors ${isActive
                        ? 'bg-surface text-primary shadow-sm'
                        : 'bg-primary text-on-primary shadow-[0_4px_10px_-3px_rgba(0,83,219,0.5)]'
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

        {/* Bottom Studio Shortcut & Profile */}
        <div className="p-gutter-lg border-t border-outline-variant flex flex-col gap-gutter-md bg-gradient-to-b from-surface to-surface-container">
          <button
            type="button"
            onClick={() => void handleLeaveAdmin('/')}
            disabled={leavingAdmin}
            className="group btn-motion w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded border border-outline-variant bg-surface text-primary font-body text-label-lg hover:border-primary hover:bg-surface-container-low disabled:opacity-60"
          >
            <span>{leavingAdmin ? 'Mengakhiri Sesi...' : 'Lihat Website Publik'}</span>
            <span
              className="material-symbols-outlined text-title-md arrow-nudge"
              aria-hidden="true"
            >
              open_in_new
            </span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openProfileModal('profile')}
              title="Ubah foto, profil & kata sandi akun admin"
              className="group flex items-center gap-gutter-sm min-w-0 text-left rounded p-1 -m-1 hover:bg-surface-container-high/60 transition-colors"
            >
              <div className="relative shrink-0">
                <SafeImage
                  src={adminProfile.avatar_url}
                  alt={adminProfile.display_name}
                  className="w-10 h-10 rounded-full object-cover border border-outline-variant group-hover:border-primary transition-transform duration-200 group-hover:scale-105"
                  fallbackIcon="person"
                  fallbackLabel=""
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-on-primary inline-flex items-center justify-center border border-surface"
                >
                  <span className="material-symbols-outlined text-[11px]">photo_camera</span>
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface group-hover:text-primary truncate transition-colors">
                  {adminProfile.display_name}
                </span>
                <span className="font-body text-xs text-outline truncate">
                  {adminProfile.role_title}
                </span>
              </div>
            </button>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => openProfileModal('password')}
                title="Ubah Kata Sandi Admin"
                aria-label="Ubah Kata Sandi Admin"
                className="w-8 h-8 rounded border border-outline-variant bg-surface text-outline hover:text-primary hover:border-primary inline-flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  key
                </span>
              </button>
              <button
                type="button"
                onClick={() => openProfileModal('profile')}
                title="Edit Profil & Foto Admin"
                aria-label="Edit Profil & Foto Admin"
                className="w-8 h-8 rounded border border-outline-variant bg-surface text-outline hover:text-primary hover:border-primary inline-flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  edit
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar Admin"
                aria-label="Keluar Admin"
                className="w-8 h-8 rounded border border-outline-variant bg-surface text-outline hover:text-error hover:border-error inline-flex items-center justify-center shrink-0 transition-all duration-200 active:scale-95"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  logout
                </span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full lg:pl-72">
        {/* Top Header Bar — Sleek single-row 56px mobile bar, full 76px desktop header */}
        <header className="fixed top-0 left-0 lg:left-72 right-0 z-30 h-14 sm:h-[76px] bg-surface/95 backdrop-blur-md border-b border-outline-variant px-3 sm:px-gutter-lg flex items-center justify-between gap-2 sm:gap-gutter-md shadow-[0_8px_24px_-20px_rgba(0,83,219,0.22)]">
          <div className="flex items-center gap-2 sm:gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden shrink-0 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px] sm:text-title-lg" aria-hidden="true">
                menu
              </span>
            </button>
            <div key={activeTab} className="animate-hero-down flex flex-col min-w-0">
              <h1 className="font-headline text-[15px] leading-snug sm:text-headline-md text-on-surface truncate">
                {TAB_TITLES[activeTab]}
              </h1>
              <p className="hidden sm:block font-body text-body-sm text-on-surface-variant">
                Pantau pesanan masuk, brief Google Drive, dan performa layanan ANINDITA secara
                langsung dari Supabase.
              </p>
            </div>
          </div>

          {/* Mobile Quick Actions (< sm): compact single-row tools */}
          <div className="sm:hidden flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              title="Sinkronkan ulang data Supabase"
              aria-label="Sinkronkan ulang data Supabase"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-all duration-200 active:scale-95"
            >
              <span
                className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${refreshing ? 'animate-spin' : ''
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
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-primary text-on-primary border border-primary hover:bg-primary-container hover:text-on-primary-container active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add
              </span>
            </button>

            <button
              type="button"
              onClick={() => openProfileModal('profile')}
              title={`Profil & Kata Sandi ${adminProfile.display_name}`}
              aria-label="Pengaturan Profil dan Kata Sandi Admin"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full overflow-hidden border border-outline-variant hover:border-primary active:scale-95 transition-all"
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

          {/* Tablet & Desktop Actions (sm+) — untouched */}
          <div className="hidden sm:flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              title="Sinkronkan ulang data Supabase"
              aria-label="Sinkronkan ulang data Supabase"
              className="group shrink-0 inline-flex items-center justify-center w-10 h-10 rounded bg-surface text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-all duration-200 active:scale-95"
            >
              <span
                className={`material-symbols-outlined text-title-md transition-transform duration-300 ${refreshing ? 'animate-spin' : 'group-hover:rotate-180'
                  }`}
                aria-hidden="true"
              >
                refresh
              </span>
            </button>

            <button
              type="button"
              onClick={openNewPackageModal}
              className="btn-motion btn-auto-sheen min-h-[40px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container truncate"
            >
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                add
              </span>
              <span className="truncate">Tambah Paket</span>
            </button>
          </div>
        </header>

        {/* Main Content (offset below fixed top header & cleared above AdminMobileBottomNav on < lg) */}
        <main className="flex-1 px-3.5 pb-28 pt-[70px] sm:px-gutter-lg sm:pb-28 sm:pt-[92px] lg:pb-gutter-lg xl:px-gutter-xl xl:pb-gutter-xl xl:pt-[100px] flex flex-col gap-5 sm:gap-gutter-xl bg-gradient-to-b from-surface-container-low via-surface to-surface-container bg-aurora-flow min-w-0">
          {/* OVERVIEW & ORDERS */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <section
              key={activeTab}
              className={`${tabTransitionClass} flex flex-col gap-5 sm:gap-gutter-xl`}
            >
              {/* 4 Glanceable KPI Metric Cards (2x2 on mobile, 4-col on xl) */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-gutter-md items-stretch">
                  <article className="group animate-hero-scale card-motion-sm studio-spotlight bg-surface border border-outline-variant hover:border-primary/60 rounded-md p-3.5 sm:p-gutter-lg flex flex-col justify-between gap-3 sm:gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm sm:text-label-md text-outline uppercase leading-tight">
                        Pesanan Aktif
                      </span>
                      <span className="animate-auto-icon-bob icon-box-motion w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-surface-container-high text-primary group-hover:bg-primary group-hover:text-on-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          movie_edit
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.activeOrders}
                        className="font-headline text-headline-md sm:text-headline-lg text-on-surface tabular-nums"
                      />
                      <span className="font-body text-xs sm:text-body-sm text-on-surface-variant tabular-nums">
                        {orders.length} total
                      </span>
                    </div>
                  </article>

                  <article className="group animate-hero-scale delay-75 card-motion-sm studio-spotlight bg-surface border border-outline-variant hover:border-primary/60 rounded-md p-3.5 sm:p-gutter-lg flex flex-col justify-between gap-3 sm:gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm sm:text-label-md text-outline uppercase leading-tight">
                        Total Omzet
                      </span>
                      <span
                        style={{ animationDelay: '450ms' }}
                        className="animate-auto-icon-bob icon-box-motion w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-surface-container-high text-primary group-hover:bg-primary group-hover:text-on-primary inline-flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          payments
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                      <AnimatedCounter
                        value={kpis.revenue}
                        currency
                        className="font-headline text-[15px] leading-tight sm:text-headline-md text-primary tabular-nums truncate"
                      />
                    </div>
                  </article>

                  <article className="group animate-hero-scale delay-150 card-motion-sm studio-spotlight bg-surface border border-outline-variant hover:border-primary/60 rounded-md p-3.5 sm:p-gutter-lg flex flex-col justify-between gap-3 sm:gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm sm:text-label-md text-outline uppercase leading-tight">
                        Menunggu Revisi
                      </span>
                      <span
                        style={{ animationDelay: '900ms' }}
                        className="animate-auto-icon-bob icon-box-motion w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-surface-container-high text-primary group-hover:bg-primary group-hover:text-on-primary inline-flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          rate_review
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.waitingReview}
                        className="font-headline text-headline-md sm:text-headline-lg text-on-surface tabular-nums"
                      />
                      <span className="font-body text-xs sm:text-body-sm text-on-surface-variant">
                        Video &amp; 3D
                      </span>
                    </div>
                  </article>

                  <article className="group animate-hero-scale delay-225 card-motion-sm studio-spotlight bg-surface border border-outline-variant hover:border-primary/60 rounded-md p-3.5 sm:p-gutter-lg flex flex-col justify-between gap-3 sm:gap-gutter-md h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm sm:text-label-md text-outline uppercase leading-tight">
                        Kolaborasi
                      </span>
                      <span
                        style={{ animationDelay: '1350ms' }}
                        className="animate-auto-icon-bob icon-box-motion w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-surface-container-high text-primary group-hover:bg-primary group-hover:text-on-primary inline-flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          mark_chat_unread
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                      <AnimatedCounter
                        value={kpis.totalInquiries}
                        className="font-headline text-headline-md sm:text-headline-lg text-on-surface tabular-nums"
                      />
                      <span className="font-body text-xs sm:text-body-sm text-on-surface-variant">
                        {kpis.newInquiries} baru
                      </span>
                    </div>
                  </article>
                </div>
              )}

              {/* Orders Table & Mobile Cards */}
              <section className="bg-surface border border-outline-variant rounded-md overflow-hidden flex flex-col">
                <div className="p-4 sm:p-gutter-lg border-b border-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-4 md:gap-gutter-md">
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Daftar Pesanan Masuk
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Kelola status produksi, verifikasi DP, dan cek tautan file Google Drive klien.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-gutter-sm w-full lg:w-auto">
                    <div className="relative w-full sm:w-64">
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
                        className="w-full min-h-[42px] pl-10 pr-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md sm:text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>

                    <div
                      className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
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
                              className={`shrink-0 px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${active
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

                {/* Mobile Orders Card List (< md) — Independent Scroll Container */}
                <div
                  className={`md:hidden divide-y divide-outline-variant overflow-y-auto overscroll-contain studio-scroll ${activeTab === 'overview' ? 'max-h-[430px]' : 'max-h-[68dvh]'
                    }`}
                >
                  {filteredOrders.length === 0 ? (
                    <div className="p-6 text-center font-body text-body-md text-outline">
                      Tidak ada pesanan yang cocok dengan filter saat ini.
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <article key={o.id} className="p-4 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-label-sm text-primary tabular-nums">
                              {o.order_code}
                            </span>
                            <span className="font-title text-title-md text-on-surface">
                              {o.customer_name}
                            </span>
                          </div>
                          <span className="font-headline text-title-md text-on-surface tabular-nums shrink-0">
                            {formatRupiah(o.total)}
                          </span>
                        </div>

                        <p className="font-body text-body-sm text-on-surface-variant">
                          {o.service_summary}
                        </p>

                        {o.drive_link && (
                          <a
                            href={o.drive_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary hover:underline truncate"
                          >
                            <span
                              className="material-symbols-outlined text-title-md shrink-0"
                              aria-hidden="true"
                            >
                              folder_shared
                            </span>
                            <span className="truncate">{shortenDriveLink(o.drive_link)}</span>
                          </a>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60">
                          <StudioSelect
                            value={o.workflow_stage}
                            options={WORKFLOW_STAGE_OPTIONS}
                            ariaLabel={`Ubah status ${o.order_code}`}
                            onChange={(nextStage) => handleOrderStageChange(o.id, nextStage)}
                            menuMinWidth={172}
                            className={`flex-1 min-w-0 min-h-[40px] rounded-full px-3.5 py-1 font-label text-label-sm border border-outline-variant ${stageBadgeClass(
                              o.workflow_stage
                            )}`}
                          />

                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(o)}
                            disabled={downloadingInvoiceId === o.id}
                            title={`Unduh Invoice PDF ${o.order_code}`}
                            aria-label={`Unduh Invoice PDF ${o.order_code}`}
                            className="shrink-0 min-h-[40px] w-10 inline-flex items-center justify-center rounded border border-outline-variant bg-surface text-primary hover:border-primary hover:bg-surface-container-low active:scale-95 transition-all disabled:opacity-60"
                          >
                            <span
                              className={`material-symbols-outlined text-[20px] ${downloadingInvoiceId === o.id ? 'animate-spin' : ''
                                }`}
                              aria-hidden="true"
                            >
                              {downloadingInvoiceId === o.id ? 'progress_activity' : 'picture_as_pdf'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="shrink-0 min-h-[40px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded border border-primary/40 bg-surface text-primary font-body text-label-lg hover:border-primary active:scale-95 transition-all"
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
                    : 'max-h-[calc(100dvh-270px)] min-h-[360px]'
                    }`}
                >
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-surface-container-low shadow-[inset_0_-1px_0_#CBD5E1]">
                      <tr>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase bg-surface-container-low">
                          ID &amp; Pemesan
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase bg-surface-container-low">
                          Layanan / Paket
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase bg-surface-container-low">
                          Link Google Drive
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase bg-surface-container-low">
                          Total
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase bg-surface-container-low">
                          Status
                        </th>
                        <th className="px-gutter-md py-3 font-label text-label-md text-outline uppercase text-right bg-surface-container-low">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody key={statusFilter} className="tab-panel-enter divide-y divide-outline-variant">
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
                        filteredOrders.map((o, rIdx) => (
                          <tr
                            key={o.id}
                            style={{ animationDelay: `${Math.min(rIdx, 8) * 40}ms` }}
                            className="animate-hero-up table-row-motion"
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
                              <StudioSelect
                                value={o.workflow_stage}
                                options={WORKFLOW_STAGE_OPTIONS}
                                ariaLabel={`Ubah status ${o.order_code}`}
                                onChange={(nextStage) => handleOrderStageChange(o.id, nextStage)}
                                menuMinWidth={172}
                                className={`rounded-full px-3 py-1 font-label text-label-sm border border-outline-variant ${stageBadgeClass(
                                  o.workflow_stage
                                )}`}
                              />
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

                {filteredOrders.length > 0 && (
                  <div className="px-4 sm:px-gutter-lg py-2.5 bg-surface-container-low/70 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs sm:text-body-sm text-outline">
                    <span className="tabular-nums">
                      Menampilkan {filteredOrders.length} dari {orders.length} pesanan masuk
                    </span>
                    {activeTab === 'overview' && filteredOrders.length > 5 && (
                      <button
                        type="button"
                        onClick={() => selectAdminTab('orders')}
                        className="font-body text-label-md text-primary hover:underline"
                      >
                        Buka di Tab Pesanan Masuk
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Two-column Bottom Section */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-gutter-lg items-stretch">
                  {/* Recent Collaboration Inquiries */}
                  <section className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col justify-between gap-4 sm:gap-gutter-lg h-full min-w-0">
                    <div className="flex flex-col gap-gutter-md min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-headline text-title-lg text-on-surface">
                          Pesan Kolaborasi Terbaru
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectAdminTab('inquiries')}
                          className="font-body text-label-lg text-primary hover:underline shrink-0"
                        >
                          Lihat Semua
                        </button>
                      </div>

                      <div className="flex flex-col gap-gutter-sm">
                        {inquiries.slice(0, 2).map((inq) => (
                          <article
                            key={inq.id}
                            className="group card-motion-sm studio-spotlight p-3.5 sm:p-gutter-md rounded bg-surface-container-low border border-outline-variant hover:border-primary/50 flex flex-col gap-gutter-xs min-w-0"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-title text-title-md text-on-surface break-words">
                                {inq.first_name} {inq.last_name}
                                {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                              </span>
                              <span className="font-body text-xs text-outline shrink-0">
                                {inq.service_label}
                              </span>
                            </div>
                            <p className="font-body text-body-sm text-on-surface-variant text-pretty break-words">
                              {inq.project_details || 'Ingin berdiskusi mengenai proyek kreatif.'}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-xs">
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
                                  className="material-symbols-outlined text-title-md arrow-nudge"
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
                  <section className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col justify-between gap-4 sm:gap-gutter-lg h-full min-w-0">
                    <div className="flex flex-col gap-gutter-md">
                      <h2 className="font-headline text-title-lg text-on-surface">
                        Permintaan Layanan Teratas
                      </h2>

                      <div className="flex flex-col gap-gutter-md">
                        {serviceBreakdown.map((item, bIdx) => (
                          <div key={item.label} className="flex flex-col gap-gutter-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-body text-body-sm sm:text-body-md text-on-surface min-w-0">
                                {item.label}
                              </span>
                              <span className="font-label text-label-md text-primary tabular-nums shrink-0">
                                {item.percent}%
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                              <div
                                className={`h-full ${item.color} rounded-full bar-animated`}
                                style={{
                                  width: `${Math.max(4, item.percent)}%`,
                                  animationDelay: `${bIdx * 110}ms`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="card-motion-sm studio-spotlight p-3.5 sm:p-gutter-md rounded bg-gradient-to-r from-surface-container to-surface-container-high border border-outline-variant flex items-center justify-between gap-3 sm:gap-gutter-md">
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <span className="font-title text-title-md text-on-primary-container">
                          Kapasitas Studio Minggu Ini
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {settings.studio_capacity_note}
                        </span>
                      </div>
                      <AnimatedCounter
                        value={`${settings.studio_capacity_percent}%`}
                        className="font-headline text-headline-sm sm:text-headline-md text-primary tabular-nums shrink-0"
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
                  <div className="bg-gradient-to-b from-surface-container-high/50 via-surface to-surface border-2 border-primary/40 rounded-md p-4 sm:p-gutter-lg flex flex-col gap-4 md:gap-gutter-md">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <h2 className="font-headline text-title-lg text-on-surface">
                          Highlight Harga Sedang Diskon (Halaman Paket &amp; Harga)
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Dipisahkan sesuai tab website utama (maks. {MAX_DISCOUNT_HIGHLIGHTS} item
                          per kategori) agar promo Layanan Jasa, Paket Bundling, dan Sewa Alat tidak
                          tercampur.
                        </p>
                      </div>

                      <div className="w-full lg:w-[440px] shrink-0">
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
                        className="tab-panel-enter p-4 rounded bg-surface-container-low border border-dashed border-outline-variant font-body text-body-sm text-outline text-center"
                      >
                        {emptyDiscountCopy} Klik tombol <strong>Jadikan Diskon</strong> pada katalog
                        di bawah untuk menambahkan.
                      </p>
                    ) : (
                      <div
                        key={discountGroupTab}
                        className="tab-panel-enter grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch"
                      >
                        {groupDiscountDeals.map((deal, dIdx) => {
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
                              style={{ animationDelay: `${dIdx * 80}ms` }}
                              className="animate-hero-scale card-motion-sm studio-spotlight p-4 rounded-md bg-surface border border-primary/40 hover:border-primary flex flex-col justify-between gap-3 h-full"
                            >
                              <div className="flex flex-col gap-1.5">
                                <h3 className="font-headline text-title-md text-on-surface">
                                  {deal.title}
                                </h3>
                                <div className="flex flex-wrap items-baseline gap-2">
                                  <span className="font-headline text-title-lg text-primary tabular-nums">
                                    {formatRupiah(deal.price)}
                                  </span>
                                  {hasDisc && deal.original_price && (
                                    <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                      {formatRupiah(deal.original_price)}
                                    </span>
                                  )}
                                  {hasDisc && (
                                    <span className="font-body text-xs text-primary tabular-nums">
                                      -{pct}%
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pt-2 border-t border-outline-variant">
                                <button
                                  type="button"
                                  onClick={() => openEditPackageModal(deal)}
                                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded bg-primary text-on-primary font-body text-body-sm hover:bg-primary-container hover:text-on-primary-container"
                                >
                                  Edit Promo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleDiscountHighlight(deal)}
                                  className="min-h-[36px] px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant font-body text-body-sm hover:border-error hover:text-error"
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

              <div className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-5 sm:gap-gutter-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-gutter-md">
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Katalog Layanan Jasa &amp; Sewa Alat
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Aktifkan, edit harga/diskon, atau tambahkan layanan jasa maupun sewa alat
                      yang tampil di halaman Paket &amp; Harga serta Checkout WhatsApp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewPackageModal}
                    className="btn-motion btn-auto-sheen w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary font-body text-label-lg px-gutter-md py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add
                    </span>
                    <span>Tambah Layanan / Alat</span>
                  </button>
                </div>

                {/* Sliding 4-Segment Group Filter: Semua | Layanan Jasa | Paket Bundling | Sewa Alat */}
                <div
                  role="tablist"
                  aria-label="Filter katalog berdasarkan kategori"
                  className="relative grid grid-cols-4 w-full sm:w-auto sm:self-start sm:min-w-[520px] p-1 rounded-xl bg-surface-container-low border border-outline-variant select-none"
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
                      className="h-full w-full rounded-lg bg-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.5)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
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
                        className={`relative z-10 min-h-[38px] px-1.5 sm:px-3 py-1.5 rounded-lg inline-flex items-center justify-center gap-1 sm:gap-1.5 font-body text-[11px] sm:text-body-sm font-medium transition-colors duration-200 ${active
                          ? 'text-on-primary'
                          : 'text-on-surface-variant hover:text-primary'
                          }`}
                      >
                        <span className="sm:hidden truncate">{tab.shortLabel}</span>
                        <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-gutter-md items-stretch">
                  {services
                    .filter((pkg) =>
                      pkgGroupFilter === 'all' ? true : getCatalogGroup(pkg) === pkgGroupFilter
                    )
                    .map((pkg, pIdx) => {
                      const hasDisc =
                        typeof pkg.original_price === 'number' && pkg.original_price > pkg.price;
                      return (
                        <article
                          key={pkg.id}
                          style={{ animationDelay: `${Math.min(pIdx, 8) * 55}ms` }}
                          className={`animate-hero-up card-motion-sm studio-spotlight p-4 sm:p-gutter-lg rounded-md border bg-surface-container-low hover:bg-surface flex flex-col justify-between gap-gutter-md h-full ${pkg.is_discount_highlight
                            ? 'border-primary'
                            : 'border-outline-variant hover:border-primary/60'
                            }`}
                        >
                          <div className="flex flex-col gap-gutter-xs">
                            <h3 className="font-headline text-title-lg text-on-surface">
                              {pkg.title}
                            </h3>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <p className="font-headline text-headline-md text-primary tabular-nums">
                                {formatRupiah(pkg.price)}
                              </p>
                              {hasDisc && pkg.original_price && (
                                <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                  {formatRupiah(pkg.original_price)}
                                </span>
                              )}
                            </div>
                            <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                              {pkg.short_desc}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-sm border-t border-outline-variant">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleTogglePackage(pkg)}
                                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded border border-primary font-body text-body-sm ${pkg.is_active
                                  ? 'bg-surface text-primary hover:bg-surface-container-high'
                                  : 'bg-primary text-on-primary'
                                  }`}
                              >
                                {pkg.is_active ? 'Nonaktif' : 'Aktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPackageModal(pkg)}
                                className="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant font-body text-body-sm hover:border-primary hover:text-primary"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleDiscountHighlight(pkg)}
                                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded border font-body text-body-sm ${pkg.is_discount_highlight
                                  ? 'border-primary bg-primary-container text-on-primary-container'
                                  : 'border-outline-variant bg-surface text-on-surface-variant hover:border-primary hover:text-primary'
                                  }`}
                              >
                                {pkg.is_discount_highlight ? 'Lepas Diskon' : 'Jadikan Diskon'}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeletePackage(pkg.id)}
                              aria-label={`Hapus ${pkg.title}`}
                              className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center text-outline hover:text-error p-1"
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
            <section key="inquiries" className={`${tabTransitionClass} flex flex-col gap-gutter-lg`}>
              <div className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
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
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-gutter-md items-stretch">
                    {inquiries.map((inq, iIdx) => (
                      <article
                        key={inq.id}
                        style={{ animationDelay: `${Math.min(iIdx, 8) * 55}ms` }}
                        className="animate-hero-up card-motion-sm studio-spotlight p-4 sm:p-gutter-md rounded bg-surface-container-low hover:bg-surface border border-outline-variant hover:border-primary/50 flex flex-col justify-between gap-gutter-md h-full min-w-0"
                      >
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-body text-xs text-outline">
                              {inq.service_label}
                            </span>
                            <StudioSelect
                              value={inq.status}
                              options={INQUIRY_STATUS_OPTIONS}
                              ariaLabel={`Ubah status pesan ${inq.first_name}`}
                              align="right"
                              menuMinWidth={136}
                              onChange={(nextStatus) => handleInquiryStatus(inq.id, nextStatus)}
                              className="rounded-full px-3 py-1 font-label text-label-sm bg-surface border border-outline-variant hover:border-primary/60 text-on-surface"
                            />
                          </div>
                          <h3 className="font-title text-title-md text-on-surface break-words">
                            {inq.first_name} {inq.last_name}
                            {inq.brand_name ? ` · ${inq.brand_name}` : ''}
                          </h3>
                          <span className="font-label text-label-sm text-outline break-all">
                            {inq.email}
                          </span>
                          <p className="font-body text-body-sm text-on-surface-variant pt-1 break-words">
                            {inq.project_details || 'Tidak ada catatan tambahan.'}
                          </p>
                        </div>

                        <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-2 min-w-0">
                          <a
                            href={buildWhatsAppLink(
                              inq.whatsapp || settings.wa_number,
                              `Halo ${inq.first_name}, terima kasih telah mengirim pesan kolaborasi ke ANINDITA terkait ${inq.service_label}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-body text-body-sm sm:text-label-lg text-primary hover:underline truncate min-w-0"
                          >
                            <span className="truncate">Hubungi {inq.whatsapp || 'WhatsApp'}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            aria-label="Hapus pesan"
                            className="text-outline hover:text-error p-1 shrink-0"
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
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-on-surface/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card-enter bg-surface border border-outline-variant rounded-md max-w-lg w-full p-4 sm:p-gutter-lg flex flex-col gap-4 sm:gap-gutter-md max-h-[90dvh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-label text-label-md text-primary uppercase tabular-nums">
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
                className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
                <span className="font-body text-body-sm text-outline shrink-0">Pemesan</span>
                <span className="font-title text-title-md text-on-surface sm:text-right break-words">
                  {selectedOrder.customer_name} ({selectedOrder.customer_phone})
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
                <span className="font-body text-body-sm text-outline shrink-0">Layanan</span>
                <span className="font-body text-body-sm sm:text-body-md text-on-surface sm:text-right break-words">
                  {selectedOrder.service_summary}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
                <span className="font-body text-body-sm text-outline shrink-0">Target Selesai</span>
                <span className="font-body text-body-sm text-on-surface sm:text-right">
                  {selectedOrder.deadline}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-0.5 sm:gap-4">
                <span className="font-body text-body-sm text-outline shrink-0">
                  Total / DP {settings.pages_copy.checkout_dp_percent ?? 50}%
                </span>
                <span className="font-title text-title-md text-primary tabular-nums sm:text-right">
                  {formatRupiah(selectedOrder.total)} ({formatRupiah(selectedOrder.dp_amount)})
                </span>
              </div>
              <div className="flex flex-col gap-1 pt-1">
                <span className="font-label text-label-sm sm:text-label-md text-outline uppercase">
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
              <div className="flex flex-col gap-1 pt-1">
                <span className="font-label text-label-sm sm:text-label-md text-outline uppercase">
                  Catatan Brief
                </span>
                <p className="font-body text-body-sm text-on-surface-variant bg-surface-container-low p-3 rounded border border-outline-variant break-words">
                  {selectedOrder.brief_notes || 'Tidak ada catatan khusus.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => handleDeleteOrder(selectedOrder.id)}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center font-body text-label-lg text-error hover:underline"
              >
                Hapus Pesanan
              </button>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={downloadingInvoiceId === selectedOrder.id}
                  onClick={() => handleDownloadInvoice(selectedOrder)}
                  className="btn-motion min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-surface text-primary font-body text-label-lg px-4 py-2.5 rounded border border-primary hover:bg-surface-container-high transition-colors disabled:opacity-60"
                >
                  <span
                    className={`material-symbols-outlined text-title-md ${downloadingInvoiceId === selectedOrder.id ? 'animate-spin' : ''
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
                      : 'Cetak Invoice (PDF)'}
                  </span>
                </button>
                <a
                  href={buildWhatsAppLink(
                    selectedOrder.customer_phone || settings.wa_number,
                    `Halo ${selectedOrder.customer_name}, kami dari tim admin ANINDITA ingin menindaklanjuti pesanan ${selectedOrder.order_code} (${selectedOrder.service_summary}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-4 py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>Follow-up via WhatsApp</span>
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
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-on-surface/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSavePackage}
            className="modal-card-enter bg-surface border border-outline-variant rounded-md max-w-md w-full p-4 sm:p-gutter-lg flex flex-col gap-4 sm:gap-gutter-md max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
              <h3 className="font-headline text-title-lg text-on-surface">
                {editingPkg ? 'Edit Layanan / Paket' : 'Tambah Layanan / Paket'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPkgModal(false)}
                aria-label="Tutup form paket"
                className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">
                  Foto Layanan (Tampil di Highlight Diskon)
                </span>
                {pkgMediaUrl && (
                  <div className="aspect-[4/3] w-full rounded overflow-hidden border border-outline-variant bg-surface-container-low mb-1">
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
                    className="flex-1 min-w-0 w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface"
                  />
                  <label className="shrink-0 min-h-[40px] inline-flex items-center px-3 py-2 rounded border border-primary text-primary bg-surface font-body text-label-lg cursor-pointer hover:bg-surface-container-high">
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

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-outline uppercase">Nama Layanan</span>
                <input
                  type="text"
                  required
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Contoh: Edit Video YouTube 10 Menit"
                  className="w-full min-w-0 px-3 sm:px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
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
                  className="w-full min-w-0 px-3 sm:px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Tipe</span>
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
                    className="w-full min-w-0 min-h-[42px] px-3 sm:px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">Kategori</span>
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
                    className="w-full min-w-0 min-h-[42px] px-3 sm:px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">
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
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-outline uppercase">
                    Harga Normal / Coret (Opsional)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={pkgOriginalPrice}
                    onChange={(e) => setPkgOriginalPrice(e.target.value)}
                    placeholder="Kosongkan jika tidak diskon"
                    className="px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>
              </div>

              {/* Discount Promo Settings Box */}
              <div className="p-3 rounded bg-surface-container-low border border-primary/30 flex flex-col gap-2.5">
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
                    className="mt-0.5 rounded text-primary border-outline-variant focus:ring-primary"
                  />
                  <span className="font-body text-body-sm text-on-surface">
                    Tampilkan di <strong>Highlight Harga Sedang Diskon</strong> (maks.{' '}
                    {MAX_DISCOUNT_HIGHLIGHTS} item per kategori di halaman Paket &amp; Harga)
                  </span>
                </label>

                {Number(pkgOriginalPrice) > Number(pkgPrice) && Number(pkgPrice) >= 0 && (
                  <p className="font-label text-label-sm text-primary">
                    Pratinjau Hemat:{' '}
                    {formatRupiah(Number(pkgOriginalPrice) - Number(pkgPrice))} (
                    {Math.round(
                      ((Number(pkgOriginalPrice) - Number(pkgPrice)) /
                        Number(pkgOriginalPrice)) *
                      100
                    )}
                    %)
                  </p>
                )}
              </div>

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

      {/* Admin Account Settings Modal: Profil & Foto | Ubah Kata Sandi */}
      {showProfileModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
          className="modal-backdrop-enter fixed inset-0 z-[60] bg-on-surface/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card-enter bg-surface border border-outline-variant rounded-xl max-w-md w-full p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-outline-variant/80 pb-3.5">
              <div className="flex flex-col gap-0.5 min-w-0">
                <h3 className="font-headline text-title-lg text-on-surface leading-snug">
                  Pengaturan Akun Admin
                </h3>
                <span className="font-body text-xs text-outline truncate">{adminProfile.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                aria-label="Tutup pengaturan akun admin"
                className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {/* 2-Tab Switcher: Profil & Foto | Ubah Kata Sandi */}
            <div
              role="tablist"
              aria-label="Pilih tab pengaturan akun admin"
              className="relative grid grid-cols-2 p-1 rounded-xl bg-surface-container-low border border-outline-variant select-none"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-1 grid grid-cols-2">
                <span
                  style={{
                    transform:
                      profileModalTab === 'profile'
                        ? 'translate3d(0%, 0, 0)'
                        : 'translate3d(100%, 0, 0)',
                  }}
                  className="h-full w-full rounded-lg bg-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.5)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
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
                className={`relative z-10 min-h-[38px] px-3 py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 font-body text-xs sm:text-body-sm font-medium transition-colors ${profileModalTab === 'profile'
                  ? 'text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
                  }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  person
                </span>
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
                className={`relative z-10 min-h-[38px] px-3 py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 font-body text-xs sm:text-body-sm font-medium transition-colors ${profileModalTab === 'password'
                  ? 'text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
                  }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  key
                </span>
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
                <div className="p-3.5 rounded-xl bg-surface-container-low/70 border border-outline-variant flex flex-col gap-3">
                  <span className="font-body text-xs font-semibold text-on-surface">
                    Foto Profil Akun Admin
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <SafeImage
                      src={profileAvatarUrl}
                      alt={profileName || 'Foto Profil Admin'}
                      className="w-20 h-20 rounded-full object-cover border-2 border-primary/30 shrink-0"
                      fallbackIcon="person"
                      fallbackLabel=""
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-primary bg-primary text-on-primary font-body text-body-sm cursor-pointer hover:bg-primary-container hover:text-on-primary-container">
                          <span
                            className={`material-symbols-outlined text-title-sm ${profileUploading ? 'animate-spin' : ''
                              }`}
                            aria-hidden="true"
                          >
                            {profileUploading ? 'progress_activity' : 'photo_camera'}
                          </span>
                          <span>{profileUploading ? 'Mengunggah...' : 'Unggah Foto Profil'}</span>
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
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-body-sm text-error hover:border-error"
                          >
                            Hapus Foto
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={profileAvatarUrl}
                        onChange={(e) => setProfileAvatarUrl(e.target.value)}
                        placeholder="Atau tempel URL foto profil (https://...)"
                        className="w-full min-w-0 px-3 py-1.5 bg-surface border border-outline-variant rounded-lg font-body text-xs text-on-surface"
                      />
                    </div>
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                    Nama Tampilan
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Nama Admin"
                    className="w-full min-w-0 h-[44px] px-3.5 bg-surface-container-low/60 border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                    Jabatan
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileRole}
                    onChange={(e) => setProfileRole(e.target.value)}
                    placeholder="Studio Manager"
                    className="w-full min-w-0 h-[44px] px-3.5 bg-surface-container-low/60 border border-outline-variant rounded-lg font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none"
                  />
                </label>

                {profileError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-error/10 border border-error/30 text-error font-body text-body-sm"
                  >
                    {profileError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/80">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant bg-surface text-on-surface-variant font-body text-body-sm hover:border-primary"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving || profileUploading}
                    className="min-h-[42px] inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-5 py-2 rounded-lg border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60"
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
                    className="animate-hero-up p-3.5 rounded-lg bg-error/10 border border-error/30 text-error font-body text-body-sm flex items-start gap-2"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] shrink-0 mt-0.5"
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
                    className="animate-hero-up p-3.5 rounded-lg bg-primary-container/60 border border-primary/40 text-on-primary-container font-body text-body-sm flex items-start gap-2"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5"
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
                      className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
                    >
                      Kata Sandi Saat Ini
                    </label>
                    <button
                      type="button"
                      disabled={resetEmailSending || resetEmailCooldown > 0}
                      onClick={handleSendResetFromAdmin}
                      className="font-body text-xs font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      {resetEmailSending
                        ? 'Mengirim...'
                        : resetEmailCooldown > 0
                          ? `Kirim ulang (${resetEmailCooldown}d)`
                          : 'Lupa kata sandi?'}
                    </button>
                  </div>
                  <div className="relative">
                    <span
                      className="material-symbols-outlined text-[18px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock_open
                    </span>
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
                      className="w-full h-[44px] pl-10 pr-11 bg-surface-container-low/60 border border-outline-variant rounded-lg font-body text-body-sm sm:text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((p) => !p)}
                      aria-label={showCurrentPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center"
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
                    className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <span
                      className="material-symbols-outlined text-[18px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock
                    </span>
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
                      className="w-full h-[44px] pl-10 pr-11 bg-surface-container-low/60 border border-outline-variant rounded-lg font-body text-body-sm sm:text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((p) => !p)}
                      aria-label={showNewPw ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showNewPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  {newPassword && (
                    <div className="flex flex-col gap-1 pt-0.5">
                      <div className="grid grid-cols-3 gap-1.5 h-1.5">
                        {(() => {
                          let pts = 0;
                          if (newPassword.length >= 8) pts += 1;
                          if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) pts += 1;
                          if (/\d/.test(newPassword)) pts += 1;
                          if (/[^A-Za-z0-9]/.test(newPassword) || newPassword.length >= 12) pts += 1;
                          const lvl = newPassword.length < 8 || pts <= 1 ? 1 : pts <= 2 ? 2 : 3;
                          const cls =
                            lvl === 1 ? 'bg-error' : lvl === 2 ? 'bg-amber-500' : 'bg-emerald-500';
                          return [1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={`rounded-full transition-colors ${lvl >= step ? cls : 'bg-outline-variant/45'
                                }`}
                            />
                          ));
                        })()}
                      </div>
                      <span className="font-body text-[11px] text-outline">
                        Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                      </span>
                    </div>
                  )}
                </div>

                {/* Konfirmasi Kata Sandi Baru */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-confirm-pw"
                    className="font-body text-xs sm:text-body-sm font-semibold text-on-surface"
                  >
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <span
                      className="material-symbols-outlined text-[18px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock_reset
                    </span>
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
                      className="w-full h-[44px] pl-10 pr-11 bg-surface-container-low/60 border border-outline-variant rounded-lg font-body text-body-sm sm:text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((p) => !p)}
                      aria-label={showConfirmPw ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-outline hover:text-primary inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showConfirmPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant/80">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant bg-surface text-on-surface-variant font-body text-body-sm hover:border-primary"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-body text-label-lg px-5 py-2 rounded-lg border border-primary hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-60"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] ${passwordSaving ? 'animate-spin' : ''
                        }`}
                      aria-hidden="true"
                    >
                      {passwordSaving ? 'progress_activity' : 'key'}
                    </span>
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
