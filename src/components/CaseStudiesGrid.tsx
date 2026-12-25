'use client';

import { useState } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { ImageLightbox } from '@/components/ImageLightbox';
import { AnimatedCounter, Reveal } from '@/components/motion/MotionPrimitives';
import type { PortfolioItem } from '@/types/studio';

interface CaseStudiesGridProps {
  items: PortfolioItem[];
  eyebrow?: string;
  title?: string;
  ctaLabel?: string;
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
  eyebrow = 'Studi Kasus Pilihan',
  title = 'Hasil Terukur di Setiap Karya',
  ctaLabel = 'Buat Proyek Serupa',
}: CaseStudiesGridProps) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null);

  const filtered = items.filter((item) => filter === 'all' || item.category_slug === filter);

  return (
    <section className="py-9 md:py-section-lg bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-gutter-xl">
        <Reveal
          variant="fade-up"
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-gutter-lg"
        >
          <div className="flex flex-col gap-1.5 max-w-xl">
            <span className="font-label text-label-md text-primary uppercase">
              {eyebrow}
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {title}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter studi kasus"
            className="w-full md:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"
          >
            {CASE_TABS.map((tab) => {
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
          className="tab-panel-enter grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-gutter-lg items-stretch"
        >
          {filtered.map((item, idx) => (
            <article
              key={item.id}
              style={{ animationDelay: `${idx * 75}ms` }}
              className="animate-hero-up group card-motion studio-spotlight h-full flex flex-col justify-between bg-surface-container border border-outline-variant hover:border-primary hover:bg-surface rounded-md overflow-hidden"
            >
              <div>
                {item.media_url ? (
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ src: item.media_url, alt: item.title })}
                    aria-label={`Lihat pratinjau gambar asli ${item.title}`}
                    className="block w-full text-left media-frame media-auto-sheen aspect-video bg-surface-container-high overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div
                      className="w-full h-full animate-auto-ken-burns-card"
                      style={{ animationDelay: `${idx * 1400}ms` }}
                    >
                      <SafeImage
                        src={item.media_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallbackIcon="perm_media"
                      />
                    </div>
                  </button>
                ) : (
                  <div className="media-frame media-auto-sheen aspect-video w-full bg-surface-container-high overflow-hidden">
                    <div
                      className="w-full h-full animate-auto-ken-burns-card"
                      style={{ animationDelay: `${idx * 1400}ms` }}
                    >
                      <SafeImage
                        src={item.media_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallbackIcon="perm_media"
                      />
                    </div>
                  </div>
                )}
                <div className="p-4 md:p-gutter-lg flex flex-col gap-3.5 md:gap-gutter-md">
                  <header className="flex flex-col gap-1">
                    <span className="font-label text-xs md:text-label-md text-primary uppercase">
                      {item.category}
                    </span>
                    <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                  </header>
                  <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {item.description}
                  </p>
                  {(item.metric_1_value || item.metric_2_value) && (
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant">
                      <div>
                        <AnimatedCounter
                          value={item.metric_1_value || '—'}
                          className="block font-display text-title-lg text-primary tabular-nums"
                        />
                        <span className="font-body text-body-sm text-outline">
                          {item.metric_1_label || 'Dampak Utama'}
                        </span>
                      </div>
                      <div>
                        <AnimatedCounter
                          value={item.metric_2_value || '—'}
                          className="block font-display text-title-lg text-on-surface tabular-nums"
                        />
                        <span className="font-body text-body-sm text-outline">
                          {item.metric_2_label || 'Hasil Konten'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <footer className="px-4 md:px-gutter-lg pb-4 md:pb-gutter-lg">
                <a
                  href="#kontak"
                  className="min-h-[42px] md:min-h-0 w-full md:w-auto justify-center md:justify-start px-3.5 md:px-0 py-2 md:py-1 rounded bg-surface md:bg-transparent border border-primary/35 md:border-0 inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline"
                >
                  <span>{ctaLabel}</span>
                  <span
                    className="material-symbols-outlined text-title-md arrow-nudge"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </a>
              </footer>
            </article>
          ))}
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
