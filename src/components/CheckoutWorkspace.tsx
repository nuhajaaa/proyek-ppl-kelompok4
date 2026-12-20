'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  formatRupiah,
  normalizeWaNumber,
} from '@/lib/format';
import type { OrderCartItem, ServiceItem } from '@/types/studio';

interface CheckoutWorkspaceProps {
  catalog: ServiceItem[];
  adminWaNumber: string;
  badge?: string;
  title?: string;
  subtitle?: string;
}

interface CartEntry {
  id: string;
  qty: number;
}

const STORAGE_KEY = 'anindita_cart_v1';

export function CheckoutWorkspace({
  catalog,
  adminWaNumber,
  badge = 'Checkout WhatsApp',
  title = 'Keranjang Layanan & Pesan via WhatsApp',
  subtitle = 'Pilih paket atau layanan satuan ke dalam keranjang, isi detail singkat proyek Anda, lalu simpan pesanan otomatis ke sistem & kirim langsung ke WhatsApp admin ANINDITA.',
}: CheckoutWorkspaceProps) {
  const searchParams = useSearchParams();
  const addParam = searchParams.get('add');

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deadline, setDeadline] = useState('Normal (5–7 Hari Kerja)');
  const [notes, setNotes] = useState('');

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderCode: string;
    whatsappUrl: string;
    total: number;
  } | null>(null);

  const catalogMap = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  // Hydrate cart from localStorage + handle ?add=<serviceId>
  useEffect(() => {
    let initial: CartEntry[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          initial = parsed.filter(
            (e: unknown): e is CartEntry =>
              Boolean(e && typeof e === 'object' && 'id' in e && 'qty' in e) &&
              catalogMap.has((e as CartEntry).id)
          );
        }
      }
    } catch {
      initial = [];
    }

    if (initial.length === 0 && !addParam) {
      // Friendly default selection matching design preview
      const defaults = ['studio-populer', '3d-logo'].filter((id) => catalogMap.has(id));
      initial = defaults.map((id) => ({ id, qty: 1 }));
    }

    if (addParam && catalogMap.has(addParam)) {
      const existing = initial.find((item) => item.id === addParam);
      if (existing) {
        existing.qty += 1;
      } else {
        initial.push({ id: addParam, qty: 1 });
      }
    }

    setCart(initial);
    setHydrated(true);
  }, [addParam, catalogMap]);

  // Persist cart and notify SiteHeader badge
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      window.dispatchEvent(new Event('anindita-cart-updated'));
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
  const dpAmount = Math.round(totalAmount * 0.5);

  const waMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage({
        orderCode: submittedOrder?.orderCode,
        items: resolvedItems,
        totalAmount,
        dpAmount,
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
      if (found) {
        return prev.map((c) => (c.id === id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { id, qty: 1 }];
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
    if (resolvedItems.length === 0) {
      setErrorMsg('Tambahkan minimal 1 layanan ke keranjang terlebih dahulu.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Nama pemesan dan Nomor WhatsApp Anda wajib diisi sebelum checkout.');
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
          items: resolvedItems.map((item) => ({ id: item.id, qty: item.qty })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (waPopup && !waPopup.closed) waPopup.close();
        setErrorMsg(json.error || 'Gagal menyimpan pesanan.');
        return;
      }

      const finalMessage: string =
        json.whatsapp_message ||
        buildWhatsAppOrderMessage({
          orderCode: json.order.order_code,
          items: resolvedItems,
          totalAmount: json.order.total,
          dpAmount: json.order.dp_amount,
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
      {/* Page Header (Blue-to-White Gradient) */}
      <section className="bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <Link
              href="/paket-harga"
              className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Kembali ke Paket &amp; Harga</span>
            </Link>
            <span className="font-label text-label-md text-primary bg-surface px-gutter-md py-gutter-xs rounded-full border border-outline-variant uppercase">
              {badge}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs max-w-3xl">
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              {title}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              {subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Checkout Workspace */}
      <section className="py-section bg-surface">
        <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
            {/* 1. Quick-Add Catalog */}
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Tambah Layanan ke Keranjang
                  </h2>
                  <p className="font-body text-body-sm text-outline">
                    Klik tombol tambah untuk memasukkan layanan kreatif ke pesanan Anda.
                  </p>
                </div>
                <span className="font-label text-label-md bg-surface text-primary border border-primary px-gutter-md py-gutter-xs rounded-full tabular-nums">
                  {totalQty} Item di Keranjang
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {catalog.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-gutter-sm p-gutter-md bg-surface border border-outline-variant rounded"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-md text-on-surface truncate">
                        {item.package || item.title}
                      </span>
                      <span className="font-body text-body-sm text-primary tabular-nums">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addItem(item.id)}
                      className="shrink-0 inline-flex items-center gap-gutter-xs bg-surface-container text-primary border border-primary rounded px-gutter-sm py-1.5 font-body text-label-lg hover:bg-primary hover:text-on-primary transition-colors duration-state-change"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        add
                      </span>
                      <span>Tambah</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Active Cart Items */}
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant">
                <h2 className="font-headline text-title-lg text-on-surface">
                  Keranjang Pesanan Anda
                </h2>
                {resolvedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-body text-body-sm text-error hover:underline"
                  >
                    Kosongkan Keranjang
                  </button>
                )}
              </div>

              {resolvedItems.length === 0 ? (
                <div className="py-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-display-md text-outline"
                    aria-hidden="true"
                  >
                    shopping_bag
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Keranjang Anda masih kosong.
                  </p>
                  <p className="font-body text-body-sm text-outline">
                    Pilih layanan di atas untuk mulai membuat pesanan WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {resolvedItems.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-gutter-md p-gutter-md bg-surface-container-low border border-outline-variant rounded"
                    >
                      <div className="flex flex-col">
                        <span className="font-headline text-title-md text-on-surface">
                          {entry.name}
                        </span>
                        <span className="font-body text-body-sm text-outline tabular-nums">
                          {formatRupiah(entry.price)} / item
                        </span>
                      </div>

                      <div className="flex items-center gap-gutter-md">
                        <div className="inline-flex items-center border border-outline-variant rounded bg-surface">
                          <button
                            type="button"
                            onClick={() => updateQty(entry.id, -1)}
                            aria-label="Kurangi jumlah"
                            className="w-8 h-8 inline-flex items-center justify-center text-on-surface hover:text-primary"
                          >
                            -
                          </button>
                          <span className="px-gutter-sm font-label text-label-md text-on-surface tabular-nums">
                            {entry.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(entry.id, 1)}
                            aria-label="Tambah jumlah"
                            className="w-8 h-8 inline-flex items-center justify-center text-on-surface hover:text-primary"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-headline text-title-md text-on-surface tabular-nums min-w-[115px] text-right">
                          {formatRupiah(entry.price * entry.qty)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItem(entry.id)}
                          aria-label="Hapus item"
                          className="text-outline hover:text-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Customer & Brief Details */}
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-title-lg text-on-surface">
                  Detail Pemesan &amp; Brief
                </h2>
                <p className="font-body text-body-sm text-outline">
                  Data di bawah otomatis mengisi template chat WhatsApp dan tercatat di dashboard
                  admin ANINDITA.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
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
                    className="w-full bg-surface border border-outline-variant rounded px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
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
                    className="w-full bg-surface border border-outline-variant rounded px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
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
                    className="w-full bg-surface border border-outline-variant rounded px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    Target Selesai
                  </span>
                  <select
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-surface border border-outline-variant rounded px-gutter-md py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  >
                    <option value="Normal (5–7 Hari Kerja)">Normal (5–7 Hari Kerja)</option>
                    <option value="Ekspres (2–3 Hari Kerja)">Ekspres (2–3 Hari Kerja)</option>
                    <option value="Jadwal Fleksibel">Jadwal Fleksibel</option>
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
                    placeholder="Tulis nuansa warna, referensi video, atau detail logo 3D yang diinginkan..."
                    className="w-full bg-surface border border-outline-variant rounded px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-0 resize-none"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Summary + Live WA Preview */}
          <div id="ringkasan-whatsapp" className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-24">
            <div className="bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-2 border-primary rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
              <header className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-primary uppercase">
                    Ringkasan Pesanan
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface">Total Estimasi</h2>
                </div>
                <span className="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">
                  receipt_long
                </span>
              </header>

              {/* Totals */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between font-body text-body-md text-on-surface-variant">
                  <span>Subtotal Layanan</span>
                  <span className="font-headline text-title-md text-on-surface tabular-nums">
                    {formatRupiah(totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between font-body text-body-md text-on-surface-variant">
                  <span>Estimasi DP Awal (50%)</span>
                  <span className="font-headline text-title-md text-primary tabular-nums">
                    {formatRupiah(dpAmount)}
                  </span>
                </div>
                <div className="pt-gutter-sm border-t border-outline-variant flex items-baseline justify-between">
                  <span className="font-headline text-title-md text-on-surface">Total Pesanan</span>
                  <span className="font-display text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                    {formatRupiah(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Feedback / Order Confirmed */}
              {errorMsg && (
                <div
                  role="alert"
                  className="p-gutter-md rounded bg-error/10 border border-error/30 text-error font-body text-body-sm"
                >
                  {errorMsg}
                </div>
              )}

              {submittedOrder && (
                <div
                  role="status"
                  className="p-gutter-md rounded bg-primary-container border border-primary flex flex-col gap-gutter-xs text-on-primary-container"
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
                    className="inline-flex items-center gap-1 font-body text-label-lg text-primary underline"
                  >
                    <span>Buka WhatsApp Sekarang</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                </div>
              )}

              {/* Live WhatsApp Preview */}
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface-variant uppercase">
                    Pratinjau Template Chat WhatsApp
                  </span>
                  <span className="font-label text-label-md text-secondary">Otomatis Terisi</span>
                </div>
                <pre className="bg-surface border border-outline-variant rounded p-gutter-md font-body text-body-sm text-on-surface whitespace-pre-wrap break-words leading-relaxed max-h-72 overflow-y-auto">
                  {waMessage}
                </pre>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between text-body-sm text-on-surface-variant bg-surface/80 border border-outline-variant rounded px-gutter-md py-2">
                  <span className="font-label text-label-sm uppercase text-outline">
                    Tujuan WhatsApp Admin
                  </span>
                  <span className="font-label text-label-md text-primary tabular-nums">
                    +{normalizeWaNumber(adminWaNumber)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCheckoutWhatsApp}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3.5 rounded border border-primary transition-colors duration-state-change hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>
                    {submitting ? 'Menyimpan & Membuka WhatsApp...' : 'Kirim Pesanan ke WhatsApp'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change hover:bg-surface-container-high"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    content_copy
                  </span>
                  <span>{copied ? 'Template Tersalin!' : 'Salin Template Chat'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
