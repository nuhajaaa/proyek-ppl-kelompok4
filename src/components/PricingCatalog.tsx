'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatRupiah } from '@/lib/format';
import type { FaqItem, ServiceItem } from '@/types/studio';

interface PricingCatalogProps {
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

export function PricingCatalog({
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
      <section className="bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin py-section text-center flex flex-col items-center gap-gutter-lg">
          <span className="font-label text-label-md text-primary uppercase bg-surface px-gutter-md py-gutter-xs rounded-full border border-outline-variant">
            {badge}
          </span>

          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface max-w-3xl text-balance">
            {title}
          </h1>

          <p className="font-body text-body-lg text-on-surface-variant max-w-2xl text-pretty">
            {subtitle}
          </p>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter kategori layanan"
            className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm"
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
                  className={`px-gutter-lg py-2 rounded-full font-body text-label-lg border transition-colors duration-state-change ${
                    selected
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Bundling Pricing Tiers */}
      <section className="py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs text-center max-w-2xl mx-auto">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Paket Bundling Favorit
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Dirancang untuk konten rutin mingguan maupun kampanye peluncuran produk baru.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {bundlingPackages.map((pkg) => (
              <article
                key={pkg.id}
                className={`h-full flex flex-col justify-between p-gutter-xl bg-surface-container rounded-md ${
                  pkg.is_popular ? 'border-2 border-primary' : 'border border-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-gutter-lg">
                  <header className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span
                        className={`font-label text-label-md uppercase ${
                          pkg.is_popular ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {pkg.subtitle || 'Paket Studio'}
                      </span>
                      {pkg.is_popular && (
                        <span className="font-label text-label-md bg-surface text-primary border border-primary px-gutter-sm py-gutter-xs rounded-full uppercase">
                          Paling Populer
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-headline-md text-on-surface">{pkg.title}</h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {pkg.short_desc}
                    </p>
                  </header>

                  <div className="pb-gutter-md border-b border-outline-variant flex items-baseline gap-gutter-xs">
                    <span
                      className={`font-display text-headline-lg-mobile md:text-headline-lg tabular-nums ${
                        pkg.is_popular ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {formatRupiah(pkg.price)}
                    </span>
                    <span className="font-body text-body-sm text-outline">
                      {pkg.unit_label || '/ paket'}
                    </span>
                  </div>

                  <ul
                    className={`flex flex-col gap-gutter-sm font-body text-body-md ${
                      pkg.is_popular ? 'text-on-surface' : 'text-on-surface-variant'
                    }`}
                  >
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-gutter-sm">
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

                <footer className="pt-gutter-xl">
                  <Link
                    href={`/checkout?add=${encodeURIComponent(pkg.id)}`}
                    className={`w-full inline-flex items-center justify-center gap-gutter-sm font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ${
                      pkg.is_popular
                        ? 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'
                        : 'bg-surface text-primary hover:bg-surface-container-high'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {pkg.is_popular ? 'add_shopping_cart' : 'shopping_cart_checkout'}
                    </span>
                    <span>{pkg.cta_label || `Pilih ${pkg.title}`}</span>
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Individual A La Carte Services Breakdown */}
      <section className="py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-md text-primary uppercase">Tarif Satuan</span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Rincian Layanan Per Jasa
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Butuh satu layanan spesifik? Pilih jasa satuan berikut sesuai kebutuhan proyek Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {filteredSatuan.map((item) => (
              <article
                key={item.id}
                className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg bg-surface border border-outline-variant rounded-md hover:border-primary transition-colors duration-state-change"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-md text-primary"
                      aria-hidden="true"
                    >
                      {item.icon || 'movie_edit'}
                    </span>
                    <span className="font-label text-label-md text-primary bg-surface-container px-gutter-sm py-gutter-xs rounded-full">
                      {item.estimate}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-lg text-on-surface">{item.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {item.short_desc}
                  </p>
                </div>

                <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-baseline gap-1">
                    <span className="font-headline text-title-md text-on-surface tabular-nums">
                      Mulai {formatRupiah(item.price)}
                    </span>
                    <span className="font-body text-body-sm text-outline">{item.unit_label}</span>
                  </div>
                  <Link
                    href={`/checkout?add=${encodeURIComponent(item.id)}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container text-primary border border-primary/40 font-body text-label-lg hover:bg-primary hover:text-on-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add
                    </span>
                    <span>Pesan</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-section-lg bg-surface">
        <div className="max-w-4xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="text-center flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Pertanyaan yang Sering Diajukan
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Informasi singkat seputar alur pengerjaan, revisi, dan pengiriman file akhir.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {faqs.map((faq, idx) => (
              <details
                key={faq.id}
                open={idx === 0}
                className="group bg-surface-container-low border border-outline-variant rounded-md p-gutter-lg"
              >
                <summary className="flex items-center justify-between gap-gutter-md cursor-pointer list-none font-headline text-title-lg text-on-surface">
                  <span>{faq.question}</span>
                  <span
                    className="material-symbols-outlined text-title-lg text-primary transition-transform duration-state-change group-open:rotate-180"
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </summary>
                <p className="mt-gutter-md font-body text-body-md text-on-surface-variant">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
