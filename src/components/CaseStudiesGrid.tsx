'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PortfolioMedia } from '@/components/PortfolioMedia';
import { ImageLightbox } from '@/components/ImageLightbox';
import { AnimatedCounter, Reveal } from '@/components/motion/MotionPrimitives';
import { isVideoPortfolioMedia } from '@/lib/media';
import { recordMobileTabNavigation } from '@/lib/mobile-tab-transition';
import type { PortfolioItem } from '@/types/studio';

interface CaseStudiesGridProps {
  items: PortfolioItem[];
  eyebrow?: string;
  title?: string;
  ctaLabel?: string;
  filterLabels?: {
    all?: string;
    '3d'?: string;
    produksi?: string;
    editing?: string;
  };
}

type CaseFilter = 'all' | '3d' | 'produksi' | 'editing';

const CASE_TABS: { key: CaseFilter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: '3d', label: '3D Animasi' },
  { key: 'produksi', label: 'Foto & Video' },
  { key: 'editing', label: 'Edit Video & Feed' },
];

export function CaseStudiesGrid({
  items,
  eyebrow: _eyebrow,
  title = 'Hasil Terukur di Setiap Karya',
  ctaLabel = 'Buat Proyek Serupa',
  filterLabels,
}: CaseStudiesGridProps) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null);

  const tabs = CASE_TABS.map((t) => ({
    ...t,
    label: filterLabels?.[t.key]?.trim() || t.label,
  }));

  const filtered = items.filter((item) => filter === 'all' || item.category_slug === filter);

  return (
    <section className="py-9 md:py-section-lg bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
        <Reveal
          variant="fade-up"
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-gutter-lg"
        >
          <div className="flex flex-col gap-1.5 max-w-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {title}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter studi kasus"
            className="w-full md:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"
          >
            {tabs.map((tab) => {
              const selected = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[42px] px-3 sm:px-4 py-2 rounded-full font-body text-xs sm:text-label-lg border transition-all duration-200 active:scale-95 text-center ${selected
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary hover:-translate-y-0.5'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div
          key={filter}
          className="tab-panel-enter grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6 items-stretch"
        >
          {filtered.map((item, idx) => {
            const isVideo = isVideoPortfolioMedia(item.media_url);
            return (
            <article
              key={item.id}
              style={{ animationDelay: `${idx * 75}ms` }}
              className="animate-hero-up group card-motion studio-spotlight h-full flex flex-col justify-between bg-surface border border-outline-variant/85 hover:border-primary/55 rounded-xl overflow-hidden shadow-[0_14px_34px_-24px_rgba(15,23,42,0.22)] hover:shadow-[0_24px_48px_-26px_rgba(0,83,219,0.25)] transition-all"
            >
              <div>
                {item.media_url ? (
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ src: item.media_url, alt: item.title })}
                    aria-label={
                      isVideo
                        ? `Putar video portofolio ${item.title}`
                        : `Lihat pratinjau gambar asli ${item.title}`
                    }
                    className={`block w-full text-left media-frame ${
                      isVideo ? '' : 'media-auto-sheen'
                    } aspect-video bg-surface-container-high overflow-hidden ${
                      isVideo ? 'cursor-pointer' : 'cursor-zoom-in'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                  >
                    <PortfolioMedia
                      src={item.media_url}
                      alt={item.title}
                      mode="card"
                      kenBurnsDelayMs={idx * 1400}
                    />
                  </button>
                ) : (
                  <div className="media-frame media-auto-sheen aspect-video w-full bg-surface-container-high overflow-hidden">
                    <PortfolioMedia
                      src={item.media_url}
                      alt={item.title}
                      mode="card"
                      kenBurnsDelayMs={idx * 1400}
                    />
                  </div>
                )}
                <div className="p-5 md:p-6 flex flex-col gap-3.5">
                  <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors leading-snug">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {item.description}
                  </p>
                  {(item.metric_1_value || item.metric_2_value) && (
                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-container-low/65 border border-outline-variant/65">
                      <div>
                        <AnimatedCounter
                          value={item.metric_1_value || '—'}
                          className="block font-display text-title-lg text-primary tabular-nums"
                        />
                        <span className="font-body text-xs text-outline">
                          {item.metric_1_label || 'Dampak Utama'}
                        </span>
                      </div>
                      <div>
                        <AnimatedCounter
                          value={item.metric_2_value || '—'}
                          className="block font-display text-title-lg text-on-surface tabular-nums"
                        />
                        <span className="font-body text-xs text-outline">
                          {item.metric_2_label || 'Hasil Konten'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <footer className="px-5 md:px-6 pb-5 md:pb-6 pt-1">
                <Link
                  href="/checkout"
                  prefetch
                  onClick={() => recordMobileTabNavigation('/portofolio', '/checkout')}
                  className="btn-motion btn-auto-sheen min-h-[44px] w-full inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary font-body text-label-lg px-6 py-2.5 rounded-lg border border-primary shadow-[0_10px_22px_-12px_rgba(0,83,219,0.52)] hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{ctaLabel}</span>
                  <span
                    className="material-symbols-outlined text-[19px] arrow-nudge"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              </footer>
            </article>
            );
          })}
        </div>
      </div>

      <ImageLightbox
        src={previewImage?.src ?? null}
        alt={previewImage?.alt ?? ''}
        onClose={() => setPreviewImage(null)}
      />
    </section>
  );
}
