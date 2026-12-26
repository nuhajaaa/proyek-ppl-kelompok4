'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SafeImage } from '@/components/SafeImage';
import { CatalogGroupSwitch } from '@/components/CatalogGroupSwitch';
import { StudioSelect } from '@/components/StudioSelect';
import { Reveal, ScrollParallax } from '@/components/motion/MotionPrimitives';
import {
  CART_STORAGE_KEY,
  CART_UPDATED_EVENT,
  LEGACY_CART_STORAGE_KEY,
  dispatchFlyToCart,
} from '@/lib/cart';
import { focusErrorTarget } from '@/lib/form-focus';
import { useMobileKeyboardOpen } from '@/lib/use-mobile-keyboard';
import {
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  formatRupiah,
  normalizeWaNumber,
} from '@/lib/format';
import {
  DEFAULT_SITE_SETTINGS,
  getCatalogGroup,
  type CatalogGroup,
  type OrderCartItem,
  type PagesCopyConfig,
  type ServiceItem,
} from '@/types/studio';

interface CheckoutWorkspaceProps {
  catalog: ServiceItem[];
  adminWaNumber: string;
  heroBg?: string;
  pagesCopy?: PagesCopyConfig;
}

interface CartEntry {
  id: string;
  qty: number;
}

const STORAGE_KEY = CART_STORAGE_KEY;
const LEGACY_STORAGE_KEY = LEGACY_CART_STORAGE_KEY;

export function CheckoutWorkspace({
  catalog,
  adminWaNumber,
  heroBg = '',
  pagesCopy = DEFAULT_SITE_SETTINGS.pages_copy,
}: CheckoutWorkspaceProps) {
  const searchParams = useSearchParams();
  const addParam = searchParams.get('add');
  const copy = pagesCopy;
  const deadlineOptions =
    copy.checkout_deadline_options.length > 0
      ? copy.checkout_deadline_options
      : DEFAULT_SITE_SETTINGS.pages_copy.checkout_deadline_options;
  const dpPercent =
    typeof copy.checkout_dp_percent === 'number' && Number.isFinite(copy.checkout_dp_percent)
      ? Math.max(0, Math.min(100, Math.round(copy.checkout_dp_percent)))
      : 50;

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deadline, setDeadline] = useState(deadlineOptions[0] || 'Normal (5–7 Hari Kerja)');
  const [notes, setNotes] = useState('');

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<
    'cart' | 'customer_name' | 'customer_phone' | 'drive_link' | 'verification' | 'general' | null
  >(null);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<Record<string, boolean>>({});
  const [cartBoxBounceKey, setCartBoxBounceKey] = useState(0);
  const [landedFlash, setLandedFlash] = useState<{ id: string; key: number } | null>(null);
  const [summaryInView, setSummaryInView] = useState(false);
  const [catalogGroup, setCatalogGroup] = useState<CatalogGroup>('jasa');
  const mobileInputFocused = useMobileKeyboardOpen(true, 1023);
  const addedTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const summaryCardRef = useRef<HTMLDivElement | null>(null);

  // Refs for auto-scrolling & focusing missing/invalid fields on error alert
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);
  const customerNameRef = useRef<HTMLInputElement | null>(null);
  const customerPhoneRef = useRef<HTMLInputElement | null>(null);
  const driveLinkRef = useRef<HTMLInputElement | null>(null);
  const verificationBoxRef = useRef<HTMLDivElement | null>(null);
  const verificationInputRef = useRef<HTMLInputElement | null>(null);
  const alertBoxRef = useRef<HTMLDivElement | null>(null);

  const [submittedOrder, setSubmittedOrder] = useState<{
    orderCode: string;
    whatsappUrl: string;
    total: number;
  } | null>(null);

  // Anti-bot verification state (server-signed SVG challenge + honeypot + cooldown)
  const [challengeToken, setChallengeToken] = useState('');
  const [challengeImage, setChallengeImage] = useState('');
  const [challengeLoading, setChallengeLoading] = useState(true);
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [cooldownSec, setCooldownSec] = useState(0);

  const loadChallenge = useCallback(async () => {
    setChallengeLoading(true);
    try {
      const res = await fetch('/api/checkout/challenge', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setChallengeToken(String(json.token || ''));
        setChallengeImage(String(json.image_data_url || ''));
        setVerificationAnswer('');
      }
    } catch {
      // ignore network error; user can click reload icon
    } finally {
      setChallengeLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  const catalogMap = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const jasaCatalog = useMemo(
    () => catalog.filter((item) => getCatalogGroup(item) === 'jasa'),
    [catalog]
  );
  const bundlingCatalog = useMemo(
    () => catalog.filter((item) => getCatalogGroup(item) === 'bundling'),
    [catalog]
  );
  const sewaAlatCatalog = useMemo(
    () => catalog.filter((item) => getCatalogGroup(item) === 'sewa-alat'),
    [catalog]
  );
  const visibleCatalog =
    catalogGroup === 'sewa-alat'
      ? sewaAlatCatalog
      : catalogGroup === 'bundling'
        ? bundlingCatalog
        : jasaCatalog;
  const processedAddRef = useRef<string | null>(null);

  // Hydrate cart from localStorage + handle ?add=<serviceId> (starts empty when nothing chosen)
  useEffect(() => {
    let initial: CartEntry[] = [];
    try {
      // Remove legacy v1 cart that previously seeded default preview items
      localStorage.removeItem(LEGACY_STORAGE_KEY);

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          initial = parsed
            .filter(
              (e: unknown): e is CartEntry =>
                Boolean(e && typeof e === 'object' && 'id' in e && 'qty' in e) &&
                Number((e as CartEntry).qty) > 0 &&
                catalogMap.has((e as CartEntry).id)
            )
            .map((e) => ({ id: e.id, qty: Number(e.qty) }));
        }
      }
    } catch {
      initial = [];
    }

    if (addParam && catalogMap.has(addParam) && processedAddRef.current !== addParam) {
      processedAddRef.current = addParam;
      const addedService = catalogMap.get(addParam);
      if (addedService) {
        setCatalogGroup(getCatalogGroup(addedService));
      }
      const existing = initial.find((item) => item.id === addParam);
      if (existing) {
        existing.qty += 1;
      } else {
        initial.push({ id: addParam, qty: 1 });
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      } catch {
        // ignore storage errors
      }
      // Clean ?add= from URL so refreshing does not add the same item again
      window.history.replaceState(null, '', '/checkout');
    }

    setCart(initial);
    setHydrated(true);
  }, [addParam, catalogMap]);

  useEffect(() => {
    const timers = addedTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Hide mobile floating Checkout WA bar when the real Ringkasan Pesanan card is already visible
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const summaryEl = summaryCardRef.current;
    if (!summaryEl || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setSummaryInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.15 }
    );
    observer.observe(summaryEl);
    return () => observer.disconnect();
  }, []);

  // Persist cart and notify SiteHeader badge
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } catch {
      // ignore storage errors
    }
  }, [cart, hydrated]);

  const resolvedItems: OrderCartItem[] = useMemo(() => {
    return cart
      .map((entry): OrderCartItem | null => {
        const svc = catalogMap.get(entry.id);
        if (!svc) return null;
        return {
          id: svc.id,
          name: svc.package || svc.title,
          price: svc.price,
          original_price:
            typeof svc.original_price === 'number' && svc.original_price > svc.price
              ? svc.original_price
              : null,
          qty: entry.qty,
        };
      })
      .filter((item): item is OrderCartItem => item !== null);
  }, [cart, catalogMap]);

  const totalQty = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.qty, 0),
    [resolvedItems]
  );
  const totalAmount = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [resolvedItems]
  );
  const dpAmount = Math.round(totalAmount * (dpPercent / 100));

  const waMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage({
        orderCode: submittedOrder?.orderCode,
        items: resolvedItems,
        totalAmount,
        dpAmount,
        dpPercent,
        customerName,
        driveLink,
        customerPhone,
        deadline,
        notes,
      }),
    [
      submittedOrder?.orderCode,
      resolvedItems,
      totalAmount,
      dpAmount,
      dpPercent,
      customerName,
      driveLink,
      customerPhone,
      deadline,
      notes,
    ]
  );

  function addItem(id: string) {
    setSubmittedOrder(null);
    if (errorField === 'cart') {
      setErrorField(null);
      setErrorMsg(null);
    }
    setCart((prev) => {
      const found = prev.find((c) => c.id === id);
      const next = found
        ? prev.map((c) => (c.id === id ? { ...c, qty: c.qty + 1 } : c))
        : [...prev, { id, qty: 1 }];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  function handleAddWithAnimation(item: ServiceItem, sourceEl: HTMLElement | null) {
    setRecentlyAddedIds((prev) => ({ ...prev, [item.id]: true }));
    if (addedTimersRef.current[item.id]) {
      clearTimeout(addedTimersRef.current[item.id]);
    }
    addedTimersRef.current[item.id] = setTimeout(() => {
      setRecentlyAddedIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }, 950);

    dispatchFlyToCart({
      serviceId: item.id,
      title: item.package || item.title,
      price: item.price,
      imageUrl: item.media_url,
      icon: item.icon || 'add_shopping_cart',
      sourceEl,
      preferTarget: 'checkout-cart',
      onLand: () => {
        addItem(item.id);
        setCartBoxBounceKey((k) => k + 1);
        const flashKey = Date.now();
        setLandedFlash({ id: item.id, key: flashKey });
        if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => {
          setLandedFlash((cur) => (cur?.key === flashKey ? null : cur));
        }, 1050);
      },
    });
  }

  function updateQty(id: string, delta: number) {
    setSubmittedOrder(null);
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }

  function removeItem(id: string) {
    setSubmittedOrder(null);
    setCart((prev) => prev.filter((c) => c.id !== id));
  }

  function clearCart() {
    setSubmittedOrder(null);
    setCart([]);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(waMessage);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function guideToErrorField(
    field: 'cart' | 'customer_name' | 'customer_phone' | 'drive_link' | 'verification' | 'general',
    message: string
  ) {
    setErrorField(field);
    setErrorMsg(message);

    // Wait 1 frame so error borders/alert mount cleanly before scrolling & focusing
    requestAnimationFrame(() => {
      switch (field) {
        case 'cart':
          focusErrorTarget(catalogSectionRef.current, { block: 'start' });
          break;
        case 'customer_name':
          focusErrorTarget(customerNameRef.current, {
            focusInput: customerNameRef.current,
          });
          break;
        case 'customer_phone':
          focusErrorTarget(customerPhoneRef.current, {
            focusInput: customerPhoneRef.current,
          });
          break;
        case 'drive_link':
          focusErrorTarget(driveLinkRef.current, {
            focusInput: driveLinkRef.current,
          });
          break;
        case 'verification':
          focusErrorTarget(verificationBoxRef.current, {
            focusInput: verificationInputRef.current,
          });
          break;
        default:
          focusErrorTarget(alertBoxRef.current);
          break;
      }
    });
  }

  async function handleCheckoutWhatsApp() {
    setErrorMsg(null);
    setErrorField(null);
    if (cooldownSec > 0) {
      guideToErrorField(
        'general',
        `Mohon tunggu ${cooldownSec} detik sebelum mengirim pesanan berikutnya.`
      );
      return;
    }
    if (resolvedItems.length === 0) {
      guideToErrorField('cart', 'Tambahkan minimal 1 layanan ke keranjang terlebih dahulu.');
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      guideToErrorField('customer_name', 'Nama pemesan wajib diisi (minimal 2 karakter) sebelum checkout.');
      return;
    }
    if (!customerPhone.trim() || customerPhone.trim().length < 7) {
      guideToErrorField(
        'customer_phone',
        'Nomor WhatsApp Anda wajib diisi dengan lengkap sebelum checkout.'
      );
      return;
    }
    if (!challengeToken || !verificationAnswer.trim()) {
      guideToErrorField(
        'verification',
        'Mohon selesaikan verifikasi keamanan anti-bot terlebih dahulu.'
      );
      return;
    }

    // Pre-open tab synchronously inside user click gesture so browser popup blockers don't block WhatsApp
    const waPopup = window.open('', '_blank');

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          drive_link: driveLink.trim(),
          deadline,
          brief_notes: notes.trim(),
          verification_token: challengeToken,
          verification_answer: verificationAnswer.trim(),
          company_website: honeypot,
          items: resolvedItems.map((item) => ({ id: item.id, qty: item.qty })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (waPopup && !waPopup.closed) waPopup.close();
        if (typeof json.retry_after === 'number' && json.retry_after > 0) {
          setCooldownSec(json.retry_after);
        }
        const fieldErrors = json.details?.fieldErrors as Record<string, string[]> | undefined;
        const message = json.error || 'Gagal menyimpan pesanan.';

        if (json.code === 'CHALLENGE_FAILED' || fieldErrors?.verification_answer?.length) {
          loadChallenge();
          guideToErrorField('verification', message);
        } else if (fieldErrors?.items?.length) {
          guideToErrorField('cart', message);
        } else if (fieldErrors?.customer_name?.length) {
          guideToErrorField('customer_name', fieldErrors.customer_name[0] || message);
        } else if (fieldErrors?.customer_phone?.length) {
          guideToErrorField('customer_phone', fieldErrors.customer_phone[0] || message);
        } else if (fieldErrors?.drive_link?.length) {
          guideToErrorField('drive_link', fieldErrors.drive_link[0] || message);
        } else {
          if (res.status === 400) loadChallenge();
          guideToErrorField('general', message);
        }
        return;
      }

      const finalMessage: string =
        json.whatsapp_message ||
        buildWhatsAppOrderMessage({
          orderCode: json.order.order_code,
          items: resolvedItems,
          totalAmount: json.order.total,
          dpAmount: json.order.dp_amount,
          dpPercent,
          customerName: customerName.trim(),
          driveLink: driveLink.trim(),
          customerPhone: customerPhone.trim(),
          deadline,
          notes: notes.trim(),
        });

      const whatsappUrl: string =
        json.whatsapp_url || buildWhatsAppLink(adminWaNumber, finalMessage);

      setSubmittedOrder({
        orderCode: json.order.order_code,
        whatsappUrl,
        total: json.order.total,
      });
      setCooldownSec(20);
      loadChallenge();

      if (waPopup && !waPopup.closed) {
        waPopup.opener = null;
        waPopup.location.href = whatsappUrl;
      } else {
        window.location.href = whatsappUrl;
      }
    } catch {
      if (waPopup && !waPopup.closed) waPopup.close();
      guideToErrorField(
        'general',
        'Terjadi kesalahan jaringan saat menyimpan pesanan. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Page Header with Background Photo & Editorial Overlay */}
      <section className="relative overflow-hidden bg-surface border-b border-outline-variant">
        <div className="absolute inset-0 overflow-hidden">
          <ScrollParallax speed={0.14} className="w-full h-full">
            <SafeImage
              src={heroBg}
              alt="Latar belakang halaman keranjang dan checkout WhatsApp ANINDITA"
              className="w-full h-full object-cover animate-ken-burns"
              fallbackIcon="shopping_bag"
              fallbackLabel=""
            />
          </ScrollParallax>
          <div className="absolute inset-0 bg-gradient-to-b from-surface-container-high/78 via-surface/82 to-surface" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-8 md:pt-14 md:pb-12 flex flex-col items-center text-center">
          <div className="flex flex-col items-center gap-2.5 md:gap-gutter-md max-w-3xl">
            <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface text-balance px-1 sm:px-0">
              {copy.checkout_title}
            </h1>
            <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-lg text-on-surface max-w-2xl text-pretty leading-relaxed px-1 sm:px-0">
              {copy.checkout_subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Checkout Workspace */}
      <section
        className={`py-6 md:py-section bg-surface ${
          resolvedItems.length > 0 ? 'pb-48 md:pb-28 lg:pb-section' : 'pb-28 lg:pb-section'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-gutter-xl items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col gap-5 md:gap-gutter-xl">
            {/* 1. Quick-Add Catalog */}
            <div id="checkout-pilih-layanan" ref={catalogSectionRef} className="scroll-mt-20 md:scroll-mt-24">
              <Reveal
                variant="fade-up"
                className={`bg-surface rounded-xl p-5 sm:p-6 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.22)] flex flex-col gap-5 transition-all ${
                  errorField === 'cart'
                    ? 'border-2 border-error ring-4 ring-error/12'
                    : 'border border-outline-variant/90'
                }`}
              >
                {errorField === 'cart' && (
                  <div className="flex items-center gap-2 rounded-lg bg-error/10 border border-error/30 px-3.5 py-2.5 text-error font-body text-xs sm:text-body-sm">
                    <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                      error
                    </span>
                    <span>Pilih minimal 1 layanan di bawah ini untuk dimasukkan ke keranjang.</span>
                  </div>
                )}

                {/* Executive Header */}
                <div className="flex items-start gap-3 pb-4 border-b border-outline-variant/70">
                  <span className="w-10 h-10 rounded-lg bg-surface-container-high/80 text-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
                      {catalogGroup === 'sewa-alat'
                        ? 'photo_camera'
                        : catalogGroup === 'bundling'
                          ? 'inventory_2'
                          : 'design_services'}
                    </span>
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h2 className="font-headline text-title-lg text-on-surface leading-snug">
                      {catalogGroup === 'sewa-alat'
                        ? copy.checkout_rental_title || 'Tambah Sewa Alat ke Keranjang'
                        : catalogGroup === 'bundling'
                          ? copy.checkout_bundling_title || 'Tambah Paket Bundling ke Keranjang'
                          : copy.checkout_catalog_title}
                    </h2>
                    <p className="font-body text-xs sm:text-body-sm text-on-surface-variant leading-relaxed">
                      {catalogGroup === 'sewa-alat'
                        ? copy.checkout_rental_subtitle ||
                          'Pilih kamera, lensa, atau perlengkapan produksi untuk dimasukkan ke pesanan Anda.'
                        : catalogGroup === 'bundling'
                          ? copy.checkout_bundling_subtitle ||
                            'Pilih paket bundling hemat yang sudah menggabungkan beberapa layanan sekaligus.'
                          : copy.checkout_catalog_subtitle}
                    </p>
                  </div>
                </div>

                {/* Full-width flush 3-Tab Sliding Switcher: Layanan Jasa | Paket Bundling | Sewa Alat */}
                <CatalogGroupSwitch
                  value={catalogGroup}
                  onChange={setCatalogGroup}
                  jasaCount={jasaCatalog.length}
                  bundlingCount={bundlingCatalog.length}
                  sewaCount={sewaAlatCatalog.length}
                  labels={{
                    jasa: copy.catalog_tab_jasa,
                    bundling: copy.catalog_tab_bundling,
                    'sewa-alat': copy.catalog_tab_rental,
                  }}
                  variant="card"
                  ariaLabel="Pilih katalog Layanan Jasa, Paket Bundling, atau Sewa Alat"
                />

                {visibleCatalog.length === 0 ? (
                  <div className="py-9 px-4 rounded-xl bg-surface-container-low/50 border border-dashed border-outline-variant text-center font-body text-body-sm text-outline">
                    {catalogGroup === 'sewa-alat'
                      ? 'Belum ada peralatan sewa yang tersedia saat ini.'
                      : catalogGroup === 'bundling'
                        ? 'Belum ada paket bundling yang tersedia saat ini.'
                        : 'Belum ada layanan jasa yang tersedia saat ini.'}
                  </div>
                ) : (
                  <div
                    key={catalogGroup}
                    className="tab-panel-enter grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch"
                  >
                    {visibleCatalog.map((item) => {
                      const hasDiscount =
                        typeof item.original_price === 'number' && item.original_price > item.price;
                      const inCartEntry = cart.find((c) => c.id === item.id);
                      const isRecentlyAdded = Boolean(recentlyAddedIds[item.id]);
                      const fallbackIcon =
                        catalogGroup === 'sewa-alat'
                          ? 'photo_camera'
                          : catalogGroup === 'bundling'
                            ? 'inventory_2'
                            : 'movie_edit';

                      return (
                        <div
                          key={item.id}
                          className={`group card-motion-sm studio-spotlight rounded-xl p-4 border flex flex-col justify-between gap-3.5 h-full transition-all duration-200 ${
                            inCartEntry
                              ? 'bg-surface border-primary/50 shadow-[0_8px_22px_-18px_rgba(0,83,219,0.35)]'
                              : 'bg-surface-container-low/45 hover:bg-surface border-outline-variant/85 hover:border-primary/45'
                          }`}
                        >
                          {/* Top: Icon + Title + Subtitle/Estimate */}
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
                                inCartEntry
                                  ? 'bg-surface-container-high/90 border-primary/25 text-primary'
                                  : 'bg-surface border-outline-variant/80 text-primary group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary'
                              }`}
                            >
                              <span
                                className="material-symbols-outlined text-[19px]"
                                aria-hidden="true"
                              >
                                {item.icon || fallbackIcon}
                              </span>
                            </span>
                            <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                              <span className="font-headline text-title-sm sm:text-[15px] text-on-surface group-hover:text-primary leading-snug line-clamp-2 break-words transition-colors">
                                {item.title}
                              </span>
                              {(item.estimate || item.subtitle) && (
                                <span className="font-body text-xs text-outline truncate">
                                  {item.estimate || item.subtitle}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Bottom: Retail Price Hierarchy + Tactile Action Button */}
                          <div className="pt-3 border-t border-outline-variant/60 flex items-end justify-between gap-2.5">
                            <div className="flex flex-col min-w-0">
                              {hasDiscount && item.original_price && (
                                <span className="font-body text-[11px] text-outline line-through tabular-nums leading-tight">
                                  {formatRupiah(item.original_price)}
                                </span>
                              )}
                              <div className="flex flex-wrap items-baseline gap-1">
                                <span className="font-headline text-title-sm sm:text-title-md text-primary tabular-nums leading-tight">
                                  {formatRupiah(item.price)}
                                </span>
                                {item.unit_label && (
                                  <span className="font-body text-[11px] text-outline">
                                    {item.unit_label}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleAddWithAnimation(item, e.currentTarget)}
                              className={`btn-motion shrink-0 h-[38px] inline-flex items-center justify-center gap-1 rounded-lg px-3.5 font-body text-xs sm:text-label-lg border transition-all ${
                                isRecentlyAdded
                                  ? 'cart-btn-confirmed bg-primary text-on-primary border-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.55)]'
                                  : inCartEntry
                                    ? 'bg-primary text-on-primary border-primary hover:bg-primary-container hover:text-on-primary-container shadow-[0_6px_14px_-8px_rgba(0,83,219,0.5)]'
                                    : 'bg-surface text-primary border-primary/45 hover:bg-primary hover:text-on-primary hover:border-primary shadow-[0_4px_12px_-10px_rgba(0,83,219,0.35)]'
                              }`}
                            >
                              <span
                                className={`material-symbols-outlined text-[17px] ${
                                  isRecentlyAdded ? 'animate-badge-pop' : ''
                                }`}
                                aria-hidden="true"
                              >
                                {isRecentlyAdded ? 'check' : 'add'}
                              </span>
                              <span>
                                {isRecentlyAdded
                                  ? copy.checkout_added_cta || 'Masuk'
                                  : copy.checkout_add_cta || 'Tambah'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Reveal>
            </div>

            {/* 2. Active Cart Items */}
            <Reveal
              variant="fade-up"
              delay={90}
              className="bg-surface border border-outline-variant/90 rounded-xl p-5 sm:p-6 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.22)] flex flex-col gap-5"
            >
              {/* Executive Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant/70">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    data-cart-target="checkout-cart"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-container-high/80 text-primary shrink-0"
                  >
                    <span
                      key={cartBoxBounceKey}
                      className={`material-symbols-outlined text-[21px] ${
                        cartBoxBounceKey > 0 ? 'cart-receive-bounce' : ''
                      }`}
                      aria-hidden="true"
                    >
                      shopping_bag
                    </span>
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h2 className="font-headline text-title-lg text-on-surface leading-snug">
                      {copy.checkout_cart_title}
                    </h2>
                    <p className="font-body text-xs sm:text-body-sm text-on-surface-variant leading-snug">
                      {resolvedItems.length === 0
                        ? 'Belum ada layanan yang dipilih'
                        : `${totalQty} item siap diproses · Atur jumlah atau hapus kapan saja`}
                    </p>
                  </div>
                </div>

                {resolvedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant/85 bg-surface-container-low/60 font-body text-xs sm:text-body-sm text-on-surface-variant hover:border-error/50 hover:bg-error/[0.04] hover:text-error transition-all active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete_sweep
                    </span>
                    <span>{copy.checkout_clear_cart_label || 'Kosongkan Keranjang'}</span>
                  </button>
                )}
              </div>

              {resolvedItems.length === 0 ? (
                <div className="rounded-xl bg-surface-container-low/45 border border-dashed border-outline-variant/90 py-9 sm:py-10 px-5 text-center flex flex-col items-center gap-2.5">
                  <span className="w-13 h-13 p-3 rounded-2xl bg-surface border border-outline-variant/80 shadow-sm text-primary/75 inline-flex items-center justify-center animate-auto-float-subtle">
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      shopping_bag
                    </span>
                  </span>
                  <p className="font-headline text-title-md text-on-surface pt-1">
                    {copy.checkout_empty_title}
                  </p>
                  <p className="font-body text-xs sm:text-body-sm text-on-surface-variant max-w-sm leading-relaxed">
                    {copy.checkout_empty_subtitle}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {resolvedItems.map((entry) => {
                    const isLanded = landedFlash?.id === entry.id;
                    const svc = catalogMap.get(entry.id);
                    const itemGroup = svc ? getCatalogGroup(svc) : 'jasa';
                    const fallbackIcon =
                      itemGroup === 'sewa-alat'
                        ? 'photo_camera'
                        : itemGroup === 'bundling'
                          ? 'inventory_2'
                          : 'movie_edit';

                    return (
                      <div
                        key={entry.id}
                        className="relative tab-panel-enter card-motion-sm studio-spotlight flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 p-4 bg-surface-container-low/45 hover:bg-surface border border-outline-variant/85 hover:border-primary/45 rounded-xl transition-all"
                      >
                        {isLanded && landedFlash && (
                          <span
                            key={landedFlash.key}
                            aria-hidden="true"
                            className="cart-row-landed pointer-events-none absolute inset-0 rounded-xl border-2 border-primary"
                          />
                        )}

                        <div className="flex items-start justify-between gap-3 min-w-0 flex-1">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span className="w-10 h-10 rounded-lg bg-surface border border-outline-variant/80 text-primary inline-flex items-center justify-center shrink-0">
                              <span
                                className="material-symbols-outlined text-[19px]"
                                aria-hidden="true"
                              >
                                {svc?.icon || fallbackIcon}
                              </span>
                            </span>
                            <div className="flex flex-col min-w-0 gap-0.5">
                              <span className="font-headline text-title-sm sm:text-title-md text-on-surface leading-snug break-words">
                                {svc?.title || entry.name}
                              </span>
                              <span className="font-body text-xs sm:text-body-sm text-outline tabular-nums">
                                {formatRupiah(entry.price)} {svc?.unit_label || '/ item'}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(entry.id)}
                            aria-label={`Hapus ${svc?.title || entry.name}`}
                            className="sm:hidden w-8 h-8 rounded-lg inline-flex items-center justify-center text-outline hover:text-error hover:bg-error/[0.06] transition-all shrink-0 active:scale-90"
                          >
                            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-outline-variant/60 shrink-0">
                          <div className="inline-flex items-center h-9 border border-outline-variant/90 rounded-lg bg-surface overflow-hidden shadow-[0_2px_6px_-4px_rgba(15,23,42,0.12)]">
                            <button
                              type="button"
                              onClick={() => updateQty(entry.id, -1)}
                              aria-label="Kurangi jumlah"
                              className="w-9 h-full inline-flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-low font-headline text-title-sm transition-colors active:scale-90"
                            >
                              −
                            </button>
                            <span
                              key={entry.qty}
                              className="animate-badge-pop min-w-[32px] text-center font-headline text-body-sm text-on-surface tabular-nums border-x border-outline-variant/60 leading-9"
                            >
                              {entry.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(entry.id, 1)}
                              aria-label="Tambah jumlah"
                              className="w-9 h-full inline-flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-low font-headline text-title-sm transition-colors active:scale-90"
                            >
                              +
                            </button>
                          </div>

                          <span className="font-headline text-title-sm sm:text-title-md text-primary sm:text-on-surface tabular-nums sm:min-w-[116px] text-right">
                            {formatRupiah(entry.price * entry.qty)}
                          </span>

                          <button
                            type="button"
                            onClick={() => removeItem(entry.id)}
                            aria-label={`Hapus ${svc?.title || entry.name}`}
                            className="hidden sm:inline-flex w-9 h-9 rounded-lg border border-transparent hover:border-error/30 hover:bg-error/[0.06] text-outline hover:text-error items-center justify-center transition-all active:scale-90"
                          >
                            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Clean Cart Subtotal Footer */}
                  <div className="pt-3.5 mt-1 border-t border-outline-variant/70 flex items-center justify-between gap-3">
                    <span className="font-body text-xs sm:text-body-sm text-on-surface-variant">
                      Subtotal ({totalQty} item)
                    </span>
                    <span className="font-headline text-title-md sm:text-title-lg text-primary tabular-nums">
                      {formatRupiah(totalAmount)}
                    </span>
                  </div>
                </div>
              )}
            </Reveal>

            {/* 3. Customer & Brief Details */}
            <div id="checkout-data-pemesan" className="scroll-mt-20 md:scroll-mt-24">
              <Reveal
                variant="fade-up"
                delay={140}
                className="bg-surface border border-outline-variant/90 rounded-xl p-5 sm:p-6 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.22)] flex flex-col gap-5"
              >
                {/* Header */}
                <div className="flex items-start gap-3 pb-4 border-b border-outline-variant/70">
                  <span className="w-10 h-10 rounded-lg bg-surface-container-high/80 text-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
                      assignment
                    </span>
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h2 className="font-headline text-title-lg text-on-surface leading-snug">
                      {copy.checkout_form_title}
                    </h2>
                    <p className="font-body text-xs sm:text-body-sm text-on-surface-variant leading-relaxed">
                      {copy.checkout_form_subtitle}
                    </p>
                  </div>
                </div>

                {/* Group 1: Identitas Pemesan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                      Nama Pemesan <span className="text-error">*</span>
                    </span>
                    <div className="relative">
                      <span
                        className={`material-symbols-outlined text-[19px] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                          errorField === 'customer_name' ? 'text-error' : 'text-outline'
                        }`}
                        aria-hidden="true"
                      >
                        person
                      </span>
                      <input
                        ref={customerNameRef}
                        type="text"
                        required
                        aria-invalid={errorField === 'customer_name'}
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (errorField === 'customer_name') {
                            setErrorField(null);
                            setErrorMsg(null);
                          }
                        }}
                        placeholder="Nama lengkap Anda"
                        className={`w-full h-[46px] pl-10 pr-3.5 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${
                          errorField === 'customer_name'
                            ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15 focus:border-error'
                            : 'bg-surface-container-low/55 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                        }`}
                      />
                    </div>
                    {errorField === 'customer_name' && (
                      <span className="flex items-center gap-1 font-body text-xs text-error">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          error
                        </span>
                        <span>Nama pemesan wajib diisi (minimal 2 karakter).</span>
                      </span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                      Nomor WhatsApp Anda <span className="text-error">*</span>
                    </span>
                    <div className="relative">
                      <span
                        className={`material-symbols-outlined text-[19px] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                          errorField === 'customer_phone' ? 'text-error' : 'text-outline'
                        }`}
                        aria-hidden="true"
                      >
                        call
                      </span>
                      <input
                        ref={customerPhoneRef}
                        type="tel"
                        required
                        aria-invalid={errorField === 'customer_phone'}
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          if (errorField === 'customer_phone') {
                            setErrorField(null);
                            setErrorMsg(null);
                          }
                        }}
                        placeholder="08xx-xxxx-xxxx"
                        className={`w-full h-[46px] pl-10 pr-3.5 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 tabular-nums focus:bg-surface focus:outline-none transition-all ${
                          errorField === 'customer_phone'
                            ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15 focus:border-error'
                            : 'bg-surface-container-low/55 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                        }`}
                      />
                    </div>
                    {errorField === 'customer_phone' && (
                      <span className="flex items-center gap-1 font-body text-xs text-error">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          error
                        </span>
                        <span>Masukkan nomor WhatsApp aktif Anda.</span>
                      </span>
                    )}
                  </label>
                </div>

                {/* Group 2: Jadwal, Materi & Brief Proyek */}
                <div className="pt-4 border-t border-outline-variant/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                      Target Selesai
                    </span>
                    <StudioSelect
                      value={deadline}
                      ariaLabel="Target Selesai"
                      options={deadlineOptions.map((opt) => ({ value: opt, label: opt }))}
                      onChange={(val) => setDeadline(val)}
                      className="w-full h-[46px] bg-surface-container-low/55 hover:bg-surface border border-outline-variant/90 hover:border-outline rounded-lg px-3.5 font-body text-body-sm sm:text-body-md text-on-surface transition-all"
                    />
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                      Link File Google Drive{' '}
                      <span className="font-normal text-outline">(Opsional)</span>
                    </span>
                    <div className="relative">
                      <span
                        className={`material-symbols-outlined text-[19px] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                          errorField === 'drive_link' ? 'text-error' : 'text-outline'
                        }`}
                        aria-hidden="true"
                      >
                        folder_shared
                      </span>
                      <input
                        ref={driveLinkRef}
                        type="url"
                        aria-invalid={errorField === 'drive_link'}
                        value={driveLink}
                        onChange={(e) => {
                          setDriveLink(e.target.value);
                          if (errorField === 'drive_link') {
                            setErrorField(null);
                            setErrorMsg(null);
                          }
                        }}
                        placeholder="https://drive.google.com/..."
                        className={`w-full h-[46px] pl-10 pr-3.5 rounded-lg border font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:outline-none transition-all ${
                          errorField === 'drive_link'
                            ? 'bg-error/[0.03] border-2 border-error ring-2 ring-error/15 focus:border-error'
                            : 'bg-surface-container-low/55 border-outline-variant/90 hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/15'
                        }`}
                      />
                    </div>
                  </label>

                  <label className="sm:col-span-2 flex flex-col gap-1.5">
                    <span className="font-body text-xs sm:text-body-sm font-semibold text-on-surface">
                      Catatan &amp; Referensi Brief{' '}
                      <span className="font-normal text-outline">(Opsional)</span>
                    </span>
                    <textarea
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={copy.checkout_notes_placeholder}
                      className="w-full bg-surface-container-low/55 hover:border-outline border border-outline-variant/90 rounded-lg px-3.5 py-3 font-body text-body-sm sm:text-body-md text-on-surface placeholder:text-outline/80 focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none resize-none leading-relaxed transition-all"
                    />
                    <span className="font-body text-[11px] text-outline">
                      Sertakan referensi gaya visual, rasio/durasi video, atau catatan khusus agar
                      tim kami dapat menyiapkan hasil lebih tepat.
                    </span>
                  </label>
                </div>
              </Reveal>
            </div>
          </div>

          {/* Right Column: Sticky Summary + Live WA Preview */}
          <Reveal
            variant="fade-left"
            delay={100}
            className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-24"
          >
            <div
              id="ringkasan-whatsapp"
              ref={summaryCardRef}
              className="card-motion-sm studio-spotlight bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-2 border-primary rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 md:gap-gutter-lg"
            >
              <header className="flex items-center justify-between gap-gutter-sm pb-4 border-b border-outline-variant">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {copy.checkout_summary_title}
                  </h2>
                </div>
                <span
                  className="material-symbols-outlined text-headline-lg text-primary animate-auto-icon-bob"
                  aria-hidden="true"
                >
                  receipt_long
                </span>
              </header>

              {/* Totals */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 font-body text-body-sm sm:text-body-md text-on-surface-variant">
                  <span>Subtotal Layanan</span>
                  <span className="font-headline text-title-md text-on-surface tabular-nums">
                    {formatRupiah(totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 font-body text-body-sm sm:text-body-md text-on-surface-variant">
                  <span>Estimasi DP Awal ({dpPercent}%)</span>
                  <span className="font-headline text-title-md text-primary tabular-nums">
                    {formatRupiah(dpAmount)}
                  </span>
                </div>
                <div className="pt-3 border-t border-outline-variant flex items-baseline justify-between gap-2">
                  <span className="font-headline text-title-md text-on-surface">Total Pesanan</span>
                  <span
                    key={totalAmount}
                    className="animate-badge-pop font-display text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums"
                  >
                    {formatRupiah(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Feedback / Order Confirmed */}
              {errorMsg && (
                <div
                  ref={alertBoxRef}
                  role="alert"
                  onClick={() => {
                    if (errorField && errorField !== 'general') {
                      guideToErrorField(errorField, errorMsg);
                    }
                  }}
                  className={`animate-hero-up p-3.5 rounded bg-error/10 border border-error/30 text-error font-body text-body-sm flex items-start justify-between gap-2 ${
                    errorField && errorField !== 'general' ? 'cursor-pointer hover:bg-error/15' : ''
                  }`}
                >
                  <span>{errorMsg}</span>
                  {errorField && errorField !== 'general' && (
                    <span className="shrink-0 font-label text-xs underline">Lihat kolom</span>
                  )}
                </div>
              )}

              {submittedOrder && (
                <div
                  role="status"
                  className="animate-hero-scale p-3.5 rounded bg-primary-container border border-primary flex flex-col gap-1.5 text-on-primary-container"
                >
                  <div className="flex items-center gap-gutter-xs font-headline text-title-md">
                    <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Pesanan {submittedOrder.orderCode} Tersimpan!</span>
                  </div>
                  <p className="font-body text-body-sm">
                    Pesanan Anda sudah tercatat di sistem ANINDITA. Jika jendela WhatsApp belum
                    terbuka otomatis, klik tautan berikut:
                  </p>
                  <a
                    href={submittedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 py-1 font-body text-label-lg text-primary underline"
                  >
                    <span>Buka WhatsApp Sekarang</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                </div>
              )}

              {/* Live WhatsApp Preview */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm sm:text-label-md text-on-surface-variant uppercase">
                  {copy.checkout_wa_preview_title}
                </span>
                <pre className="bg-surface border border-outline-variant rounded p-3.5 sm:p-gutter-md font-body text-xs sm:text-body-sm text-on-surface whitespace-pre-wrap break-words leading-relaxed max-h-64 sm:max-h-72 overflow-y-auto">
                  {waMessage}
                </pre>
              </div>

              {/* Anti-Bot Security Verification */}
              <div
                ref={verificationBoxRef}
                className={`bg-surface rounded-xl p-4 flex flex-col gap-3.5 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.22)] transition-all ${
                  errorField === 'verification'
                    ? 'border-2 border-error ring-4 ring-error/12'
                    : 'border border-outline-variant/90 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
                        errorField === 'verification'
                          ? 'bg-error/10 text-error'
                          : 'bg-surface-container-high/80 text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        verified_user
                      </span>
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-sm text-on-surface leading-snug">
                        Verifikasi Keamanan
                      </span>
                      <span className="font-body text-xs text-outline leading-snug">
                        Hitung singkat untuk melindungi pesanan Anda
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={loadChallenge}
                    disabled={challengeLoading}
                    title="Ganti soal verifikasi"
                    aria-label="Muat ulang soal verifikasi"
                    className="shrink-0 w-9 h-9 rounded-lg border border-outline-variant/80 bg-surface-container-low/70 text-on-surface-variant hover:border-primary hover:text-primary hover:bg-surface inline-flex items-center justify-center transition-all active:scale-95 disabled:opacity-50"
                  >
                    <span
                      className={`material-symbols-outlined text-[19px] ${
                        challengeLoading ? 'animate-spin' : ''
                      }`}
                      aria-hidden="true"
                    >
                      refresh
                    </span>
                  </button>
                </div>

                {/* Invisible Honeypot Trap for Bots */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="checkout-company-website">Website</label>
                  <input
                    id="checkout-company-website"
                    type="text"
                    name="company_website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Pixel-Aligned Challenge Graphic + Numeric Input Row */}
                <div className="grid grid-cols-12 gap-2.5 items-stretch">
                  <div className="col-span-7 h-[52px] rounded-lg border border-outline-variant/80 bg-surface-container-low flex items-center justify-center overflow-hidden px-1.5">
                    {challengeLoading && !challengeImage ? (
                      <div className="w-28 h-4 rounded bg-outline-variant/40 animate-pulse" />
                    ) : challengeImage ? (
                      <img
                        src={challengeImage}
                        alt="Soal verifikasi keamanan"
                        draggable={false}
                        className={`h-full w-full object-contain select-none pointer-events-none transition-opacity duration-200 ${
                          challengeLoading ? 'opacity-45' : 'opacity-100'
                        }`}
                      />
                    ) : (
                      <span className="font-body text-xs text-outline">Gagal memuat</span>
                    )}
                  </div>

                  <div className="col-span-5 relative">
                    <input
                      ref={verificationInputRef}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={4}
                      aria-invalid={errorField === 'verification'}
                      value={verificationAnswer}
                      onChange={(e) => {
                        setVerificationAnswer(e.target.value.replace(/[^\d-]/g, ''));
                        if (errorField === 'verification') {
                          setErrorField(null);
                          setErrorMsg(null);
                        }
                      }}
                      placeholder="Hasil"
                      aria-label="Jawaban verifikasi keamanan"
                      className={`w-full h-[52px] bg-surface-container-low/60 border rounded-lg px-3 font-headline text-title-lg text-center text-on-surface placeholder:font-body placeholder:text-body-sm placeholder:text-outline/80 focus:bg-surface focus:outline-none tabular-nums transition-all ${
                        errorField === 'verification'
                          ? 'border-2 border-error focus:border-error focus:ring-2 focus:ring-error/15'
                          : verificationAnswer.trim()
                            ? 'border-primary/70 bg-surface focus:border-primary focus:ring-2 focus:ring-primary/15'
                            : 'border-outline-variant/90 focus:border-primary focus:ring-2 focus:ring-primary/15'
                      }`}
                    />
                  </div>
                </div>

                {errorField === 'verification' && (
                  <p className="flex items-center gap-1.5 font-body text-xs text-error">
                    <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                      error
                    </span>
                    <span>Masukkan hasil hitungan yang sesuai untuk melanjutkan pesanan.</span>
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-body-sm text-on-surface-variant bg-surface/80 border border-outline-variant rounded px-3.5 py-2">
                  <span className="font-label text-label-sm uppercase text-outline">
                    Tujuan WhatsApp Admin
                  </span>
                  <span className="font-label text-label-md text-primary tabular-nums">
                    +{normalizeWaNumber(adminWaNumber)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting || cooldownSec > 0}
                  onClick={handleCheckoutWhatsApp}
                  className="btn-motion btn-auto-sheen min-h-[48px] w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>
                    {submitting
                      ? 'Menyimpan & Membuka WhatsApp...'
                      : cooldownSec > 0
                        ? `Tunggu ${cooldownSec} detik...`
                        : copy.checkout_submit_label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-motion min-h-[44px] w-full inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary hover:bg-surface-container-high"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    content_copy
                  </span>
                  <span>{copied ? 'Template Tersalin!' : copy.checkout_copy_label}</span>
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Mobile Sticky Bottom Checkout Bar (auto-hides when Ringkasan card is in view or keyboard open) */}
      {resolvedItems.length > 0 && (
        <div
          aria-hidden={summaryInView || mobileInputFocused ? true : undefined}
          className={`lg:hidden fixed bottom-[calc(6.85rem+env(safe-area-inset-bottom))] md:bottom-0 inset-x-3 md:inset-x-0 z-30 bg-surface/95 backdrop-blur-md border md:border-x-0 md:border-b-0 border-outline-variant rounded-xl md:rounded-none px-4 py-2.5 md:py-3 shadow-md md:shadow-sm transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            summaryInView || mobileInputFocused
              ? 'translate-y-[180%] opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[11px] sm:text-label-sm text-outline uppercase">
                {totalQty} Layanan · Total
              </span>
              <span className="font-headline text-title-md sm:text-title-lg text-primary tabular-nums truncate">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            <button
              type="button"
              disabled={submitting || cooldownSec > 0}
              onClick={handleCheckoutWhatsApp}
              className="btn-motion shrink-0 min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-body text-label-lg px-4 py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat
              </span>
              <span>
                {submitting
                  ? 'Mengirim...'
                  : cooldownSec > 0
                    ? `Tunggu ${cooldownSec}d`
                    : copy.checkout_mobile_cta || 'Checkout WA'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
