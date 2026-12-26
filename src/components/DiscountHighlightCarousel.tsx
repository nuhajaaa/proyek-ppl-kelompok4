'use client';

import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';
import { SafeImage } from '@/components/SafeImage';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import type { ServiceItem, SiteMediaConfig } from '@/types/studio';

interface DiscountHighlightCarouselProps {
  items: ServiceItem[];
  fallbackMedia?: SiteMediaConfig;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
}

const AUTO_PLAY_MS = 4800;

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

function resolveServiceImage(item: ServiceItem, fallbackMedia?: SiteMediaConfig): string {
  if (item.media_url && item.media_url.trim().length > 0) {
    return item.media_url;
  }
  if (!fallbackMedia) return '';
  if (item.category === '3d') return fallbackMedia.animasi_3d_img;
  if (item.category === 'produksi') return fallbackMedia.produksi_img;
  return fallbackMedia.edit_video_img;
}

export function DiscountHighlightCarousel({
  items,
  fallbackMedia,
  title = 'Highlight Harga Sedang Diskon',
  subtitle = 'Ambil penawaran hemat pilihan untuk mempercepat produksi konten visual brand Anda.',
  ctaLabel = 'Ambil Harga Promo',
}: DiscountHighlightCarouselProps) {
  const count = items.length;
  // Start with the middle card focused when 3 items exist (matches reference composition)
  const [activeIndex, setActiveIndex] = useState(() => (count >= 3 ? 1 : 0));
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Smooth auto-play rotation so the showcase stays alive (pauses on hover/focus)
  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  function getRelativePosition(index: number): -1 | 0 | 1 | 2 {
    if (index === activeIndex) return 0;
    if (count === 2) {
      return index === (activeIndex + 1) % 2 ? 1 : -1;
    }
    const diff = (index - activeIndex + count) % count;
    if (diff === 1) return 1;
    if (diff === count - 1) return -1;
    return 2;
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const delta = endX - startX;
      if (Math.abs(delta) > 42) {
        if (delta < 0) goNext();
        else goPrev();
      }
    }
    touchStartX.current = null;
    setPaused(false);
  }

  return (
    <section
      aria-label="Highlight Harga Sedang Diskon"
      className="py-12 md:py-section bg-gradient-to-b from-surface via-surface-container-low to-surface bg-aurora-flow border-b border-outline-variant overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-page-margin flex flex-col items-center gap-6 md:gap-gutter-xl">
        {/* Centered Editorial Heading */}
        <Reveal variant="fade-up" className="text-center flex flex-col items-center gap-2 max-w-2xl">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            {title}
          </h2>
          <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty">
            {subtitle}
          </p>
        </Reveal>

        {/* 3D Center-Focus Carousel Stage */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            touchStartX.current = null;
            setPaused(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') goPrev();
            if (e.key === 'ArrowRight') goNext();
          }}
          tabIndex={0}
          className="relative w-full flex items-center justify-center focus:outline-none select-none"
        >
          {/* Left Circular Arrow Control (Desktop & Tablet) */}
          {count > 1 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Promo sebelumnya"
              className="hidden sm:inline-flex btn-motion absolute left-1 md:left-4 lg:left-6 z-40 w-11 h-11 md:w-12 md:h-12 rounded-full bg-surface text-on-surface border border-outline-variant items-center justify-center shadow-[0_12px_28px_-12px_rgba(15,23,42,0.2)] hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                chevron_left
              </span>
            </button>
          )}

          {/* 3D Perspective Card Stage */}
          <div
            style={{ perspective: '1300px' }}
            className="relative w-full max-w-[920px] h-[475px] sm:h-[505px] md:h-[525px] flex items-center justify-center"
          >
            {items.map((item, idx) => {
              const pos = getRelativePosition(idx);
              const isCenter = pos === 0;
              const isLeft = pos === -1;
              const isRight = pos === 1;
              const { hasDiscount, savings, percent } = getDiscountStats(item);
              const imageUrl = resolveServiceImage(item, fallbackMedia);

              const positionClasses = isCenter
                ? 'left-1/2 -translate-x-1/2 scale-100 opacity-100 z-30'
                : isLeft
                  ? 'left-1/2 -translate-x-[106%] sm:-translate-x-[122%] md:-translate-x-[128%] scale-[0.78] sm:scale-[0.82] opacity-85 hover:opacity-100 z-10 cursor-pointer'
                  : isRight
                    ? 'left-1/2 translate-x-[6%] sm:translate-x-[22%] md:translate-x-[28%] scale-[0.78] sm:scale-[0.82] opacity-85 hover:opacity-100 z-10 cursor-pointer'
                    : 'left-1/2 -translate-x-1/2 scale-75 opacity-0 pointer-events-none z-0';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isCenter) setActiveIndex(idx);
                  }}
                  role={isCenter ? undefined : 'button'}
                  tabIndex={isCenter ? undefined : 0}
                  aria-label={isCenter ? undefined : `Tampilkan promo ${item.title}`}
                  onKeyDown={(e) => {
                    if (!isCenter && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setActiveIndex(idx);
                    }
                  }}
                  className={`absolute top-1/2 -translate-y-1/2 w-[78vw] max-w-[310px] sm:w-[330px] sm:max-w-[330px] md:w-[360px] md:max-w-[360px] transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${positionClasses}`}
                >
                  <article
                    style={{
                      transform: isLeft
                        ? 'rotateY(9deg)'
                        : isRight
                          ? 'rotateY(-9deg)'
                          : 'rotateY(0deg)',
                      transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 420ms cubic-bezier(0.22, 1, 0.36, 1), border-color 260ms ease-out',
                    }}
                    className={`studio-spotlight overflow-hidden rounded-2xl bg-surface flex flex-col ${
                      isCenter
                        ? 'border-2 border-primary shadow-[0_24px_54px_-18px_rgba(0,83,219,0.28)]'
                        : 'border border-outline-variant/85 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.16)] hover:border-primary/55'
                    }`}
                  >
                    {/* Clean Showcase Image (No badges overlaid on top of image) */}
                    <div
                      className={`media-frame w-full bg-surface-container-high overflow-hidden ${
                        isCenter ? 'media-auto-sheen aspect-[16/10] sm:aspect-[4/3]' : 'aspect-[16/10] sm:aspect-[4/3]'
                      }`}
                    >
                      <div
                        className={`w-full h-full ${isCenter ? 'animate-auto-ken-burns-card' : ''}`}
                      >
                        <SafeImage
                          src={imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackIcon={item.icon || 'movie_edit'}
                        />
                      </div>
                    </div>

                    {/* Card Details — Center expands full promo info & CTA, Sides stay clean Title-only like reference */}
                    <div
                      className={`text-center flex flex-col items-center transition-all duration-500 ${
                        isCenter ? 'px-4 sm:px-6 pt-3.5 sm:pt-5 pb-4 sm:pb-6 gap-1.5 sm:gap-2' : 'px-3.5 sm:px-4 py-3.5 sm:py-4'
                      }`}
                    >
                      <h3
                        className={`font-headline text-on-surface leading-snug ${
                          isCenter
                            ? 'text-title-md sm:text-headline-md line-clamp-2'
                            : 'text-title-md sm:text-title-lg line-clamp-1'
                        }`}
                      >
                        {item.title}
                      </h3>

                      {isCenter && (
                        <div className="w-full flex flex-col items-center gap-3 animate-hero-up">
                          <p className="font-body text-body-sm text-on-surface-variant line-clamp-2 max-w-[28ch]">
                            {item.subtitle || item.short_desc}
                          </p>

                          {/* Price Display with Strikethrough Normal Price */}
                          <div className="flex flex-col items-center gap-0.5 pt-1">
                            {hasDiscount && item.original_price && (
                              <div className="flex flex-wrap items-center justify-center gap-2">
                                <span className="font-body text-body-sm text-outline line-through tabular-nums">
                                  {formatRupiah(item.original_price)}
                                </span>
                                <span className="font-label text-label-sm text-primary tabular-nums">
                                  Hemat {formatRupiah(savings)} (-{percent}%)
                                </span>
                              </div>
                            )}
                            <div className="flex items-baseline justify-center gap-1">
                              <span className="font-display text-headline-md sm:text-headline-lg text-on-surface tabular-nums">
                                {formatRupiah(item.price)}
                              </span>
                              <span className="font-body text-xs sm:text-body-sm text-outline">
                                {item.unit_label || '/ layanan'}
                              </span>
                            </div>
                          </div>

                          {/* Pill-rounded Primary CTA Button (matching reference shape, ANINDITA blue) */}
                          <AddToCartButton
                            serviceId={item.id}
                            title={item.package || item.title}
                            price={item.price}
                            imageUrl={imageUrl}
                            icon={item.icon || 'add_shopping_cart'}
                            addedLabel="Masuk Keranjang"
                            className="btn-motion btn-auto-sheen mt-1 min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-full border border-primary hover:bg-primary-container hover:text-on-primary-container"
                          >
                            <span
                              className="material-symbols-outlined text-title-md"
                              aria-hidden="true"
                            >
                              add_shopping_cart
                            </span>
                            <span>{ctaLabel}</span>
                          </AddToCartButton>
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          {/* Right Circular Arrow Control (Desktop & Tablet) */}
          {count > 1 && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Promo berikutnya"
              className="hidden sm:inline-flex btn-motion absolute right-1 md:right-4 lg:right-6 z-40 w-11 h-11 md:w-12 md:h-12 rounded-full bg-surface text-on-surface border border-outline-variant items-center justify-center shadow-[0_12px_28px_-12px_rgba(15,23,42,0.2)] hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                chevron_right
              </span>
            </button>
          )}
        </div>

        {/* Bottom Progress Indicators + Mobile Arrow Controls */}
        {count > 1 && (
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Promo sebelumnya"
              className="sm:hidden inline-flex w-10 h-10 rounded-full bg-surface text-on-surface border border-outline-variant items-center justify-center shadow-sm hover:border-primary hover:text-primary active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_left
              </span>
            </button>

            <div
              className="flex flex-wrap items-center justify-center gap-2 max-w-xs sm:max-w-md"
              role="tablist"
              aria-label="Pilih promo diskon"
            >
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Promo ${idx + 1}: ${item.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-2 rounded-full overflow-hidden transition-all duration-500 ${
                      isActive
                        ? 'w-10 bg-primary-container'
                        : 'w-2.5 bg-outline-variant hover:bg-primary/50'
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`${activeIndex}-${paused ? 'paused' : 'play'}`}
                        style={{
                          transformOrigin: 'left center',
                          animation: paused
                            ? 'none'
                            : `anindita-carousel-progress ${AUTO_PLAY_MS}ms linear both`,
                        }}
                        className="absolute inset-0 bg-primary rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Promo berikutnya"
              className="sm:hidden inline-flex w-10 h-10 rounded-full bg-surface text-on-surface border border-outline-variant items-center justify-center shadow-sm active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
