import Link from 'next/link';
import { AddToCartButton } from '@/components/AddToCartButton';
import { SiteFooter } from '@/components/SiteFooter';
import { SafeImage } from '@/components/SafeImage';
import { PortfolioMedia } from '@/components/PortfolioMedia';
import {
  Reveal,
  ScrollParallax,
  ShowcaseFrame,
  ToolsMarquee,
} from '@/components/motion/MotionPrimitives';
import { getPublicPortfolio, getPublicServices, getSiteSettings } from '@/lib/data';
import { getCatalogGroup } from '@/types/studio';

export const revalidate = 60;

function renderMultiline(text: string) {
  const lines = text.split('\n');
  return lines.map((line, index) => (
    <span key={index}>
      {line}
      {index < lines.length - 1 && <br />}
    </span>
  ));
}

export default async function HomePage() {
  const [settings, services, portfolio] = await Promise.all([
    getSiteSettings(),
    getPublicServices(),
    getPublicPortfolio(),
  ]);

  const satuanServices = services
    .filter((s) => getCatalogGroup(s) === 'jasa')
    .slice(0, 6);
  const service3dLogo = services.find((s) => s.id === '3d-logo');
  const serviceVideographer = services.find((s) => s.id === 'videographer');
  const featuredPortfolio = portfolio.filter((p) => p.is_featured_home);
  const homePortfolio = (featuredPortfolio.length > 0 ? featuredPortfolio : portfolio).slice(0, 2);
  const hs = settings.home_sections;

  const quickNavAnchors = [
    '#edit-video',
    '#layanan',
    '#animasi-3d',
    '#animasi-3d',
    '#produksi',
    '#produksi',
    '#portofolio',
  ];
  const quickNavLinks = (hs.quick_nav_labels ?? []).map((label, idx) => ({
    href: quickNavAnchors[idx] ?? '#layanan',
    label,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        {/* Hero Section */}
        <section id="beranda" className="relative overflow-hidden bg-surface">
          <div className="absolute inset-0 overflow-hidden">
            <ScrollParallax speed={0.14} className="w-full h-full">
              <SafeImage
                src={settings.media.hero_bg}
                alt="Latar belakang kreatif biru gradasi putih studio ANINDITA"
                className="w-full h-full object-cover animate-ken-burns"
                fallbackIcon="auto_awesome"
              />
            </ScrollParallax>
            <div className="absolute inset-0 bg-gradient-to-b from-surface-container-high/80 via-surface/80 to-surface" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin pt-3 md:pt-12 pb-9 md:pb-section-lg flex flex-col items-center text-center">
            {/* Sub-navigation Pill Bar (Seamless running text on mobile/tablet, centered on desktop) */}
            <div className="animate-hero-down w-full flex justify-center mb-5 md:mb-section">
              {/* Mobile & Tablet Seamless Running Text Pill */}
              <nav
                aria-label="Navigasi Cepat Layanan"
                className="lg:hidden w-full max-w-full py-2.5 rounded-full bg-surface/90 backdrop-blur-md border border-outline-variant/85 shadow-[0_10px_26px_-18px_rgba(0,83,219,0.25)] overflow-hidden whitespace-nowrap"
              >
                <div className="quick-nav-marquee-viewport w-full">
                  <div className="quick-nav-marquee-track">
                    <div className="flex items-center shrink-0 gap-5 pr-5">
                      {quickNavLinks.map((link, idx) => (
                        <a
                          key={`${link.label}-${idx}`}
                          href={link.href}
                          className="shrink-0 font-body text-body-sm text-on-surface-variant hover:text-primary active:text-primary transition-colors duration-state-change py-0.5"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                    <div aria-hidden="true" className="flex items-center shrink-0 gap-5 pr-5">
                      {quickNavLinks.map((link, idx) => (
                        <a
                          key={`${link.label}-dup-${idx}`}
                          href={link.href}
                          tabIndex={-1}
                          className="shrink-0 font-body text-body-sm text-on-surface-variant hover:text-primary active:text-primary transition-colors duration-state-change py-0.5"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </nav>

              {/* Desktop Centered Static Pill */}
              <nav
                aria-label="Navigasi Cepat Layanan"
                className="hidden lg:flex items-center gap-gutter-lg px-7 py-2.5 rounded-full bg-surface/90 backdrop-blur-md border border-outline-variant/85 shadow-[0_10px_28px_-18px_rgba(0,83,219,0.28)] max-w-full whitespace-nowrap"
              >
                {quickNavLinks.map((link, idx) => (
                  <a
                    key={`desktop-${link.label}-${idx}`}
                    href={link.href}
                    className="shrink-0 font-body text-body-sm text-on-surface-variant hover:text-primary hover:-translate-y-0.5 transition-all duration-state-change py-0.5"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>

            {/* Hero Typography */}
            <div className="max-w-4xl mx-auto py-3 md:py-section flex flex-col items-center gap-4 md:gap-gutter-lg">
              <h1 className="headline-kinetic font-display text-display-lg-mobile sm:text-[48px] sm:leading-[54px] md:text-display-lg text-on-surface uppercase text-balance">
                {renderMultiline(settings.hero_title)}
              </h1>

              <p className="animate-hero-up delay-150 font-body text-body-sm sm:text-body-lg text-on-surface max-w-2xl text-pretty leading-relaxed">
                {settings.hero_subtitle}
              </p>

              <div className="animate-hero-up delay-225 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2 w-full sm:w-auto">
                <Link
                  href="/checkout"
                  className="btn-motion btn-auto-sheen animate-auto-glow-ring min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-7 py-3.5 rounded-lg border border-primary shadow-[0_12px_26px_-12px_rgba(0,83,219,0.58)] hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{settings.hero_cta}</span>
                </Link>
                <Link
                  href="/portofolio"
                  className="btn-motion min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-surface/95 text-primary font-body text-label-lg px-7 py-3.5 rounded-lg border border-primary/50 shadow-[0_8px_22px_-16px_rgba(15,23,42,0.22)] hover:border-primary hover:bg-surface-container-high"
                >
                  <span>{settings.hero_secondary_cta || 'Lihat Portofolio'}</span>
                </Link>
              </div>
            </div>

            {/* Scroll Cue */}
            <a
              href="#tools-strip"
              className="animate-hero-up delay-400 mt-4 md:mt-gutter-lg inline-flex flex-col items-center gap-gutter-xs text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span className="font-label text-label-md uppercase">{hs.hero_scroll_label}</span>
              <span
                className="material-symbols-outlined text-title-lg animate-bounce-cue"
                aria-hidden="true"
              >
                keyboard_arrow_down
              </span>
            </a>
          </div>
        </section>

        {/* Tools & Platform Strip */}
        <section id="tools-strip" className="border-y border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin">
            <ToolsMarquee tools={settings.marquee_tools} />
          </div>
        </section>

        {/* Section 1: Edit Video & Edit Feed */}
        <section id="edit-video" className="py-9 md:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-gutter-xl items-center">
            <Reveal
              variant="fade-right"
              className="lg:col-span-5 flex flex-col items-start gap-3 md:gap-gutter-lg"
            >
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.edit_video.title)}
              </h2>
              <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty max-w-prose leading-relaxed">
                {hs.edit_video.description}
              </p>
              <Link
                href="/paket-harga"
                className="btn-motion min-h-[46px] md:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.5)] hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.edit_video.cta_label}</span>
              </Link>
            </Reveal>

            <Reveal variant="curtain" delay={120} className="lg:col-span-7">
              <ShowcaseFrame phaseDelayMs={0}>
                <SafeImage
                  src={settings.media.edit_video_img}
                  alt={hs.edit_video.title}
                  className="w-full aspect-[16/10] sm:aspect-[4/3] object-cover"
                  fallbackIcon="movie_edit"
                />
              </ShowcaseFrame>
            </Reveal>
          </div>
        </section>

        {/* Section 2: Layanan Kreatif Terlengkap */}
        {settings.sections.services_grid && (
          <section
            id="layanan"
            className="py-9 md:py-section-lg bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface bg-aurora-flow border-y border-outline-variant"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-6 md:gap-section">
              <Reveal
                variant="fade-up"
                className="max-w-3xl mx-auto text-center flex flex-col items-center gap-2 md:gap-gutter-md"
              >
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                  {hs.services_intro.title}
                </h2>
                <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty">
                  {hs.services_intro.description}
                </p>
              </Reveal>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 items-stretch">
                {satuanServices.map((service, idx) => (
                  <Reveal key={service.id} variant="fade-up" delay={idx * 80} className="h-full">
                    <article className="group card-motion studio-spotlight h-full flex flex-col justify-between gap-4 p-5 md:p-6 bg-surface border border-outline-variant/85 rounded-xl shadow-[0_12px_30px_-24px_rgba(15,23,42,0.2)] hover:border-primary/55 hover:shadow-[0_22px_44px_-24px_rgba(0,83,219,0.24)] transition-all">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-3.5">
                          <div
                            style={{ animationDelay: `${idx * 450}ms` }}
                            className="animate-auto-icon-bob icon-box-motion w-11 h-11 shrink-0 rounded-xl bg-surface-container-high/80 border border-primary/15 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary"
                          >
                            <span
                              className="material-symbols-outlined text-[22px]"
                              aria-hidden="true"
                            >
                              {service.icon || 'movie_edit'}
                            </span>
                          </div>
                          <header className="flex flex-col gap-0.5 min-w-0">
                            <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors leading-snug">
                              {service.title}
                            </h3>
                            <p className="font-body text-xs md:text-body-sm text-outline truncate md:whitespace-normal">
                              {service.subtitle}
                            </p>
                          </header>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                          {service.short_desc}
                        </p>
                      </div>
                      <footer className="pt-3.5 border-t border-outline-variant/65 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-body text-xs text-outline">
                          <span
                            className="material-symbols-outlined text-[15px] text-primary/80"
                            aria-hidden="true"
                          >
                            schedule
                          </span>
                          <span>{service.estimate}</span>
                        </span>
                        <AddToCartButton
                          serviceId={service.id}
                          title={service.package || service.title}
                          price={service.price}
                          imageUrl={service.media_url}
                          icon={service.icon || 'movie_edit'}
                          addedLabel="Masuk"
                          className="min-h-[38px] md:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-surface-container-low/80 md:bg-transparent border border-primary/35 md:border-transparent hover:md:bg-surface-container-low inline-flex items-center gap-1 font-body text-label-lg text-primary transition-colors"
                        >
                          <span>{hs.service_card_cta || 'Pesan'}</span>
                          <span
                            className="material-symbols-outlined text-[18px] arrow-nudge"
                            aria-hidden="true"
                          >
                            arrow_forward
                          </span>
                        </AddToCartButton>
                      </footer>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Section 3: 3D Animasi Logo & 3D Text Animasi */}
        {settings.sections.showcase_3d && (
          <section id="animasi-3d" className="py-9 md:py-section-lg bg-surface">
            <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-gutter-xl items-center">
              <Reveal variant="curtain" delay={100} className="lg:col-span-7 order-2 lg:order-1">
                <ShowcaseFrame phaseDelayMs={900}>
                  <SafeImage
                    src={settings.media.animasi_3d_img}
                    alt={hs.animasi_3d.title}
                    className="w-full aspect-[16/10] sm:aspect-[4/3] object-cover"
                    fallbackIcon="view_in_ar"
                  />
                </ShowcaseFrame>
              </Reveal>

              <Reveal
                variant="fade-left"
                className="lg:col-span-5 order-1 lg:order-2 flex flex-col items-start gap-3 md:gap-gutter-lg"
              >
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                  {renderMultiline(hs.animasi_3d.title)}
                </h2>
                <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty max-w-prose leading-relaxed">
                  {hs.animasi_3d.description}
                </p>
                <AddToCartButton
                  serviceId="3d-logo"
                  title={service3dLogo?.package || service3dLogo?.title || 'Edit 3D Animasi Logo'}
                  price={service3dLogo?.price}
                  imageUrl={settings.media.animasi_3d_img}
                  icon="view_in_ar"
                  addedLabel="Masuk Keranjang"
                  className="btn-motion min-h-[46px] md:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.5)] hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{hs.animasi_3d.cta_label}</span>
                </AddToCartButton>
              </Reveal>
            </div>
          </section>
        )}

        {/* Section 4: Videographer & Photographer */}
        <section
          id="produksi"
          className="py-9 md:py-section-lg bg-surface border-t border-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-gutter-xl items-center">
            <Reveal
              variant="fade-right"
              className="lg:col-span-5 flex flex-col items-start gap-3 md:gap-gutter-lg"
            >
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.produksi.title)}
              </h2>
              <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty max-w-prose leading-relaxed">
                {hs.produksi.description}
              </p>
              <AddToCartButton
                serviceId="videographer"
                title={
                  serviceVideographer?.package ||
                  serviceVideographer?.title ||
                  'Jasa Videographer (Sesi)'
                }
                price={serviceVideographer?.price}
                imageUrl={settings.media.produksi_img}
                icon="videocam"
                addedLabel="Masuk Keranjang"
                className="btn-motion min-h-[46px] md:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.5)] hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.produksi.cta_label}</span>
              </AddToCartButton>
            </Reveal>

            <Reveal variant="curtain" delay={120} className="lg:col-span-7">
              <ShowcaseFrame phaseDelayMs={1800}>
                <SafeImage
                  src={settings.media.produksi_img}
                  alt={hs.produksi.title}
                  className="w-full aspect-[16/10] sm:aspect-[4/3] object-cover"
                  fallbackIcon="videocam"
                />
              </ShowcaseFrame>
            </Reveal>
          </div>
        </section>

        {/* Section 5: Full-Width Parallax Banner */}
        <section className="relative overflow-hidden bg-surface-container-low border-y border-outline-variant">
          <div className="absolute inset-0 overflow-hidden">
            <ScrollParallax speed={0.12} className="w-full h-full">
              <SafeImage
                src={settings.media.banner_img}
                alt={hs.banner.title}
                className="w-full h-full object-cover animate-ken-burns"
                fallbackIcon="camera"
              />
            </ScrollParallax>
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/95 to-surface-container-high/85" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-page-margin py-9 md:py-section-lg">
            <Reveal
              variant="fade-up"
              className="max-w-2xl flex flex-col items-start gap-3 md:gap-gutter-lg py-2 md:py-gutter-xl"
            >
              <h2 className="font-display text-display-lg-mobile sm:text-[42px] sm:leading-[48px] md:text-display-lg text-on-surface text-balance">
                {renderMultiline(hs.banner.title)}
              </h2>
              <p className="font-body text-body-sm sm:text-body-lg text-on-surface text-pretty leading-relaxed">
                {hs.banner.description}
              </p>
              <a
                href="#kontak"
                className="btn-motion btn-auto-sheen animate-auto-glow-ring min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-7 py-3.5 rounded-lg border border-primary shadow-[0_12px_26px_-12px_rgba(0,83,219,0.55)] hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.banner.cta_label}</span>
              </a>
            </Reveal>
          </div>
        </section>

        {/* Section 6: Tentang ANINDITA */}
        <section id="tentang" className="py-9 md:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-gutter-xl items-center">
            <Reveal variant="curtain" delay={100} className="lg:col-span-6 order-2 lg:order-1">
              <ShowcaseFrame phaseDelayMs={2700}>
                <SafeImage
                  src={settings.media.tentang_img}
                  alt={hs.tentang.title}
                  className="w-full aspect-[16/10] sm:aspect-[4/3] object-cover"
                  fallbackIcon="groups"
                />
              </ShowcaseFrame>
            </Reveal>

            <Reveal
              variant="fade-left"
              className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-start gap-3 md:gap-gutter-lg"
            >
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.tentang.title)}
              </h2>
              <p className="font-body text-body-sm sm:text-body-md text-on-surface-variant text-pretty max-w-prose leading-relaxed">
                {hs.tentang.description}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
                <Link
                  href="/paket-harga"
                  className="btn-motion min-h-[46px] md:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary shadow-[0_10px_24px_-12px_rgba(0,83,219,0.5)] hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{hs.tentang.cta_primary}</span>
                </Link>
                <Link
                  href="/portofolio"
                  className="btn-motion min-h-[46px] md:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-6 py-3 rounded-lg border border-primary/50 hover:border-primary hover:bg-surface-container-high"
                >
                  <span>{hs.tentang.cta_secondary}</span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Section 7: Portofolio / Karya Terbaru */}
        <section
          id="portofolio"
          className="py-9 md:py-section-lg bg-gradient-to-b from-surface to-surface-container-high bg-aurora-flow border-t border-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-page-margin flex flex-col gap-5 md:gap-gutter-xl">
            <Reveal
              variant="fade-up"
              className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 md:gap-gutter-md"
            >
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                {hs.portfolio_intro.title}
              </h2>
              <Link
                href="/portofolio"
                className="group inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline w-fit py-1"
              >
                <span>{hs.portfolio_intro.cta_label}</span>
                <span
                  className="material-symbols-outlined text-title-md arrow-nudge"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </Link>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 items-stretch">
              {homePortfolio.map((item, idx) => (
                <Reveal key={item.id} variant="curtain" delay={idx * 120} className="h-full">
                  <article className="group card-motion studio-spotlight h-full flex flex-col justify-between bg-surface border border-outline-variant/85 rounded-xl overflow-hidden shadow-[0_14px_34px_-24px_rgba(15,23,42,0.22)] hover:border-primary/55 hover:shadow-[0_24px_48px_-26px_rgba(0,83,219,0.25)] transition-all">
                    <Link
                      href="/portofolio"
                      className="block media-frame media-auto-sheen aspect-[16/10] sm:aspect-video w-full bg-surface-container-high overflow-hidden"
                    >
                      <PortfolioMedia
                        src={item.media_url}
                        alt={item.title}
                        mode="card"
                        kenBurnsDelayMs={idx * 1600}
                      />
                    </Link>
                    <div className="p-5 md:p-6 flex flex-col gap-3.5 flex-1 justify-between">
                      <div className="flex flex-col gap-2">
                        <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors leading-snug">
                          {item.title}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <footer className="pt-3 border-t border-outline-variant/65">
                        <Link
                          href="/portofolio"
                          className="inline-flex items-center gap-1.5 py-1 font-body text-label-lg text-primary hover:underline"
                        >
                          <span>{hs.portfolio_card_cta || 'Lihat Detail Proyek'}</span>
                          <span
                            className="material-symbols-outlined text-[18px] arrow-nudge"
                            aria-hidden="true"
                          >
                            arrow_forward
                          </span>
                        </Link>
                      </footer>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
