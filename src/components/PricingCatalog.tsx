'use client';

import { useState } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';
import { DiscountHighlightCarousel } from '@/components/DiscountHighlightCarousel';
import { SafeImage } from '@/components/SafeImage';
import { Reveal, ScrollParallax } from '@/components/motion/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import {
  DEFAULT_SITE_SETTINGS,
  type FaqItem,
  type PagesCopyConfig,
  type ServiceItem,
  type SiteMediaConfig,
} from '@/types/studio';

interface PricingCatalogProps {
  discountHighlights: ServiceItem[];
  bundlingPackages: ServiceItem[];
  satuanServices: ServiceItem[];
  faqs: FaqItem[];
  fallbackMedia?: SiteMediaConfig;
  heroBg?: string;
  pagesCopy?: PagesCopyConfig;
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
  fallbackMedia,
  heroBg,
  pagesCopy = DEFAULT_SITE_SETTINGS.pages_copy,
}: PricingCatalogProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const resolvedHeroBg = heroBg || fallbackMedia?.pricing_hero_bg || fallbackMedia?.hero_bg || '';
  const copy = pagesCopy;

  const filteredSatuan = satuanServices.filter(
    (item) => activeFilter === 'all' || item.category === activeFilter
  );

  return (
    <>
      {/* Page Hero with Background Photo & Editorial Overlay */}
      <section className="relative overflow-hidden bg-surface border-b border-outline-variant">
        <div className="absolute inset-0 overflow-hidden">
          <ScrollParallax speed={0.14} className="w-full h-full">
            <SafeImage
              src={resolvedHeroBg}
              alt="Latar belakang halaman paket dan harga layanan ANINDITA"
              className="w-full h-full object-cover animate-ken-burns"
              fallbackIcon="sell"
              fallbackLabel=""
            />
          </ScrollParallax>
          <div className="absolute inset-0 bg-gradient-to-b from-surface-container-high/78 via-surface/80 to-surface" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-8 md:py-section text-center flex flex-col items-center gap-3.5 md:gap-gutter-lg">
          <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface max-w-3xl text-balance">
            {copy.pricing_title}
          </h1>

          <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-lg text-on-surface max-w-2xl text-pretty leading-relaxed">
            {copy.pricing_subtitle}
          </p>

          {/* Category Filter Tabs — Visible 2x2 grid on mobile (no cut-off scroll), centered row on sm+ */}
          <div
            role="tablist"
            aria-label="Filter kategori layanan"
            className="animate-hero-up delay-225 w-full grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center items-center gap-2 pt-1 sm:pt-2"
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
                  className={`min-h-[42px] px-3 sm:px-gutter-lg py-2 rounded-full font-body text-xs sm:text-label-lg border transition-all duration-200 active:scale-95 text-center ${selected
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface/95 backdrop-blur-sm text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary hover:-translate-y-0.5'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Highlighted Discount Deals — Animated 3D Center-Focus Carousel */}
      <div id="promo-diskon">
        <DiscountHighlightCarousel
          items={discountHighlights}
          fallbackMedia={fallbackMedia}
          title={copy.pricing_discount_title}
          subtitle={copy.pricing_discount_subtitle}
          ctaLabel={copy.pricing_discount_cta}
        />
      </div>

      {/* Bundling Pricing Tiers (shown when bundling packages exist) */}
      {bundlingPackages.length > 0 && (
        <section id="paket-bundling" className="py-9 md:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
            <Reveal variant="fade-up" className="flex flex-col gap-2 text-center max-w-2xl mx-auto">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                {copy.pricing_bundling_title}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {copy.pricing_bundling_subtitle}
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
                          <span
                            className={`font-label text-label-md uppercase ${pkg.is_popular ? 'text-primary' : 'text-secondary'
                              }`}
                          >
                            {pkg.subtitle || 'Paket Studio'}
                          </span>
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
                              <span className="font-label text-label-sm text-primary tabular-nums">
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
                        <AddToCartButton
                          serviceId={pkg.id}
                          title={pkg.package || pkg.title}
                          price={pkg.price}
                          imageUrl={pkg.media_url}
                          icon={pkg.icon || 'add_shopping_cart'}
                          addedLabel="Masuk Keranjang"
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
                        </AddToCartButton>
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
      <section id="layanan-satuan" className="py-9 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high bg-aurora-flow border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
          <Reveal variant="fade-up" className="flex flex-col gap-1.5 max-w-2xl">
            <span className="font-label text-label-md text-primary uppercase">
              {copy.pricing_satuan_eyebrow}
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {copy.pricing_satuan_title}
            </h2>
            <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant">
              {copy.pricing_satuan_subtitle}
            </p>
          </Reveal>

          <div
            key={activeFilter}
            className="tab-panel-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 md:gap-gutter-lg items-stretch"
          >
            {filteredSatuan.map((item, idx) => {
              const { hasDiscount, percent } = getDiscountStats(item);
              return (
                <article
                  key={item.id}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="animate-hero-up group card-motion studio-spotlight h-full flex flex-col justify-between gap-3.5 md:gap-4 p-4 md:p-gutter-lg bg-surface border border-outline-variant rounded-md hover:border-primary"
                >
                  <div className="flex flex-col gap-2 md:gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ animationDelay: `${idx * 420}ms` }}
                        className="animate-auto-icon-bob icon-box-motion material-symbols-outlined text-title-lg md:text-headline-md text-primary"
                        aria-hidden="true"
                      >
                        {item.icon || 'movie_edit'}
                      </span>
                      <div className="flex items-center gap-2">
                        {hasDiscount && (
                          <span className="font-label text-label-sm text-primary tabular-nums">
                            -{percent}%
                          </span>
                        )}
                        <span className="font-label text-xs md:text-label-sm text-outline">
                          {item.estimate}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                      {item.short_desc}
                    </p>
                  </div>

                  <div className="pt-3 md:pt-4 border-t border-outline-variant flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      {hasDiscount && item.original_price && (
                        <span className="font-body text-xs text-outline line-through tabular-nums">
                          {formatRupiah(item.original_price)}
                        </span>
                      )}
                      <div className="flex flex-wrap items-baseline gap-1">
                        <span className="font-headline text-title-md text-on-surface tabular-nums">
                          Mulai {formatRupiah(item.price)}
                        </span>
                        <span className="font-body text-xs sm:text-body-sm text-outline">
                          {item.unit_label}
                        </span>
                      </div>
                    </div>
                    <AddToCartButton
                      serviceId={item.id}
                      title={item.package || item.title}
                      price={item.price}
                      imageUrl={item.media_url}
                      icon={item.icon || 'movie_edit'}
                      addedLabel="Masuk"
                      className="btn-motion shrink-0 min-h-[42px] md:min-h-[38px] inline-flex items-center gap-1 px-3.5 py-2 md:py-1.5 rounded bg-surface-container text-primary border border-primary/40 font-body text-label-lg hover:bg-primary hover:text-on-primary"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        add
                      </span>
                      <span>{copy.pricing_satuan_cta || 'Pesan'}</span>
                    </AddToCartButton>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq-harga" className="py-9 md:py-section-lg bg-surface">
        <div className="max-w-4xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
          <Reveal variant="fade-up" className="text-center flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {copy.pricing_faq_title}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {copy.pricing_faq_subtitle}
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
