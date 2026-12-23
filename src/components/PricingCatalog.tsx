'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import type { FaqItem, ServiceItem } from '@/types/studio';

interface PricingCatalogProps {
  discountHighlights: ServiceItem[];
  bundlingPackages: ServiceItem[];
  satuanServices: ServiceItem[];
  faqs: FaqItem[];
  badge?: string;
  title?: string;
  subtitle?: string;
}

type FilterKey = 'all' | 'editing' | 'produksi' | '3d';

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Semua Paket' },
  { key: 'editing', label: 'Edit Video & Feed' },
  { key: 'produksi', label: 'Foto & Video' },
  { key: '3d', label: '3D Animasi' },
];

function getDiscountStats(item: ServiceItem) {
  const hasDiscount =
    typeof item.original_price === 'number' && item.original_price > item.price;
  if (!hasDiscount || !item.original_price) {
    return { hasDiscount: false, savings: 0, percent: 0 };
  }
  const savings = item.original_price - item.price;
  const percent = Math.round((savings / item.original_price) * 100);
  return { hasDiscount: true, savings, percent };
}

export function PricingCatalog({
  discountHighlights,
  bundlingPackages,
  satuanServices,
  faqs,
  badge = 'Paket & Harga Layanan',
  title = 'Pilih Paket Kreatif yang Tepat untuk Brand Anda',
  subtitle = 'Harga transparan tanpa biaya tersembunyi. Pilih paket bundling hemat atau layanan satuan mulai dari edit video, edit feed, fotografi, videografi, hingga animasi 3D.',
}: PricingCatalogProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const filteredSatuan = satuanServices.filter(
    (item) => activeFilter === 'all' || item.category === activeFilter
  );

  return (
    <>
      {/* Page Hero with Blue-to-White Gradient */}
      <section className="bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface bg-aurora-flow border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-10 md:py-section text-center flex flex-col items-center gap-4 md:gap-gutter-lg">
          <span className="animate-hero-down font-label text-label-md text-primary uppercase bg-surface px-gutter-md py-gutter-xs rounded-full border border-outline-variant">
            {badge}
          </span>

          <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface max-w-3xl text-balance">
            {title}
          </h1>

          <p className="animate-hero-up delay-150 font-body text-body-md sm:text-body-lg text-on-surface-variant max-w-2xl text-pretty">
            {subtitle}
          </p>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter kategori layanan"
            className="animate-hero-up delay-225 w-full flex sm:flex-wrap sm:justify-center items-center gap-2 pt-2 overflow-x-auto no-scrollbar pb-1"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`shrink-0 min-h-[40px] px-4 sm:px-gutter-lg py-2 rounded-full font-body text-label-lg border transition-all duration-200 active:scale-95 ${selected
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary hover:-translate-y-0.5'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Highlighted Discount Deals Section */}
      {discountHighlights.length > 0 && (
        <section className="py-12 md:py-section bg-gradient-to-b from-surface via-surface-container-low to-surface border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
            <Reveal
              variant="fade-up"
              className="flex flex-col md:flex-row md:items-end justify-between gap-3"
            >
              <div className="flex flex-col gap-1.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 w-fit font-label text-label-md text-on-primary bg-primary px-3 py-1 rounded-full uppercase">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    local_offer
                  </span>
                  <span>Promo &amp; Diskon Spesial</span>
                </span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface pt-1">
                  Highlight Harga Sedang Diskon
                </h2>
                <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant">
                  Ambil penawaran hemat pilihan untuk mempercepat produksi konten visual brand Anda.
                </p>
              </div>
              <span className="font-label text-label-sm sm:text-label-md text-primary bg-primary-container px-3 py-1.5 rounded-full w-fit uppercase">
                {discountHighlights.length} Penawaran Aktif
              </span>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-gutter-lg items-stretch">
              {discountHighlights.map((item, idx) => {
                const { hasDiscount, savings, percent } = getDiscountStats(item);
                const badgeText =
                  item.promo_badge || (percent > 0 ? `DISKON ${percent}%` : 'HARGA PROMO');
                const isCenterHighlight = idx === 1 && discountHighlights.length === 3;

                return (
                  <Reveal key={item.id} variant="zoom-in" delay={idx * 100} className="h-full">
                    <article
                      style={{ animationDelay: `${idx * 750}ms` }}
                      className={`group card-motion studio-spotlight h-full flex flex-col justify-between p-5 sm:p-gutter-xl rounded-md bg-gradient-to-b from-surface-container-high/80 via-surface-container-low to-surface ${isCenterHighlight
                        ? 'border-2 border-primary animate-auto-float-glow'
                        : 'border border-primary/50 hover:border-primary animate-auto-float-subtle'
                        }`}
                    >
                      <div className="flex flex-col gap-4 md:gap-gutter-md">
                        {/* Top Promo Badges */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-label text-label-sm bg-primary text-on-primary px-2.5 py-1 rounded-full uppercase">
                            {badgeText}
                          </span>
                          {hasDiscount && (
                            <span className="font-label text-label-sm bg-surface text-primary border border-primary/40 px-2.5 py-1 rounded-full tabular-nums">
                              Hemat {formatRupiah(savings)}
                            </span>
                          )}
                        </div>

                        {/* Title & Description */}
                        <div className="flex items-start gap-3">
                          <div
                            style={{ animationDelay: `${idx * 550}ms` }}
                            className="animate-auto-icon-bob icon-box-motion w-10 h-10 rounded bg-surface border border-outline-variant flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary"
                          >
                            <span
                              className="material-symbols-outlined text-title-lg"
                              aria-hidden="true"
                            >
                              {item.icon || 'local_offer'}
                            </span>
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                              {item.title}
                            </h3>
                            <span className="font-label text-label-sm text-secondary uppercase">
                              {item.estimate || item.category_label}
                            </span>
                          </div>
                        </div>

                        <p className="font-body text-body-sm text-on-surface-variant">
                          {item.short_desc}
                        </p>

                        {/* Price Display with Strikethrough Normal Price */}
                        <div className="pt-3 border-t border-outline-variant flex flex-col gap-1">
                          {hasDiscount && item.original_price && (
                            <div className="flex items-center gap-2">
                              <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                {formatRupiah(item.original_price)}
                              </span>
                              <span className="font-label text-label-sm text-primary bg-primary-container px-2 py-0.5 rounded-full tabular-nums">
                                -{percent}%
                              </span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <span className="font-display text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                              {formatRupiah(item.price)}
                            </span>
                            <span className="font-body text-body-sm text-outline">
                              {item.unit_label || '/ layanan'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <footer className="pt-5">
                        <Link
                          href={`/checkout?add=${encodeURIComponent(item.id)}`}
                          className={`btn-motion min-h-[46px] w-full inline-flex items-center justify-center gap-2 font-body text-label-lg px-gutter-lg py-3 rounded border border-primary ${isCenterHighlight
                            ? 'btn-auto-sheen bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'
                            : 'bg-surface text-primary hover:bg-primary hover:text-on-primary'
                            }`}
                        >
                          <span
                            className="material-symbols-outlined text-title-md"
                            aria-hidden="true"
                          >
                            add_shopping_cart
                          </span>
                          <span>Ambil Harga Promo</span>
                        </Link>
                      </footer>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Bundling Pricing Tiers (shown when bundling packages exist) */}
      {bundlingPackages.length > 0 && (
        <section className="py-12 md:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-gutter-xl">
            <Reveal variant="fade-up" className="flex flex-col gap-2 text-center max-w-2xl mx-auto">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Paket Bundling Favorit
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Dirancang untuk konten rutin mingguan maupun kampanye peluncuran produk baru.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-gutter-lg items-stretch">
              {bundlingPackages.map((pkg, idx) => {
                const { hasDiscount, percent } = getDiscountStats(pkg);
                return (
                  <Reveal key={pkg.id} variant="fade-up" delay={idx * 90} className="h-full">
                    <article
                      className={`group card-motion studio-spotlight h-full flex flex-col justify-between p-5 sm:p-gutter-xl bg-surface-container hover:bg-surface rounded-md ${pkg.is_popular ? 'border-2 border-primary' : 'border border-outline-variant hover:border-primary'
                        }`}
                    >
                      <div className="flex flex-col gap-5 md:gap-gutter-lg">
                        <header className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`font-label text-label-md uppercase ${pkg.is_popular ? 'text-primary' : 'text-secondary'
                                }`}
                            >
                              {pkg.subtitle || 'Paket Studio'}
                            </span>
                            {pkg.is_popular ? (
                              <span className="font-label text-label-sm sm:text-label-md bg-surface text-primary border border-primary px-2.5 py-0.5 rounded-full uppercase">
                                Paling Populer
                              </span>
                            ) : hasDiscount ? (
                              <span className="font-label text-label-sm bg-primary text-on-primary px-2.5 py-0.5 rounded-full uppercase">
                                {pkg.promo_badge || `Diskon ${percent}%`}
                              </span>
                            ) : null}
                          </div>
                          <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary transition-colors">
                            {pkg.title}
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {pkg.short_desc}
                          </p>
                        </header>

                        <div className="pb-4 md:pb-gutter-md border-b border-outline-variant flex flex-col gap-1">
                          {hasDiscount && pkg.original_price && (
                            <div className="flex items-center gap-2">
                              <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                {formatRupiah(pkg.original_price)}
                              </span>
                              <span className="font-label text-label-sm bg-primary-container text-primary px-2 py-0.5 rounded-full tabular-nums">
                                -{percent}%
                              </span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <span
                              className={`font-display text-headline-lg-mobile md:text-headline-lg tabular-nums ${pkg.is_popular ? 'text-primary' : 'text-on-surface'
                                }`}
                            >
                              {formatRupiah(pkg.price)}
                            </span>
                            <span className="font-body text-body-sm text-outline">
                              {pkg.unit_label || '/ paket'}
                            </span>
                          </div>
                        </div>

                        <ul
                          className={`flex flex-col gap-2.5 font-body text-body-sm sm:text-body-md ${pkg.is_popular ? 'text-on-surface' : 'text-on-surface-variant'
                            }`}
                        >
                          {pkg.features.map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2.5">
                              <span
                                className="material-symbols-outlined text-title-md text-primary shrink-0 mt-0.5"
                                aria-hidden="true"
                              >
                                check_circle
                              </span>
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <footer className="pt-6 md:pt-gutter-xl">
                        <Link
                          href={`/checkout?add=${encodeURIComponent(pkg.id)}`}
                          className={`btn-motion min-h-[46px] w-full inline-flex items-center justify-center gap-gutter-sm font-body text-label-lg px-gutter-lg py-3 rounded border border-primary ${pkg.is_popular
                            ? 'btn-auto-sheen bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'
                            : 'bg-surface text-primary hover:bg-surface-container-high'
                            }`}
                        >
                          <span
                            className="material-symbols-outlined text-title-md"
                            aria-hidden="true"
                          >
                            {pkg.is_popular ? 'add_shopping_cart' : 'shopping_cart_checkout'}
                          </span>
                          <span>{pkg.cta_label || `Pilih ${pkg.title}`}</span>
                        </Link>
                      </footer>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Individual A La Carte Services Breakdown */}
      <section className="py-12 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high bg-aurora-flow border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-gutter-xl">
          <Reveal variant="fade-up" className="flex flex-col gap-1.5 max-w-2xl">
            <span className="font-label text-label-md text-primary uppercase">Tarif Satuan</span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Rincian Layanan Per Jasa
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Butuh satu layanan spesifik? Pilih jasa satuan berikut sesuai kebutuhan proyek Anda.
            </p>
          </Reveal>

          <div
            key={activeFilter}
            className="tab-panel-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-gutter-lg items-stretch"
          >
            {filteredSatuan.map((item, idx) => {
              const { hasDiscount, percent } = getDiscountStats(item);
              return (
                <article
                  key={item.id}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="animate-hero-up group card-motion studio-spotlight h-full flex flex-col justify-between gap-4 p-5 md:p-gutter-lg bg-surface border border-outline-variant rounded-md hover:border-primary"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ animationDelay: `${idx * 420}ms` }}
                        className="animate-auto-icon-bob icon-box-motion material-symbols-outlined text-headline-md text-primary"
                        aria-hidden="true"
                      >
                        {item.icon || 'movie_edit'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {hasDiscount && (
                          <span className="font-label text-label-sm bg-primary text-on-primary px-2 py-0.5 rounded-full tabular-nums">
                            -{percent}%
                          </span>
                        )}
                        <span className="font-label text-label-sm sm:text-label-md text-primary bg-surface-container px-2.5 py-1 rounded-full">
                          {item.estimate}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.short_desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col">
                      {hasDiscount && item.original_price && (
                        <span className="font-body text-xs text-outline line-through tabular-nums">
                          {formatRupiah(item.original_price)}
                        </span>
                      )}
                      <div className="flex flex-wrap items-baseline gap-1">
                        <span className="font-headline text-title-md text-on-surface tabular-nums">
                          Mulai {formatRupiah(item.price)}
                        </span>
                        <span className="font-body text-body-sm text-outline">
                          {item.unit_label}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/checkout?add=${encodeURIComponent(item.id)}`}
                      className="btn-motion min-h-[38px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-surface-container text-primary border border-primary/40 font-body text-label-lg hover:bg-primary hover:text-on-primary"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        add
                      </span>
                      <span>Pesan</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-12 md:py-section-lg bg-surface">
        <div className="max-w-4xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-gutter-xl">
          <Reveal variant="fade-up" className="text-center flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Pertanyaan yang Sering Diajukan
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Informasi singkat seputar alur pengerjaan, revisi, dan pengiriman file akhir.
            </p>
          </Reveal>

          <div className="flex flex-col gap-3 md:gap-gutter-md">
            {faqs.map((faq, idx) => (
              <Reveal key={faq.id} variant="fade-up" delay={idx * 65}>
                <details
                  open={idx === 0}
                  className="group card-motion-sm studio-spotlight bg-surface-container-low border border-outline-variant hover:border-primary/60 open:bg-surface rounded-md p-4 sm:p-gutter-lg"
                >
                  <summary className="flex items-start justify-between gap-3 cursor-pointer list-none font-headline text-title-md sm:text-title-lg text-on-surface">
                    <span>{faq.question}</span>
                    <span
                      className="material-symbols-outlined text-title-lg text-primary shrink-0 mt-0.5 transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </summary>
                  <p className="mt-3 md:mt-gutter-md font-body text-body-sm sm:text-body-md text-on-surface-variant animate-hero-up">
                    {faq.answer}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
