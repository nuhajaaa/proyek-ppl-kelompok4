'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { SafeImage } from '@/components/SafeImage';
import { Reveal, ScrollParallax } from '@/components/motion/MotionPrimitives';
import {
  CART_STORAGE_KEY,
  CART_UPDATED_EVENT,
  LEGACY_CART_STORAGE_KEY,
  dispatchFlyToCart,
} from '@/lib/cart';
import {
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  formatRupiah,
  normalizeWaNumber,
} from '@/lib/format';
import {
  DEFAULT_SITE_SETTINGS,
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
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<Record<string, boolean>>({});
  const [cartBoxBounceKey, setCartBoxBounceKey] = useState(0);
  const [landedFlash, setLandedFlash] = useState<{ id: string; key: number } | null>(null);
  const addedTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      .map((entry) => {
        const svc = catalogMap.get(entry.id);
        if (!svc) return null;
        return {
          id: svc.id,
          name: svc.package || svc.title,
          price: svc.price,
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

  async function handleCheckoutWhatsApp() {
    setErrorMsg(null);
    if (cooldownSec > 0) {
      setErrorMsg(`Mohon tunggu ${cooldownSec} detik sebelum mengirim pesanan berikutnya.`);
      return;
    }
    if (resolvedItems.length === 0) {
      setErrorMsg('Tambahkan minimal 1 layanan ke keranjang terlebih dahulu.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Nama pemesan dan Nomor WhatsApp Anda wajib diisi sebelum checkout.');
      return;
    }
    if (!challengeToken || !verificationAnswer.trim()) {
      setErrorMsg('Mohon selesaikan verifikasi keamanan anti-bot terlebih dahulu.');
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
        setErrorMsg(json.error || 'Gagal menyimpan pesanan.');
        if (typeof json.retry_after === 'number' && json.retry_after > 0) {
          setCooldownSec(json.retry_after);
        }
        if (json.code === 'CHALLENGE_FAILED' || res.status === 400) {
          loadChallenge();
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
      setErrorMsg('Terjadi kesalahan jaringan saat menyimpan pesanan. Silakan coba lagi.');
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

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-8 md:py-12 flex flex-col gap-4 md:gap-gutter-md">
          <div className="animate-hero-down flex flex-wrap items-center justify-between gap-2 md:gap-gutter-md">
            <Link
              href="/paket-harga"
              prefetch={false}
              className="group inline-flex items-center gap-gutter-xs py-1 font-body text-body-sm sm:text-label-lg text-primary hover:underline"
            >
              <span
                className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:-translate-x-1"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>{copy.checkout_back_label}</span>
            </Link>
          </div>

          <div className="flex flex-col gap-1.5 max-w-3xl">
            <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              {copy.checkout_title}
            </h1>
            <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-md text-on-surface text-pretty">
              {copy.checkout_subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Checkout Workspace */}
      <section
        className={`py-8 md:py-section bg-surface ${resolvedItems.length > 0 ? 'pb-28 lg:pb-section' : ''
          }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-xl items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col gap-6 md:gap-gutter-xl">
            {/* 1. Quick-Add Catalog */}
            <Reveal
              variant="fade-up"
              className="bg-surface-container-low border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-4 md:gap-gutter-md"
            >
              <div className="flex flex-wrap items-start sm:items-center justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-title-lg text-on-surface">
                    {copy.checkout_catalog_title}
                  </h2>
                  <p className="font-body text-body-sm text-outline">
                    {copy.checkout_catalog_subtitle}
                  </p>
                </div>
                <span
                  key={totalQty}
                  className="animate-badge-pop font-label text-label-sm sm:text-label-md text-primary tabular-nums shrink-0"
                >
                  {totalQty} Item di Keranjang
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-gutter-sm">
                {catalog.map((item) => {
                  const hasDiscount =
                    typeof item.original_price === 'number' && item.original_price > item.price;
                  return (
                    <div
                      key={item.id}
                      className="card-motion-sm studio-spotlight flex items-center justify-between gap-3 p-3.5 sm:p-gutter-md bg-surface border border-outline-variant hover:border-primary/60 rounded"
                    >
                      <div className="flex flex-col min-w-0 gap-0.5">
                        <span className="font-headline text-body-md sm:text-title-md text-on-surface line-clamp-2 leading-snug">
                          {item.package || item.title}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-body text-body-sm text-primary tabular-nums">
                            {formatRupiah(item.price)}
                          </span>
                          {hasDiscount && item.original_price && (
                            <span className="font-body text-xs text-outline line-through tabular-nums">
                              {formatRupiah(item.original_price)}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleAddWithAnimation(item, e.currentTarget)}
                        className={`btn-motion shrink-0 min-h-[40px] inline-flex items-center gap-1 rounded px-3 py-1.5 font-body text-label-lg border transition-colors ${recentlyAddedIds[item.id]
                          ? 'cart-btn-confirmed bg-primary text-on-primary border-primary'
                          : 'bg-surface-container text-primary border-primary hover:bg-primary hover:text-on-primary'
                          }`}
                      >
                        <span
                          className={`material-symbols-outlined text-title-md ${recentlyAddedIds[item.id] ? 'animate-badge-pop' : ''
                            }`}
                          aria-hidden="true"
                        >
                          {recentlyAddedIds[item.id] ? 'check' : 'add'}
                        </span>
                        <span>{recentlyAddedIds[item.id] ? 'Masuk' : 'Tambah'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </Reveal>

            {/* 2. Active Cart Items */}
            <Reveal
              variant="fade-up"
              delay={90}
              className="bg-surface border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-4 md:gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant">
                <div className="flex items-center gap-2.5">
                  <span
                    data-cart-target="checkout-cart"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-primary-container/80 text-primary border border-primary/25 shrink-0"
                  >
                    <span
                      key={cartBoxBounceKey}
                      className={`material-symbols-outlined text-title-md ${cartBoxBounceKey > 0 ? 'cart-receive-bounce' : ''
                        }`}
                      aria-hidden="true"
                    >
                      shopping_bag
                    </span>
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    {copy.checkout_cart_title}
                  </h2>
                </div>
                {resolvedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-body text-body-sm text-error hover:underline py-1"
                  >
                    Kosongkan Keranjang
                  </button>
                )}
              </div>

              {resolvedItems.length === 0 ? (
                <div className="py-8 sm:py-gutter-xl text-center flex flex-col items-center gap-2">
                  <span
                    className="material-symbols-outlined text-display-md text-outline animate-auto-float-subtle"
                    aria-hidden="true"
                  >
                    shopping_bag
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {copy.checkout_empty_title}
                  </p>
                  <p className="font-body text-body-sm text-outline">
                    {copy.checkout_empty_subtitle}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {resolvedItems.map((entry) => {
                    const isLanded = landedFlash?.id === entry.id;
                    return (
                      <div
                        key={entry.id}
                        className="relative tab-panel-enter card-motion-sm studio-spotlight flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 sm:p-gutter-md bg-surface-container-low border border-outline-variant hover:border-primary/50 rounded"
                      >
                        {isLanded && landedFlash && (
                          <span
                            key={landedFlash.key}
                            aria-hidden="true"
                            className="cart-row-landed pointer-events-none absolute inset-0 rounded border-2 border-primary"
                          />
                        )}
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="flex flex-col min-w-0">
                            <span className="font-headline text-title-md text-on-surface">
                              {entry.name}
                            </span>
                            <span className="font-body text-body-sm text-outline tabular-nums">
                              {formatRupiah(entry.price)} / item
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(entry.id)}
                            aria-label={`Hapus ${entry.name}`}
                            className="sm:hidden p-1.5 text-outline hover:text-error transition-colors shrink-0 active:scale-90"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-gutter-md pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant/60">
                          <div className="inline-flex items-center border border-outline-variant rounded bg-surface">
                            <button
                              type="button"
                              onClick={() => updateQty(entry.id, -1)}
                              aria-label="Kurangi jumlah"
                              className="w-9 h-9 inline-flex items-center justify-center text-on-surface hover:text-primary font-headline transition-colors active:scale-90"
                            >
                              −
                            </button>
                            <span
                              key={entry.qty}
                              className="animate-badge-pop px-3 font-label text-label-md text-on-surface tabular-nums"
                            >
                              {entry.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(entry.id, 1)}
                              aria-label="Tambah jumlah"
                              className="w-9 h-9 inline-flex items-center justify-center text-on-surface hover:text-primary font-headline transition-colors active:scale-90"
                            >
                              +
                            </button>
                          </div>

                          <span className="font-headline text-title-md text-primary sm:text-on-surface tabular-nums sm:min-w-[115px] text-right">
                            {formatRupiah(entry.price * entry.qty)}
                          </span>

                          <button
                            type="button"
                            onClick={() => removeItem(entry.id)}
                            aria-label={`Hapus ${entry.name}`}
                            className="hidden sm:inline-flex p-1.5 text-outline hover:text-error transition-colors active:scale-90"
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Reveal>

            {/* 3. Customer & Brief Details */}
            <Reveal
              variant="fade-up"
              delay={140}
              className="bg-surface-container-low border border-outline-variant rounded-md p-4 sm:p-gutter-lg flex flex-col gap-5 md:gap-gutter-lg"
            >
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-title-lg text-on-surface">
                  {copy.checkout_form_title}
                </h2>
                <p className="font-body text-body-sm text-outline">
                  {copy.checkout_form_subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nama Pemesan *
                  </span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full min-h-[44px] bg-surface border border-outline-variant rounded px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Link File Google Drive
                  </span>
                  <input
                    type="url"
                    value={driveLink}
                    onChange={(e) => setDriveLink(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full min-h-[44px] bg-surface border border-outline-variant rounded px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Nomor WhatsApp Anda *
                  </span>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full min-h-[44px] bg-surface border border-outline-variant rounded px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Target Selesai
                  </span>
                  <select
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full min-h-[44px] bg-surface border border-outline-variant rounded px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  >
                    {deadlineOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Catatan / Referensi Brief
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={copy.checkout_notes_placeholder}
                    className="w-full bg-surface border border-outline-variant rounded px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0 resize-none"
                  />
                </label>
              </div>
            </Reveal>
          </div>

          {/* Right Column: Sticky Summary + Live WA Preview */}
          <Reveal
            variant="fade-left"
            delay={100}
            className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-24"
          >
            <div
              id="ringkasan-whatsapp"
              className="card-motion-sm studio-spotlight bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-2 border-primary rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 md:gap-gutter-lg"
            >
              <header className="flex items-center justify-between gap-gutter-sm pb-4 border-b border-outline-variant">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-primary uppercase">
                    {copy.checkout_summary_eyebrow}
                  </span>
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
                  role="alert"
                  className="animate-hero-up p-3.5 rounded bg-error/10 border border-error/30 text-error font-body text-body-sm"
                >
                  {errorMsg}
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
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-label text-label-sm sm:text-label-md text-on-surface-variant uppercase">
                    {copy.checkout_wa_preview_title}
                  </span>
                  <span className="font-label text-label-sm sm:text-label-md text-secondary">
                    Otomatis Terisi
                  </span>
                </div>
                <pre className="bg-surface border border-outline-variant rounded p-3.5 sm:p-gutter-md font-body text-xs sm:text-body-sm text-on-surface whitespace-pre-wrap break-words leading-relaxed max-h-64 sm:max-h-72 overflow-y-auto">
                  {waMessage}
                </pre>
              </div>

              {/* Anti-Bot Security Verification */}
              <div className="bg-surface border border-outline-variant rounded-md p-3.5 sm:p-gutter-md flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="material-symbols-outlined text-title-md text-primary"
                      aria-hidden="true"
                    >
                      verified_user
                    </span>
                    <span className="font-label text-label-sm sm:text-label-md text-on-surface uppercase">
                      Verifikasi Keamanan *
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={loadChallenge}
                    disabled={challengeLoading}
                    aria-label="Muat ulang soal verifikasi"
                    className="inline-flex items-center gap-1 font-body text-xs sm:text-body-sm text-primary hover:underline disabled:opacity-50"
                  >
                    <span
                      className={`material-symbols-outlined text-title-sm ${challengeLoading ? 'animate-spin' : ''
                        }`}
                      aria-hidden="true"
                    >
                      refresh
                    </span>
                    <span>Ganti Soal</span>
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

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="h-[56px] sm:w-[190px] shrink-0 rounded border border-outline-variant bg-surface-container-low flex items-center justify-center overflow-hidden">
                    {challengeImage ? (
                      <img
                        src={challengeImage}
                        alt="Soal verifikasi keamanan anti-bot"
                        draggable={false}
                        className="h-full w-auto max-w-full object-contain select-none pointer-events-none"
                      />
                    ) : (
                      <span className="font-body text-xs text-outline">Memuat kode...</span>
                    )}
                  </div>

                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    value={verificationAnswer}
                    onChange={(e) => setVerificationAnswer(e.target.value.replace(/[^\d-]/g, ''))}
                    placeholder="Ketik hasil angka"
                    aria-label="Jawaban verifikasi keamanan"
                    className="flex-1 min-w-0 min-h-[46px] bg-surface-container-low border border-outline-variant rounded px-3.5 py-2 font-headline text-title-md text-on-surface placeholder:font-body placeholder:text-body-sm placeholder:text-outline focus:border-primary focus:bg-surface focus:outline-none tabular-nums"
                  />
                </div>

                <p className="font-body text-xs text-outline">
                  Masukkan hasil penjumlahan/pengurangan di atas untuk memastikan pesanan dikirim
                  oleh manusia, bukan bot.
                </p>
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

      {/* Mobile Sticky Bottom Checkout Bar */}
      {resolvedItems.length > 0 && (
        <div className="animate-hero-up lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline-variant px-4 py-3 shadow-sm">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-sm text-outline uppercase">
                {totalQty} Layanan · Total
              </span>
              <span className="font-headline text-title-lg text-primary tabular-nums truncate">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            <a
              href="#ringkasan-whatsapp"
              className="btn-motion shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-body text-label-lg px-4 py-2.5 rounded border border-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat
              </span>
              <span>Checkout WA</span>
            </a>
          </div>
        </div>
      )}
    </>
  );
}
