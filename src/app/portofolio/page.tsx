import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CaseStudiesGrid } from '@/components/CaseStudiesGrid';
import { SafeImage } from '@/components/SafeImage';
import { getPublicPortfolio, getPublicTestimonials, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Testimoni & Studi Kasus — ANINDITA Creative Studio',
  description:
    'Cerita nyata, studi kasus terukur, dan testimoni dari kreator dan brand yang bertumbuh bersama ANINDITA.',
};

export default async function PortofolioPage() {
  const [settings, portfolio, testimonials] = await Promise.all([
    getSiteSettings(),
    getPublicPortfolio(),
    getPublicTestimonials(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader settings={settings} />

      <main className="flex-1">
        {/* Hero Header with Impact Metrics */}
        <section className="bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-b border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-10 md:py-section flex flex-col items-center text-center gap-6 md:gap-gutter-xl">
            <div className="flex flex-col items-center gap-3 md:gap-gutter-md max-w-3xl">
              <span className="font-label text-label-md text-primary uppercase bg-surface px-gutter-md py-gutter-xs rounded-full border border-outline-variant">
                {settings.pages_copy.portfolio_badge}
              </span>

              <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {settings.pages_copy.portfolio_title}
              </h1>

              <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant max-w-2xl text-pretty">
                {settings.pages_copy.portfolio_subtitle}
              </p>
            </div>

            {/* 3 Key Impact Metrics (Compact 3-col strip on mobile, generous cards on tablet+) */}
            <div className="w-full max-w-4xl grid grid-cols-3 gap-2.5 sm:gap-gutter-md items-stretch">
              {settings.impact_metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="bg-surface border border-outline-variant rounded-md p-3 sm:p-gutter-lg flex flex-col items-center justify-center gap-1"
                >
                  <span className="font-display text-title-lg sm:text-headline-lg text-primary tabular-nums">
                    {metric.value}
                  </span>
                  <span className="font-body text-[12px] leading-tight sm:text-body-sm text-on-surface-variant">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Case Studies Grid */}
        <CaseStudiesGrid items={portfolio} />

        {/* Client Testimonials Grid */}
        <section className="py-12 md:py-section-lg bg-gradient-to-b from-surface-container-low via-surface to-surface-container-high border-y border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-8 md:gap-gutter-xl">
            <div className="text-center max-w-2xl mx-auto flex flex-col gap-1.5">
              <span className="font-label text-label-md text-primary uppercase">
                Kata Klien Kami
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Dipercaya Kreator &amp; Brand Berkembang
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-gutter-lg items-stretch">
              {testimonials.map((t) => (
                <article
                  key={t.id}
                  className="h-full flex flex-col justify-between gap-5 md:gap-gutter-lg p-5 sm:p-gutter-xl bg-surface border border-outline-variant rounded-md"
                >
                  <div className="flex flex-col gap-3 md:gap-gutter-md">
                    <div
                      className="flex items-center gap-gutter-xs text-primary"
                      aria-label={`Rating ${t.rating} dari 5 bintang`}
                    >
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <span
                          key={idx}
                          className="material-symbols-outlined material-symbols-filled text-title-md"
                          aria-hidden="true"
                        >
                          star
                        </span>
                      ))}
                    </div>
                    <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty">
                      “{t.quote}”
                    </p>
                  </div>
                  <footer className="flex items-center gap-3 md:gap-gutter-md pt-4 border-t border-outline-variant">
                    <SafeImage
                      src={t.avatar_url}
                      alt={t.name}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border border-outline-variant shrink-0"
                      fallbackIcon="person"
                      fallbackLabel=""
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-md text-on-surface truncate">
                        {t.name}
                      </span>
                      <span className="font-body text-body-sm text-outline truncate">{t.role}</span>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        settings={settings}
        subtitle="Ingin brand Anda jadi studi kasus sukses berikutnya? Ceritakan kebutuhan video, feed, foto, atau animasi 3D Anda kepada tim ANINDITA."
      />
    </div>
  );
}
