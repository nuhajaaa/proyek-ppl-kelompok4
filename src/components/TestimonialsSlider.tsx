'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { Reveal } from '@/components/motion/MotionPrimitives';
import type { TestimonialItem } from '@/types/studio';

interface TestimonialsSliderProps {
  items: TestimonialItem[];
  eyebrow?: string;
  title?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function ClientAvatar({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={name}
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-primary-container via-surface-container-high to-surface border border-primary/25 text-primary font-headline text-title-sm flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:border-primary select-none"
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border border-outline-variant shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:border-primary"
    />
  );
}

function TestimonialCard({
  item,
  index,
  total,
}: {
  item: TestimonialItem;
  index: number;
  total: number;
}) {
  const safeRating = Math.max(1, Math.min(5, Math.round(item.rating || 5)));
  const subtitle = item.role || item.company || 'Klien ANINDITA';

  return (
    <article className="group card-motion studio-spotlight h-full flex flex-col justify-between gap-5 md:gap-gutter-lg p-5 sm:p-gutter-xl bg-surface border border-outline-variant hover:border-primary rounded-md">
      <div className="flex flex-col gap-3 md:gap-gutter-md">
        <div
          className="flex items-center justify-between gap-2"
          aria-label={`Rating ${safeRating} dari 5 bintang`}
        >
          <div className="flex items-center gap-gutter-xs">
            {Array.from({ length: 5 }).map((_, sIdx) => {
              const filled = sIdx < safeRating;
              return (
                <span
                  key={sIdx}
                  style={
                    filled
                      ? { animationDelay: `${(index % Math.max(1, total)) * 320 + sIdx * 150}ms` }
                      : undefined
                  }
                  className={`material-symbols-outlined text-title-md transition-transform duration-200 group-hover:scale-110 ${
                    filled
                      ? 'material-symbols-filled text-[#F59E0B] drop-shadow-[0_1px_2px_rgba(245,158,11,0.35)] animate-star-twinkle'
                      : 'text-outline-variant'
                  }`}
                  aria-hidden="true"
                >
                  star
                </span>
              );
            })}
          </div>
          <span className="font-label text-label-md text-[#B45309] tabular-nums">
            {safeRating.toFixed(1)}
          </span>
        </div>

        <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty leading-relaxed">
          “{item.quote}”
        </p>
      </div>

      <footer className="flex items-center gap-3 md:gap-gutter-md pt-4 border-t border-outline-variant">
        <ClientAvatar src={item.avatar_url} name={item.name} />
        <div className="flex flex-col min-w-0">
          <span className="font-headline text-title-md text-on-surface truncate">{item.name}</span>
          <span className="font-body text-body-sm text-outline truncate">{subtitle}</span>
        </div>
      </footer>
    </article>
  );
}

export function TestimonialsSlider({
  items,
  eyebrow = 'Kata Klien Kami',
  title = 'Dipercaya Kreator & Brand Berkembang',
}: TestimonialsSliderProps) {
  const count = items.length;

  // Ensure each half covers even ultrawide screens seamlessly before doubling for -50% loop
  const repeatPerHalf = count > 1 ? Math.max(1, Math.ceil(4 / count)) : 1;
  const halfTrack: TestimonialItem[] = [];
  for (let r = 0; r < repeatPerHalf; r++) {
    halfTrack.push(...items);
  }
  const loopItems = count > 1 ? [...halfTrack, ...halfTrack] : items;
  const durationSeconds = Math.max(20, halfTrack.length * 5.2);

  return (
    <section
      aria-label="Testimoni dan Rating Klien"
      className="py-12 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high bg-aurora-flow border-y border-outline-variant overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-gutter-xl">
        <Reveal variant="fade-up" className="text-center max-w-2xl mx-auto flex flex-col gap-1.5">
          <span className="font-label text-label-md text-primary uppercase">
            {eyebrow}
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            {title}
          </h2>
        </Reveal>
      </div>

      <div className="mt-8 md:mt-gutter-xl">
        {count === 0 ? (
          <p className="text-center font-body text-body-md text-on-surface-variant py-8 px-4">
            Belum ada testimoni klien yang ditayangkan.
          </p>
        ) : count === 1 ? (
          <div className="max-w-xl mx-auto px-4 sm:px-page-margin">
            <TestimonialCard item={items[0]} index={0} total={1} />
          </div>
        ) : (
          <div className="testimonials-marquee-viewport py-4 -my-4">
            <div
              style={
                {
                  '--testimonials-duration': `${durationSeconds}s`,
                } as CSSProperties
              }
              className="testimonials-marquee-track"
            >
              {loopItems.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  aria-hidden={idx >= halfTrack.length ? true : undefined}
                  className="shrink-0 w-[82vw] max-w-[330px] sm:w-[360px] sm:max-w-[360px] lg:w-[400px] lg:max-w-[400px] pr-4 sm:pr-6"
                >
                  <TestimonialCard item={item} index={idx} total={count} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
