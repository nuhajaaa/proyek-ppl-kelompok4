import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SafeImage } from '@/components/SafeImage';
import { getPublicPortfolio, getPublicServices, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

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

  const satuanServices = services.filter((s) => s.service_type === 'satuan').slice(0, 6);
  const featuredPortfolio = portfolio.filter((p) => p.is_featured_home);
  const homePortfolio = (featuredPortfolio.length > 0 ? featuredPortfolio : portfolio).slice(0, 2);
  const hs = settings.home_sections;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader settings={settings} />

      <main className="flex-1">
        {/* Hero Section */}
        <section id="beranda" className="relative overflow-hidden bg-surface">
          <div className="absolute inset-0">
            <SafeImage
              src={settings.media.hero_bg}
              alt="Latar belakang kreatif biru gradasi putih studio ANINDITA"
              className="w-full h-full object-cover"
              fallbackIcon="auto_awesome"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-surface-container-high/75 via-surface/75 to-surface" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-page-margin pt-gutter-lg pb-section-lg flex flex-col items-center text-center">
            {/* Sub-navigation Pill Bar */}
            <nav
              aria-label="Navigasi Cepat Layanan"
              className="hidden lg:flex items-center gap-gutter-lg px-gutter-lg py-gutter-sm rounded-full bg-surface-container/90 border border-outline-variant mb-section"
            >
              <a
                href="#edit-video"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Edit Video
              </a>
              <a
                href="#layanan"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Edit Feed
              </a>
              <a
                href="#animasi-3d"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                3D Animasi Logo
              </a>
              <a
                href="#animasi-3d"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                3D Text Animasi
              </a>
              <a
                href="#produksi"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Videographer
              </a>
              <a
                href="#produksi"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Photographer
              </a>
              <a
                href="#portofolio"
                className="font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors duration-state-change"
              >
                Portofolio
              </a>
            </nav>

            {/* Hero Typography */}
            <div className="max-w-4xl mx-auto py-section flex flex-col items-center gap-gutter-lg">
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase text-balance">
                {renderMultiline(settings.hero_title)}
              </h1>

              <p className="font-body text-body-lg text-on-surface max-w-2xl text-pretty">
                {settings.hero_subtitle}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-sm">
                <Link
                  href="/checkout"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-xl py-3.5 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{settings.hero_cta}</span>
                </Link>
                <Link
                  href="/portofolio"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-gutter-xl py-3.5 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
                >
                  <span>{settings.hero_secondary_cta || 'Lihat Portofolio'}</span>
                </Link>
              </div>
            </div>

            {/* Scroll Cue */}
            <a
              href="#tools-strip"
              className="mt-gutter-lg inline-flex flex-col items-center gap-gutter-xs text-on-surface-variant hover:text-primary transition-colors duration-state-change"
            >
              <span className="font-label text-label-md uppercase">{hs.hero_scroll_label}</span>
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                keyboard_arrow_down
              </span>
            </a>
          </div>
        </section>

        {/* Tools & Platform Strip */}
        <section id="tools-strip" className="border-y border-outline-variant bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-gutter-md items-center text-center">
              {settings.marquee_tools.map((tool) => (
                <div key={tool} className="py-gutter-sm font-headline text-title-md text-outline">
                  {tool}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: Edit Video & Edit Feed */}
        <section id="edit-video" className="py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
              <span className="font-label text-label-md text-primary uppercase">
                {hs.edit_video.eyebrow}
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.edit_video.title)}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                {hs.edit_video.description}
              </p>
              <Link
                href="/paket-harga"
                className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.edit_video.cta_label}</span>
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                <SafeImage
                  src={settings.media.edit_video_img}
                  alt={hs.edit_video.title}
                  className="w-full aspect-[4/3] object-cover"
                  fallbackIcon="movie_edit"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Layanan Kreatif Terlengkap (Live from Supabase) */}
        {settings.sections.services_grid && (
          <section
            id="layanan"
            className="py-section-lg bg-gradient-to-b from-surface-container-high via-surface-container-low to-surface border-y border-outline-variant"
          >
            <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-section">
              <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-gutter-md">
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                  {hs.services_intro.title}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {hs.services_intro.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                {satuanServices.map((service) => (
                  <article
                    key={service.id}
                    className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg bg-surface-container border border-outline-variant rounded-md transition-colors duration-state-change ease-state-change hover:border-primary"
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <div className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                          {service.icon || 'movie_edit'}
                        </span>
                      </div>
                      <header className="flex flex-col gap-gutter-xs">
                        <h3 className="font-headline text-title-lg text-on-surface">
                          {service.title}
                        </h3>
                        <p className="font-body text-body-sm text-outline">{service.subtitle}</p>
                      </header>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {service.short_desc}
                      </p>
                    </div>
                    <footer className="pt-gutter-sm border-t border-outline-variant/60 flex items-center justify-between">
                      <span className="font-label text-label-md text-primary">
                        {service.estimate}
                      </span>
                      <Link
                        href={`/checkout?add=${encodeURIComponent(service.id)}`}
                        className="inline-flex items-center gap-1 font-body text-label-lg text-primary hover:underline"
                      >
                        <span>Pesan</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          arrow_forward
                        </span>
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Section 3: 3D Animasi Logo & 3D Text Animasi */}
        {settings.sections.showcase_3d && (
          <section id="animasi-3d" className="py-section-lg bg-surface">
            <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                  <SafeImage
                    src={settings.media.animasi_3d_img}
                    alt={hs.animasi_3d.title}
                    className="w-full aspect-[4/3] object-cover"
                    fallbackIcon="view_in_ar"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2 flex flex-col items-start gap-gutter-lg">
                <span className="font-label text-label-md text-primary uppercase">
                  {hs.animasi_3d.eyebrow}
                </span>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                  {renderMultiline(hs.animasi_3d.title)}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                  {hs.animasi_3d.description}
                </p>
                <Link
                  href="/checkout?add=3d-logo"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{hs.animasi_3d.cta_label}</span>
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Section 4: Videographer & Photographer */}
        <section id="produksi" className="py-section-lg bg-surface border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
              <span className="font-label text-label-md text-primary uppercase">
                {hs.produksi.eyebrow}
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.produksi.title)}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                {hs.produksi.description}
              </p>
              <Link
                href="/checkout?add=videographer"
                className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.produksi.cta_label}</span>
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                <SafeImage
                  src={settings.media.produksi_img}
                  alt={hs.produksi.title}
                  className="w-full aspect-[4/3] object-cover"
                  fallbackIcon="videocam"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Full-Width Parallax Banner */}
        <section className="relative overflow-hidden bg-surface-container-low border-y border-outline-variant">
          <div className="absolute inset-0">
            <SafeImage
              src={settings.media.banner_img}
              alt={hs.banner.title}
              className="w-full h-full object-cover"
              fallbackIcon="camera"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/95 to-surface-container-high/80" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-page-margin py-section-lg">
            <div className="max-w-2xl flex flex-col items-start gap-gutter-lg py-gutter-xl">
              <span className="font-label text-label-md text-primary uppercase">
                {hs.banner.eyebrow}
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
                {renderMultiline(hs.banner.title)}
              </h2>
              <p className="font-body text-body-lg text-on-surface text-pretty">
                {hs.banner.description}
              </p>
              <a
                href="#kontak"
                className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-xl py-3.5 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
              >
                <span>{hs.banner.cta_label}</span>
              </a>
            </div>
          </div>
        </section>

        {/* Section 6: Tentang ANINDITA */}
        <section id="tentang" className="py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6">
              <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-container">
                <SafeImage
                  src={settings.media.tentang_img}
                  alt={hs.tentang.title}
                  className="w-full aspect-[4/3] object-cover"
                  fallbackIcon="groups"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
              <span className="font-label text-label-md text-primary uppercase">
                {hs.tentang.eyebrow}
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance">
                {renderMultiline(hs.tentang.title)}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                {hs.tentang.description}
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  href="/paket-harga"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container"
                >
                  <span>{hs.tentang.cta_primary}</span>
                </Link>
                <Link
                  href="/portofolio"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-primary font-body text-label-lg px-gutter-lg py-3 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
                >
                  <span>{hs.tentang.cta_secondary}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Portofolio / Karya Terbaru (Live from Supabase) */}
        <section
          id="portofolio"
          className="py-section-lg bg-gradient-to-b from-surface to-surface-container-high border-t border-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-baseline justify-between gap-gutter-md">
              <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                {hs.portfolio_intro.title}
              </h2>
              <Link
                href="/portofolio"
                className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline"
              >
                <span>{hs.portfolio_intro.cta_label}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              {homePortfolio.map((item) => (
                <article
                  key={item.id}
                  className="h-full flex flex-col justify-between bg-surface-container border border-outline-variant rounded-md overflow-hidden"
                >
                  <div className="aspect-video w-full bg-surface-container-high overflow-hidden">
                    <SafeImage
                      src={item.media_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackIcon="perm_media"
                    />
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1 justify-between">
                    <div className="flex flex-col gap-gutter-sm">
                      <header className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-primary uppercase">
                          {item.category}
                        </span>
                        <h3 className="font-headline text-title-lg text-on-surface">{item.title}</h3>
                      </header>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {item.description}
                      </p>
                    </div>
                    <footer className="pt-gutter-sm">
                      <Link
                        href="/portofolio"
                        className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline"
                      >
                        <span>Lihat Detail Proyek</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          arrow_forward
                        </span>
                      </Link>
                    </footer>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
