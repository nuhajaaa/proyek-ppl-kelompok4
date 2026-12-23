'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/types/studio';

interface SiteHeaderProps {
  settings: SiteSettings;
}

const CART_STORAGE_KEY = 'anindita_cart_v2';
const LEGACY_CART_STORAGE_KEY = 'anindita_cart_v1';

export function SiteHeader({ settings }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const syncCartCount = () => {
      try {
        localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) {
          setCartCount(0);
          return;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const total = parsed.reduce(
            (sum: number, item: { qty?: number }) => sum + (Number(item?.qty) || 0),
            0
          );
          setCartCount(total);
        }
      } catch {
        setCartCount(0);
      }
    };

    syncCartCount();
    window.addEventListener('storage', syncCartCount);
    window.addEventListener('anindita-cart-updated', syncCartCount);
    return () => {
      window.removeEventListener('storage', syncCartCount);
      window.removeEventListener('anindita-cart-updated', syncCartCount);
    };
  }, []);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { href: '/#layanan', label: 'Layanan', active: pathname === '/', visible: true },
    {
      href: '/paket-harga',
      label: 'Paket & Harga',
      active: pathname === '/paket-harga',
      visible: settings.sections.pricing_page,
    },
    {
      href: '/portofolio',
      label: 'Portofolio',
      active: pathname === '/portofolio',
      visible: settings.sections.case_studies,
    },
    {
      href: '/checkout',
      label: 'Checkout',
      active: pathname === '/checkout',
      visible: settings.sections.checkout_wa,
      badge: cartCount > 0 ? cartCount : undefined,
    },
  ].filter((item) => item.visible);

  const logoHeight = Math.max(20, Math.min(64, Number(settings.logo_height) || 32));
  const ctaHref = pathname === '/checkout' ? '#ringkasan-whatsapp' : '#kontak';
  const ctaLabel = settings.home_sections.header_cta_label || 'Hubungi Kami';

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? 'bg-surface/95 backdrop-blur-md border-outline-variant shadow-[0_10px_28px_-20px_rgba(0,83,219,0.3)]'
          : 'bg-surface/90 backdrop-blur border-outline-variant'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin h-16 md:h-20 flex items-center justify-between gap-3 md:gap-gutter-lg">
        {/* Brand Mark */}
        <Link
          href="/"
          className="inline-flex items-center min-w-0 shrink rounded transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img
            src={settings.logo_url || '/images/anindita-logo-blue.png'}
            alt={settings.studio_name}
            style={{ height: `${logoHeight}px` }}
            className="max-h-7 sm:max-h-12 w-auto object-contain"
          />
        </Link>

        {/* Desktop Main Nav */}
        <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-gutter-xl">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={`nav-link-motion inline-flex items-center gap-1.5 font-body text-label-lg transition-colors duration-state-change ease-state-change ${
                item.active ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  key={item.badge}
                  className="animate-badge-pop font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full tabular-nums"
                >
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Mobile Cart + Desktop Admin + Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-gutter-sm shrink-0">
          {settings.sections.checkout_wa && (
            <Link
              href="/checkout"
              aria-label="Keranjang Checkout"
              className="md:hidden relative inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary hover:text-primary transition-all duration-200 active:scale-95"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shopping_bag
              </span>
              {cartCount > 0 && (
                <span
                  key={cartCount}
                  className="animate-badge-pop absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center tabular-nums"
                >
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          <Link
            href="/admin"
            title="Admin Dashboard"
            aria-label="Buka Admin Dashboard"
            className="group hidden sm:inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary hover:-translate-y-0.5 transition-all duration-200 active:scale-95"
          >
            <span
              className="material-symbols-outlined text-title-md transition-transform duration-200 group-hover:rotate-12"
              aria-hidden="true"
            >
              admin_panel_settings
            </span>
          </Link>

          <a
            href={ctaHref}
            className="btn-motion btn-auto-sheen hidden sm:inline-flex shrink-0 items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-md md:px-gutter-lg py-2.5 rounded border border-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
        <div className="drawer-enter md:hidden bg-surface border-t border-outline-variant px-4 py-4 shadow-sm">
          <nav aria-label="Navigasi Mobile" className="flex flex-col gap-1.5">
            {navItems.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                style={{ animationDelay: `${idx * 45}ms` }}
                className={`animate-hero-up min-h-[44px] px-3 rounded font-body text-title-md flex items-center justify-between transition-colors ${
                  item.active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="font-label text-label-sm bg-primary text-on-primary px-2 py-0.5 rounded-full tabular-nums">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}

            <div className="grid grid-cols-1 gap-2 pt-3 mt-2 border-t border-outline-variant">
              <a
                href={ctaHref}
                onClick={() => setMobileOpen(false)}
                className="btn-motion min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary font-body text-label-lg px-4 py-2.5 rounded border border-primary"
              >
                <span>{ctaLabel}</span>
              </a>

              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-surface-container-low text-on-surface-variant font-body text-body-sm px-4 py-2 rounded border border-outline-variant"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>Admin Dashboard</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
