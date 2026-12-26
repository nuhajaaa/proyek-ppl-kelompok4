'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatedLogoWordmark } from '@/components/AnimatedLogoWordmark';
import { DesktopNotchNav } from '@/components/DesktopNotchNav';
import {
  CART_LANDED_EVENT,
  CART_UPDATED_EVENT,
  getCartTotalCount,
} from '@/lib/cart';
import { recordMobileTabNavigation } from '@/lib/mobile-tab-transition';
import type { SiteSettings } from '@/types/studio';

interface SiteHeaderProps {
  settings: SiteSettings;
}

export function SiteHeader({ settings }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const syncCartCount = () => {
      setCartCount(getCartTotalCount());
    };

    const onCartLanded = () => {
      syncCartCount();
      setCartPulseKey((prev) => prev + 1);
    };

    syncCartCount();
    window.addEventListener('storage', syncCartCount);
    window.addEventListener(CART_UPDATED_EVENT, syncCartCount);
    window.addEventListener(CART_LANDED_EVENT, onCartLanded);
    return () => {
      window.removeEventListener('storage', syncCartCount);
      window.removeEventListener(CART_UPDATED_EVENT, syncCartCount);
      window.removeEventListener(CART_LANDED_EVENT, onCartLanded);
    };
  }, []);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Proactively warm Next.js Router Cache for all public tabs right after initial mount
  // so clicking Beranda / Paket & Harga / Portofolio / Checkout switches tabs instantaneously
  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    const routesToWarm = [
      '/',
      settings.sections.pricing_page ? '/paket-harga' : null,
      settings.sections.case_studies ? '/portofolio' : null,
      settings.sections.checkout_wa ? '/checkout' : null,
    ].filter((r): r is string => Boolean(r) && r !== pathname);

    const timer = window.setTimeout(() => {
      for (const route of routesToWarm) {
        router.prefetch(route);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [
    pathname,
    router,
    settings.sections.pricing_page,
    settings.sections.case_studies,
    settings.sections.checkout_wa,
  ]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hs = settings.home_sections;
  const navItems = [
    {
      href: '/',
      label: hs.nav_home_label || 'Beranda',
      icon: 'home',
      active: pathname === '/',
      visible: true,
    },
    {
      href: '/paket-harga',
      label: hs.nav_pricing_label || 'Paket & Harga',
      icon: 'sell',
      active: pathname === '/paket-harga',
      visible: settings.sections.pricing_page,
    },
    {
      href: '/portofolio',
      label: hs.nav_portfolio_label || 'Portofolio',
      icon: 'photo_library',
      active: pathname === '/portofolio',
      visible: settings.sections.case_studies,
    },
  ].filter((item) => item.visible);

  const isAdminRoute = pathname.startsWith('/admin');
  const isCheckoutActive = pathname === '/checkout';
  const desktopNavItems = [
    ...navItems.map((item) => ({ ...item, isCart: false })),
    ...(settings.sections.checkout_wa
      ? [
          {
            href: '/checkout',
            label: hs.nav_checkout_label || 'Checkout',
            icon: 'shopping_bag',
            active: isCheckoutActive,
            isCart: true,
          },
        ]
      : []),
  ];
  const logoHeight = Math.max(20, Math.min(64, Number(settings.logo_height) || 32));
  const ctaHref = '#kontak';
  const ctaLabel = settings.home_sections.header_cta_label || 'Hubungi Kami';

  function handleContactCtaClick(e: React.MouseEvent<HTMLAnchorElement>) {
    setMobileOpen(false);
    const target = document.getElementById('kontak');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.location.hash !== '#kontak') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#kontak`);
      }
    }
  }

  if (isAdminRoute) return null;

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-50 border-b md:border-b-0 md:bg-transparent md:backdrop-blur-none md:shadow-none transition-all duration-300 ${
        scrolled
          ? 'bg-surface/95 backdrop-blur-md border-outline-variant shadow-[0_10px_28px_-20px_rgba(0,83,219,0.3)]'
          : 'bg-surface/90 backdrop-blur border-outline-variant'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin h-14 md:h-[68px] flex items-center justify-between gap-2.5 md:gap-gutter-lg">
        {/* Brand Mark — Continuous Sequential Looping Letter Wordmark */}
        <Link
          href="/"
          prefetch
          onClick={() => {
            if (pathname === '/') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              recordMobileTabNavigation(pathname, '/');
            }
          }}
          aria-label={settings.studio_name}
          className={`relative z-10 inline-flex items-center min-w-0 shrink py-1.5 -my-1.5 rounded transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            scrolled ? 'md:translate-y-[2.5px]' : ''
          }`}
        >
          <AnimatedLogoWordmark
            src={settings.logo_url || '/images/anindita-logo-blue.png'}
            alt={settings.studio_name}
            height={logoHeight}
          />
        </Link>

        {/* Unified Full-Width Desktop Curved-Bottom Header & Hanging Cobalt Orb (Desktop Only) */}
        <DesktopNotchNav
          items={desktopNavItems}
          headerRef={headerRef}
          scrolled={scrolled}
          cartCount={cartCount}
          cartPulseKey={cartPulseKey}
        />

        {/* Right Controls: Primary CTA + Mobile Toggle */}
        <div
          className={`relative z-10 flex items-center gap-2 sm:gap-3 shrink-0 transition-transform duration-300 ${
            scrolled ? 'md:translate-y-[2.5px]' : ''
          }`}
        >
          <a
            href={ctaHref}
            onClick={handleContactCtaClick}
            className="btn-motion btn-auto-sheen hidden sm:inline-flex shrink-0 items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-md md:px-5 py-2 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>{ctaLabel}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary transition-all duration-200 active:scale-95"
          >
            <span
              className={`material-symbols-outlined text-title-lg transition-transform duration-200 ${
                mobileOpen ? 'rotate-90' : ''
              }`}
              aria-hidden="true"
            >
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="drawer-enter md:hidden bg-surface border-t border-outline-variant px-4 py-4 shadow-lg max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
          <nav aria-label="Navigasi Mobile" className="flex flex-col gap-1.5">
            {navItems.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => {
                  const targetPath = item.href.split('#')[0] || '/';
                  if (targetPath === pathname) {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else {
                    recordMobileTabNavigation(pathname, targetPath);
                  }
                  setMobileOpen(false);
                }}
                style={{ animationDelay: `${idx * 45}ms` }}
                className={`animate-hero-up min-h-[44px] px-3 py-2 rounded-md flex items-center gap-3 transition-colors ${
                  item.active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-md shrink-0 ${
                    item.active ? 'text-primary' : 'text-outline'
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="font-body text-title-md leading-tight">{item.label}</span>
              </Link>
            ))}

            {settings.sections.checkout_wa && (
              <Link
                href="/checkout"
                prefetch
                onClick={() => {
                  recordMobileTabNavigation(pathname, '/checkout');
                  setMobileOpen(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-md flex items-center justify-between gap-3 transition-colors ${
                  isCheckoutActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`material-symbols-outlined text-title-md shrink-0 ${
                      isCheckoutActive ? 'text-primary' : 'text-outline'
                    }`}
                    aria-hidden="true"
                  >
                    shopping_bag
                  </span>
                  <span className="font-body text-title-md leading-tight">
                    {hs.nav_checkout_label || 'Checkout'}
                  </span>
                </span>
                {cartCount > 0 && (
                  <span className="shrink-0 min-w-[24px] h-6 px-1.5 rounded-full bg-primary text-on-primary font-label text-xs flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            <div className="grid grid-cols-1 gap-2 pt-3 mt-2 border-t border-outline-variant">
              <a
                href={ctaHref}
                onClick={handleContactCtaClick}
                className="btn-motion min-h-[46px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-4 py-2.5 rounded border border-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span>{ctaLabel}</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
