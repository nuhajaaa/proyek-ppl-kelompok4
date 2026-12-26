import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { CaseStudiesGrid } from '@/components/CaseStudiesGrid';
import { TestimonialsSlider } from '@/components/TestimonialsSlider';
import { SafeImage } from '@/components/SafeImage';
import { AnimatedCounter, ScrollParallax } from '@/components/motion/MotionPrimitives';
import {
  getCompletedOrdersCount,
  getPublicPortfolio,
  getPublicTestimonials,
  getSiteSettings,
} from '@/lib/data';
import { computePortfolioMetrics } from '@/types/studio';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Testimoni & Studi Kasus — ANINDITA Creative Studio',
  description:
    'Cerita nyata, studi kasus terukur, dan testimoni dari kreator dan brand yang bertumbuh bersama ANINDITA.',
};

export default async function PortofolioPage() {
  const [settings, portfolio, testimonials, completedOrdersCount] = await Promise.all([
    getSiteSettings(),
    getPublicPortfolio(),
    getPublicTestimonials(),
    getCompletedOrdersCount(),
  ]);

  const pc = settings.pages_copy;
  const realMetrics = computePortfolioMetrics(completedOrdersCount, testimonials, [
    pc.portfolio_metric_1_label,
    pc.portfolio_metric_2_label,
    pc.portfolio_metric_3_label,
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        {/* Hero Header with Background Photo & Real Database Metrics */}
        <section className="relative overflow-hidden bg-surface border-b border-outline-variant">
          <div className="absolute inset-0 overflow-hidden">
            <ScrollParallax speed={0.14} className="w-full h-full">
              <SafeImage
                src={settings.media.portfolio_hero_bg}
                alt="Latar belakang halaman portofolio dan testimoni ANINDITA"
                className="w-full h-full object-cover animate-ken-burns"
                fallbackIcon="perm_media"
                fallbackLabel=""
              />
            </ScrollParallax>
            <div className="absolute inset-0 bg-gradient-to-b from-surface-container-high/78 via-surface/80 to-surface" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-8 md:py-section flex flex-col items-center text-center gap-5 md:gap-gutter-xl">
            <div className="flex flex-col items-center gap-2.5 md:gap-gutter-md max-w-3xl">
              <h1 className="headline-kinetic font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {settings.pages_copy.portfolio_title}
              </h1>

              <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-lg text-on-surface max-w-2xl text-pretty leading-relaxed">
                {settings.pages_copy.portfolio_subtitle}
              </p>
            </div>

            {/* 3 Real Database-Driven Impact Metrics */}
            <div className="w-full max-w-4xl grid grid-cols-3 gap-2.5 sm:gap-5 items-stretch">
              {realMetrics.map((metric, idx) => (
                <div
                  key={metric.label}
                  style={{ animationDelay: `${idx * 650}ms` }}
                  className="animate-auto-float-subtle card-motion-sm studio-spotlight bg-surface/95 backdrop-blur-md border border-outline-variant/85 hover:border-primary/55 rounded-xl p-3 sm:p-6 shadow-[0_14px_34px_-24px_rgba(0,83,219,0.24)] flex flex-col items-center justify-center gap-1.5 transition-all"
                >
                  <AnimatedCounter
                    value={metric.value}
                    className="font-display text-title-md sm:text-headline-lg text-primary tabular-nums whitespace-nowrap"
                  />
                  <span className="font-body text-[11px] leading-snug sm:text-body-sm text-on-surface-variant">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Case Studies Grid */}
        <div id="studi-kasus">
          <CaseStudiesGrid
            items={portfolio}
            eyebrow={pc.portfolio_cases_eyebrow}
            title={pc.portfolio_cases_title}
            ctaLabel={pc.portfolio_cases_cta}
            filterLabels={{
              all: pc.portfolio_filter_all,
              '3d': pc.portfolio_filter_3d,
              produksi: pc.portfolio_filter_produksi,
              editing: pc.portfolio_filter_editing,
            }}
          />
        </div>

        {/* Auto-Sliding Client Ratings & Testimonials */}
        <div id="testimoni-klien">
          <TestimonialsSlider
            items={testimonials}
            eyebrow={pc.portfolio_testimonials_eyebrow}
            title={pc.portfolio_testimonials_title}
          />
        </div>
      </main>

      <SiteFooter
        settings={settings}
        subtitle={pc.portfolio_footer_subtitle}
      />
    </div>
  );
}
