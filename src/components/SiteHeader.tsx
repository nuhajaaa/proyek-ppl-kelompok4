'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/types/studio';

interface SiteHeaderProps {
  settings: SiteSettings;
}

const CART_STORAGE_KEY = 'anindita_cart_v1';

export function SiteHeader({ settings }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const syncCartCount = () => {
      try {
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

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin h-20 flex items-center justify-between gap-gutter-lg">
        {/* Brand Mark */}
        <Link
          href="/"
          className="inline-flex items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img
            src={settings.logo_url || '/images/anindita-logo-blue.png'}
            alt={settings.studio_name}
            style={{ height: `${logoHeight}px` }}
            className="w-auto object-contain"
          />
        </Link>

        {/* Desktop Main Nav */}
        <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-gutter-xl">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 font-body text-label-lg transition-colors duration-state-change ease-state-change ${
                item.active ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full tabular-nums">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Primary CTA + Admin Link + Mobile Toggle */}
        <div className="flex items-center gap-gutter-sm">
          <Link
            href="/admin"
            title="Admin Dashboard"
            aria-label="Buka Admin Dashboard"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              admin_panel_settings
            </span>
          </Link>

          <a
            href={ctaHref}
            className="shrink-0 inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary font-body text-label-lg px-gutter-md md:px-gutter-lg py-2.5 rounded border border-primary transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>{settings.home_sections.header_cta_label || 'Hubungi Kami'}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-surface-container border-t border-outline-variant px-page-margin py-gutter-lg">
          <nav aria-label="Navigasi Mobile" className="flex flex-col gap-gutter-md">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`font-body text-title-md py-gutter-xs flex items-center justify-between ${
                  item.active ? 'text-primary' : 'text-on-surface'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full tabular-nums">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
            <a
              href={ctaHref}
              onClick={() => setMobileOpen(false)}
              className="font-body text-title-md text-primary py-gutter-xs"
            >
              Hubungi Kami
            </a>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="font-body text-body-sm text-outline py-gutter-xs border-t border-outline-variant pt-gutter-sm"
            >
              Admin Dashboard →
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
