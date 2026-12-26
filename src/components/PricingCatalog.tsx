'use client';

import { useState } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';
import { CatalogGroupSwitch } from '@/components/CatalogGroupSwitch';
import { DiscountHighlightCarousel } from '@/components/DiscountHighlightCarousel';
import { SafeImage } from '@/components/SafeImage';
import { Reveal, ScrollParallax } from '@/components/motion/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import {
  DEFAULT_SITE_SETTINGS,
  getCatalogGroup,
  type CatalogGroup,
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
type RentalFilterKey = 'all' | 'kamera' | 'lensa' | 'aksesoris';

function getRentalSubcategory(item: ServiceItem): Exclude<RentalFilterKey, 'all'> {
  const haystack =
    `${item.title} ${item.package} ${item.subtitle} ${item.short_desc} ${item.category_label}`.toLowerCase();

  if (/\b(lensa|lens|sigma|tamron|tele|wide|prime|zoom)\b|\b\d{2,3}\s?mm\b/.test(haystack)) {
    return 'lensa';
  }

  if (
    /\b(gimbal|stabilizer|steady|stedy|brica|ronin|zhiyun|tripod|monopod|lighting|lampu|godox|aputure|led|flash|mic|mikrofon|audio|rode|saramonic|monitor|baterai|battery|aksesoris|accessory|slider|drone)\b/.test(
      haystack
    )
  ) {
    return 'aksesoris';
  }

  if (
    /\b(kamera|camera|canon|sony|nikon|fujifilm|fuji|lumix|panasonic|blackmagic|gopro|eos|dslr|mirrorless|a6\d{3}|a7\w*|fx\d+|zv-?\w*)\b/.test(
      haystack
    )
  ) {
    return 'kamera';
  }

  return 'aksesoris';
}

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
  const [catalogGroup, setCatalogGroup] = useState<CatalogGroup>('jasa');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [activeRentalFilter, setActiveRentalFilter] = useState<RentalFilterKey>('all');
  const resolvedHeroBg = heroBg || fallbackMedia?.pricing_hero_bg || fallbackMedia?.hero_bg || '';
  const copy = pagesCopy;

  const jasaFilterTabs: { key: FilterKey; label: string }[] = [
    { key: 'all', label: copy.pricing_jasa_filter_all || 'Semua Jasa' },
    { key: 'editing', label: copy.pricing_jasa_filter_editing || 'Edit Video & Feed' },
    { key: 'produksi', label: copy.pricing_jasa_filter_produksi || 'Foto & Video' },
    { key: '3d', label: copy.pricing_jasa_filter_3d || '3D Animasi' },
  ];

  const rentalFilterTabs: { key: RentalFilterKey; label: string }[] = [
    { key: 'all', label: copy.pricing_rental_filter_all || 'Semua Alat' },
    { key: 'kamera', label: copy.pricing_rental_filter_kamera || 'Kamera' },
    { key: 'lensa', label: copy.pricing_rental_filter_lensa || 'Lensa' },
    { key: 'aksesoris', label: copy.pricing_rental_filter_aksesoris || 'Gimbal & Aksesoris' },
  ];

  const allItems = [...bundlingPackages, ...satuanServices];
  const jasaItems = allItems.filter((item) => getCatalogGroup(item) === 'jasa');
  const bundlingItems = allItems.filter((item) => getCatalogGroup(item) === 'bundling');
  const sewaItems = allItems.filter((item) => getCatalogGroup(item) === 'sewa-alat');

  const groupDiscounts = discountHighlights
    .filter((item) => getCatalogGroup(item) === catalogGroup)
    .slice(0, 10);

  const isJasaView = catalogGroup === 'jasa';
  const isBundlingView = catalogGroup === 'bundling';
  const isRentalView = catalogGroup === 'sewa-alat';

  const filteredSatuan = isRentalView
    ? sewaItems.filter(
        (item) => activeRentalFilter === 'all' || getRentalSubcategory(item) === activeRentalFilter
      )
    : jasaItems.filter((item) => activeFilter === 'all' || item.category === activeFilter);

  const bundlingGridClass =
    bundlingItems.length === 1
      ? 'max-w-lg mx-auto w-full grid-cols-1'
      : bundlingItems.length === 2
        ? 'max-w-4xl mx-auto w-full grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 lg:grid-cols-3';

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

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-8 md:pt-14 md:pb-12 text-center flex flex-col items-center gap-4 md:gap-6">
          <div className="flex flex-col items-center gap-2.5 md:gap-gutter-md max-w-3xl">
            <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
              {copy.pricing_title}
            </h1>

            <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-lg text-on-surface max-w-2xl text-pretty leading-relaxed">
              {copy.pricing_subtitle}
            </p>
          </div>

          {/* Primary 3-Tab Sliding Switcher: Layanan Jasa | Paket Bundling | Sewa Alat */}
          <CatalogGroupSwitch
            value={catalogGroup}
            onChange={setCatalogGroup}
            jasaCount={jasaItems.length}
            bundlingCount={bundlingItems.length}
            sewaCount={sewaItems.length}
            labels={{
              jasa: copy.catalog_tab_jasa,
              bundling: copy.catalog_tab_bundling,
              'sewa-alat': copy.catalog_tab_rental,
            }}
            variant="hero"
            ariaLabel="Pilih Layanan Jasa, Paket Bundling, atau Sewa Alat"
            className="animate-hero-up delay-225 mt-1"
          />
        </div>
      </section>

      <div key={catalogGroup} className="tab-panel-enter">
        {/* Highlighted Discount Deals — Animated 3D Center-Focus Carousel (filtered per group) */}
        {groupDiscounts.length > 0 && (
          <div id="promo-diskon">
            <DiscountHighlightCarousel
              key={`discounts-${catalogGroup}`}
              items={groupDiscounts}
              fallbackMedia={fallbackMedia}
              title={
                isRentalView
                  ? copy.pricing_rental_discount_title || 'Promo Diskon Sewa Alat'
                  : isBundlingView
                    ? copy.pricing_bundling_discount_title || 'Promo Diskon Paket Bundling'
                    : copy.pricing_discount_title
              }
              subtitle={
                isRentalView
                  ? copy.pricing_rental_discount_subtitle ||
                    'Peralatan kamera, lensa, dan perlengkapan produksi pilihan dengan harga sewa spesial.'
                  : isBundlingView
                    ? copy.pricing_bundling_discount_subtitle ||
                      'Paket bundling gabungan layanan kreatif pilihan dengan potongan harga spesial.'
                    : copy.pricing_discount_subtitle
              }
              ctaLabel={
                isRentalView
                  ? copy.pricing_rental_discount_cta || 'Sewa Sekarang'
                  : isBundlingView
                    ? copy.pricing_bundling_discount_cta || 'Pilih Paket'
                    : copy.pricing_discount_cta
              }
            />
          </div>
        )}

        {/* Tab 2: Dedicated Paket Bundling Showcase */}
        {isBundlingView && (
          <section id="paket-bundling" className="py-9 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high bg-aurora-flow border-b border-outline-variant">
            <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
              <Reveal variant="fade-up" className="flex flex-col gap-2 text-center max-w-2xl mx-auto">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                  {copy.pricing_bundling_title}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  {copy.pricing_bundling_subtitle}
                </p>
              </Reveal>

              {bundlingItems.length === 0 ? (
                <div className="p-8 rounded-xl bg-surface border border-dashed border-outline-variant text-center flex flex-col items-center gap-2 max-w-xl mx-auto w-full">
                  <span className="material-symbols-outlined text-display-md text-outline" aria-hidden="true">
                    inventory_2
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Belum ada paket bundling yang aktif saat ini.
                  </p>
                </div>
              ) : (
              <div className={`grid ${bundlingGridClass} gap-5 md:gap-6 items-stretch`}>
                {bundlingItems.map((pkg, idx) => {
                const { hasDiscount, percent } = getDiscountStats(pkg);
                return (
                  <Reveal key={pkg.id} variant="fade-up" delay={idx * 90} className="h-full">
                    <article
                      className={`group card-motion studio-spotlight h-full flex flex-col justify-between p-6 sm:p-7 bg-surface rounded-xl transition-all ${
                        pkg.is_popular
                          ? 'border-2 border-primary shadow-[0_22px_48px_-24px_rgba(0,83,219,0.28)]'
                          : 'border border-outline-variant/85 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.22)] hover:border-primary/55 hover:shadow-[0_22px_44px_-24px_rgba(0,83,219,0.22)]'
                      }`}
                    >
                      <div className="flex flex-col gap-5">
                        <header className="flex flex-col gap-2">
                          <h3 className="font-headline text-headline-md text-on-surface group-hover:text-primary transition-colors leading-snug">
                            {pkg.title}
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                            {pkg.short_desc}
                          </p>
                        </header>

                        <div className="p-4 rounded-xl bg-surface-container-low/65 border border-outline-variant/70 flex flex-col gap-1">
                          {hasDiscount && pkg.original_price && (
                            <div className="flex items-center gap-2">
                              <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                {formatRupiah(pkg.original_price)}
                              </span>
                              <span className="font-body text-xs font-semibold text-primary tabular-nums">
                                Hemat {percent}%
                              </span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-baseline gap-1.5">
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
                        </div>

                        <ul
                          className={`flex flex-col gap-2.5 font-body text-body-sm sm:text-body-md ${
                            pkg.is_popular ? 'text-on-surface' : 'text-on-surface-variant'
                          }`}
                        >
                          {pkg.features.map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2.5">
                              <span
                                className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
                                aria-hidden="true"
                              >
                                check_circle
                              </span>
                              <span className="leading-snug">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <footer className="pt-6">
                        <AddToCartButton
                          serviceId={pkg.id}
                          title={pkg.package || pkg.title}
                          price={pkg.price}
                          imageUrl={pkg.media_url}
                          icon={pkg.icon || 'add_shopping_cart'}
                          addedLabel="Masuk Keranjang"
                          className={`btn-motion min-h-[46px] w-full inline-flex items-center justify-center gap-2 font-body text-label-lg px-6 py-3 rounded-lg border transition-all ${
                            pkg.is_popular
                              ? 'btn-auto-sheen bg-primary text-on-primary border-primary shadow-[0_12px_26px_-12px_rgba(0,83,219,0.55)] hover:bg-primary-container hover:text-on-primary-container'
                              : 'bg-surface text-primary border-primary/55 hover:border-primary hover:bg-primary hover:text-on-primary'
                          }`}
                        >
                          <span
                            className="material-symbols-outlined text-[20px]"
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
              )}
            </div>
          </section>
        )}

        {/* Tab 1 & Tab 3: Individual Services (Layanan Jasa) or Equipment Rental (Sewa Alat) */}
        {(isJasaView || isRentalView) && (
          <section id="layanan-satuan" className="py-9 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high bg-aurora-flow border-y border-outline-variant">
            <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
              <Reveal
                variant="fade-up"
                className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 md:gap-gutter-lg"
              >
                <div className="flex flex-col gap-1.5 max-w-2xl">
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                    {isRentalView
                      ? copy.pricing_rental_title || 'Daftar Peralatan Siap Sewa'
                      : copy.pricing_satuan_title}
                  </h2>
                  <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant">
                    {isRentalView
                      ? copy.pricing_rental_subtitle ||
                        'Pilih kamera, lensa, gimbal, dan peralatan produksi siap pakai dengan tarif sewa transparan.'
                      : copy.pricing_satuan_subtitle}
                  </p>
                </div>

                {/* Contextual Sub-Category Filter Chips placed directly above the cards they filter */}
                {isJasaView && (
                  <div
                    role="tablist"
                    aria-label="Filter kategori layanan jasa"
                    className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0"
                  >
                    {jasaFilterTabs.map((tab) => {
                      const selected = activeFilter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveFilter(tab.key)}
                          className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-full font-body text-xs sm:text-label-lg border transition-all duration-200 active:scale-95 text-center whitespace-nowrap ${
                            selected
                              ? 'bg-primary text-on-primary border-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.5)]'
                              : 'bg-surface/95 text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {isRentalView && (
                  <div
                    role="tablist"
                    aria-label="Filter kategori sewa alat"
                    className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0"
                  >
                    {rentalFilterTabs.map((tab) => {
                      const selected = activeRentalFilter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveRentalFilter(tab.key)}
                          className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-full font-body text-xs sm:text-label-lg border transition-all duration-200 active:scale-95 text-center whitespace-nowrap ${
                            selected
                              ? 'bg-primary text-on-primary border-primary shadow-[0_6px_14px_-6px_rgba(0,83,219,0.5)]'
                              : 'bg-surface/95 text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </Reveal>

              {filteredSatuan.length === 0 ? (
                <div className="p-8 rounded-xl bg-surface border border-dashed border-outline-variant text-center flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-display-md text-outline" aria-hidden="true">
                    {isRentalView ? 'photo_camera' : 'design_services'}
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {isRentalView
                      ? 'Belum ada peralatan sewa pada kategori ini.'
                      : 'Belum ada layanan jasa pada kategori ini.'}
                  </p>
                </div>
              ) : (
              <div
                key={`${catalogGroup}-${isRentalView ? activeRentalFilter : activeFilter}`}
                className="tab-panel-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 items-stretch"
              >
            {filteredSatuan.map((item, idx) => {
              const { hasDiscount, percent } = getDiscountStats(item);
              return (
                <article
                  key={item.id}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="animate-hero-up group card-motion studio-spotlight h-full flex flex-col justify-between gap-4 p-5 md:p-6 bg-surface border border-outline-variant/85 rounded-xl shadow-[0_12px_30px_-24px_rgba(15,23,42,0.2)] hover:border-primary/55 hover:shadow-[0_22px_44px_-24px_rgba(0,83,219,0.24)] transition-all"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ animationDelay: `${idx * 420}ms` }}
                        className="animate-auto-icon-bob icon-box-motion w-10 h-10 rounded-xl bg-surface-container-high/80 border border-primary/15 text-primary group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary inline-flex items-center justify-center shrink-0 transition-colors"
                      >
                        <span
                          className="material-symbols-outlined text-[21px]"
                          aria-hidden="true"
                        >
                          {item.icon || (isRentalView ? 'photo_camera' : 'movie_edit')}
                        </span>
                      </span>
                      <div className="flex items-center gap-2 text-xs">
                        {hasDiscount && (
                          <span className="font-body font-semibold text-primary tabular-nums">
                            -{percent}%
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-body text-outline">
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            schedule
                          </span>
                          <span>{item.estimate}</span>
                        </span>
                      </div>
                    </div>
                    <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                      {item.short_desc}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-outline-variant/65 flex items-end justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      {hasDiscount && item.original_price && (
                        <span className="font-body text-xs text-outline line-through tabular-nums leading-tight">
                          {formatRupiah(item.original_price)}
                        </span>
                      )}
                      <div className="flex flex-wrap items-baseline gap-1">
                        <span className="font-headline text-title-md text-primary tabular-nums">
                          {isRentalView ? formatRupiah(item.price) : `Mulai ${formatRupiah(item.price)}`}
                        </span>
                        <span className="font-body text-xs text-outline">
                          {item.unit_label}
                        </span>
                      </div>
                    </div>
                    <AddToCartButton
                      serviceId={item.id}
                      title={item.package || item.title}
                      price={item.price}
                      imageUrl={item.media_url}
                      icon={item.icon || (isRentalView ? 'photo_camera' : 'movie_edit')}
                      addedLabel="Masuk"
                      className="btn-motion shrink-0 h-[40px] inline-flex items-center gap-1 px-3.5 rounded-lg bg-surface text-primary border border-primary/45 font-body text-label-lg shadow-[0_4px_12px_-10px_rgba(0,83,219,0.35)] hover:bg-primary hover:text-on-primary hover:border-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add
                      </span>
                      <span>
                        {isRentalView
                          ? copy.pricing_rental_cta || 'Sewa'
                          : copy.pricing_satuan_cta || 'Pesan'}
                      </span>
                    </AddToCartButton>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </div>
      </section>
        )}
      </div>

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

          <div className="flex flex-col gap-3">
            {faqs.map((faq, idx) => (
              <Reveal key={faq.id} variant="fade-up" delay={idx * 65}>
                <details
                  open={idx === 0}
                  className="group card-motion-sm studio-spotlight bg-surface border border-outline-variant/85 hover:border-primary/45 open:border-primary/55 rounded-xl p-5 sm:p-6 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.2)] open:shadow-[0_16px_34px_-22px_rgba(0,83,219,0.22)] transition-all"
                >
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-headline text-title-md sm:text-title-lg text-on-surface">
                    <span className="leading-snug">{faq.question}</span>
                    <span
                      className="w-8 h-8 rounded-full bg-surface-container-low border border-outline-variant/80 text-primary group-open:bg-primary group-open:text-on-primary group-open:border-primary inline-flex items-center justify-center shrink-0 transition-all duration-300"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[20px] transition-transform duration-300 group-open:rotate-180">
                        expand_more
                      </span>
                    </span>
                  </summary>
                  <p className="mt-3.5 pt-3.5 border-t border-outline-variant/60 font-body text-body-sm sm:text-body-md text-on-surface-variant leading-relaxed animate-hero-up">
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
