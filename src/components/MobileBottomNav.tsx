'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CART_LANDED_EVENT,
  CART_UPDATED_EVENT,
  getCartTotalCount,
} from '@/lib/cart';
import { recordMobileTabNavigation } from '@/lib/mobile-tab-transition';
import type { SiteSettings } from '@/types/studio';

interface MobileBottomNavProps {
  settings: SiteSettings;
}

const BAR_HEIGHT = 68;
const INNER_PAD_X = 14;

function getSlotCenterX(barWidth: number, count: number, index: number): number {
  const usableW = Math.max(160, barWidth - INNER_PAD_X * 2);
  const slotW = usableW / Math.max(1, count);
  return INNER_PAD_X + slotW * (index + 0.5);
}

/**
 * Generates the exact C1-continuous concave U-notch bar silhouette matching the reference:
 * clean white rounded floating bar with a smooth liquid cradle around the floating active orb
 * and clean space below the valley for the active tab label.
 */
function buildCurvedBarPath(width: number, height: number, cx: number): string {
  const safeW = Math.max(240, width);
  const scale = Math.min(1, safeW / 352);
  const rt = 11 * scale;
  const rb = 24 * scale;
  const notchHalf = 40 * scale;
  const notchDepth = 34 * scale;

  const minCx = rt + notchHalf;
  const maxCx = safeW - rt - notchHalf;
  const c = Math.max(minCx, Math.min(maxCx, cx));

  const lx = c - notchHalf;
  const rx = c + notchHalf;
  const c1 = 26.5 * scale;
  const c2 = 25.5 * scale;

  return [
    `M 0 ${rt.toFixed(2)}`,
    `Q 0 0 ${rt.toFixed(2)} 0`,
    `L ${lx.toFixed(2)} 0`,
    `C ${(c - c1).toFixed(2)} 0 ${(c - c2).toFixed(2)} ${notchDepth.toFixed(2)} ${c.toFixed(
      2
    )} ${notchDepth.toFixed(2)}`,
    `C ${(c + c2).toFixed(2)} ${notchDepth.toFixed(2)} ${(c + c1).toFixed(2)} 0 ${rx.toFixed(
      2
    )} 0`,
    `L ${(safeW - rt).toFixed(2)} 0`,
    `Q ${safeW.toFixed(2)} 0 ${safeW.toFixed(2)} ${rt.toFixed(2)}`,
    `L ${safeW.toFixed(2)} ${(height - rb).toFixed(2)}`,
    `Q ${safeW.toFixed(2)} ${height} ${(safeW - rb).toFixed(2)} ${height}`,
    `L ${rb.toFixed(2)} ${height}`,
    `Q 0 ${height} 0 ${(height - rb).toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * Persistent mobile-only (< md) floating curved-notch bottom navigation bar.
 * Mounted in RootLayout so the concave SVG notch and floating ANINDITA cobalt orb
 * glide smoothly via 60fps spring physics across every tab switch.
 */
export function MobileBottomNav({ settings }: MobileBottomNavProps) {
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [barWidth, setBarWidth] = useState(356);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const svgPathRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const pendingSafetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHiddenRoute = pathname.startsWith('/admin');

  // Auto-hide bottom nav while mobile user is actively typing in an input/textarea/select
  // so the curved bar & virtual keyboard never cover the focused field
  useEffect(() => {
    if (isHiddenRoute || typeof window === 'undefined') return;

    const isEditableTarget = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(type);
      }
      return el.isContentEditable;
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!window.matchMedia('(max-width: 767px)').matches) return;
      if (isEditableTarget(e.target)) {
        if (blurTimerRef.current) {
          clearTimeout(blurTimerRef.current);
          blurTimerRef.current = null;
        }
        setKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
      blurTimerRef.current = setTimeout(() => {
        if (!isEditableTarget(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 140);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, [isHiddenRoute]);

  useEffect(() => {
    const sync = () => setCartCount(getCartTotalCount());
    const onLanded = () => {
      sync();
      setCartPulseKey((prev) => prev + 1);
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(CART_UPDATED_EVENT, sync);
    window.addEventListener(CART_LANDED_EVENT, onLanded);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CART_UPDATED_EVENT, sync);
      window.removeEventListener(CART_LANDED_EVENT, onLanded);
    };
  }, []);

  useEffect(() => {
    setPendingHref(null);
    if (pendingSafetyRef.current) {
      clearTimeout(pendingSafetyRef.current);
      pendingSafetyRef.current = null;
    }
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (pendingSafetyRef.current) clearTimeout(pendingSafetyRef.current);
      if (animRef.current.rafId) cancelAnimationFrame(animRef.current.rafId);
    };
  }, []);

  const items = useMemo(
    () =>
      [
        {
          href: '/',
          label: 'Beranda',
          shortLabel: 'Beranda',
          icon: 'home',
          visible: true,
        },
        {
          href: '/paket-harga',
          label: 'Paket & Harga',
          shortLabel: 'Paket',
          icon: 'sell',
          visible: settings.sections.pricing_page,
        },
        {
          href: '/portofolio',
          label: 'Portofolio',
          shortLabel: 'Portofolio',
          icon: 'photo_library',
          visible: settings.sections.case_studies,
        },
        {
          href: '/checkout',
          label: 'Keranjang Checkout',
          shortLabel: 'Keranjang',
          icon: 'shopping_bag',
          visible: settings.sections.checkout_wa,
          isCart: true,
        },
      ].filter((item) => item.visible),
    [
      settings.sections.pricing_page,
      settings.sections.case_studies,
      settings.sections.checkout_wa,
    ]
  );

  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const effectiveHref = pendingHref ?? normalizedPathname;
  const matchedIndex = items.findIndex((item) => item.href === effectiveHref);
  const activeIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const activeItem = items[activeIndex];
  const isTransitioning = pendingHref !== null && pendingHref !== normalizedPathname;

  const initialGeometryRef = useRef<{ width: number; cx: number; path: string } | null>(null);
  if (!initialGeometryRef.current) {
    const cx = getSlotCenterX(356, Math.max(1, items.length), activeIndex);
    initialGeometryRef.current = {
      width: 356,
      cx,
      path: buildCurvedBarPath(356, BAR_HEIGHT, cx),
    };
  }

  // Spring physics state (mutated inside rAF — zero React re-renders per frame)
  const animRef = useRef<{
    initialized: boolean;
    x: number;
    vx: number;
    targetX: number;
    lastWidth: number;
    rafId: number;
    lastTime: number;
  }>({
    initialized: false,
    x: initialGeometryRef.current.cx,
    vx: 0,
    targetX: initialGeometryRef.current.cx,
    lastWidth: 356,
    rafId: 0,
    lastTime: 0,
  });

  const paintVisuals = useCallback(
    (width: number, cx: number, vx = 0) => {
      const pathEl = svgPathRef.current;
      if (pathEl) {
        pathEl.setAttribute('d', buildCurvedBarPath(width, BAR_HEIGHT, cx));
      }
      const orbEl = orbRef.current;
      if (orbEl) {
        const scale = Math.min(1, Math.max(240, width) / 352);
        const minCx = 11 * scale + 40 * scale;
        const maxCx = Math.max(240, width) - minCx;
        const clampedX = Math.max(minCx, Math.min(maxCx, cx));
        const speed = Math.abs(vx);
        const stretch = Math.min(0.11, speed * 0.00012);
        const hopY = Math.min(3.5, speed * 0.0042);
        const sx = (1 + stretch).toFixed(3);
        const sy = (1 - stretch * 0.65).toFixed(3);
        orbEl.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${(-hopY).toFixed(
          2
        )}px, 0) translate3d(-50%, 0, 0) scale(${sx}, ${sy})`;
      }
    },
    []
  );

  // Measure actual container width responsively across all phone sizes
  useEffect(() => {
    if (isHiddenRoute) return;
    const node = barRef.current;
    if (!node) return;

    const updateWidth = () => {
      const w = node.getBoundingClientRect().width;
      if (w > 120) {
        setBarWidth(w);
      }
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth, { passive: true });
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isHiddenRoute]);

  // Animate concave SVG notch & floating orb smoothly with damped spring physics
  useEffect(() => {
    if (isHiddenRoute || items.length === 0) return;

    const targetX = getSlotCenterX(barWidth, items.length, activeIndex);
    const state = animRef.current;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    state.targetX = targetX;

    if (!state.initialized || reducedMotion) {
      state.initialized = true;
      state.x = targetX;
      state.vx = 0;
      state.lastWidth = barWidth;
      paintVisuals(barWidth, targetX, 0);
      return;
    }

    // If only width changed (e.g. first ResizeObserver measurement), rescale cleanly without fake bounce
    if (state.lastWidth !== barWidth) {
      const ratio = barWidth / Math.max(1, state.lastWidth);
      state.x = state.x * ratio;
      state.lastWidth = barWidth;
      if (Math.abs(targetX - state.x) < 1.5 && Math.abs(state.vx) < 1) {
        state.x = targetX;
        state.vx = 0;
        paintVisuals(barWidth, targetX, 0);
        return;
      }
    }

    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }

    const stiffness = 290;
    const damping = 25;
    state.lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - state.lastTime) / 1000));
      state.lastTime = now;

      const displacement = state.targetX - state.x;
      const accel = displacement * stiffness - state.vx * damping;
      state.vx += accel * dt;
      state.x += state.vx * dt;

      if (Math.abs(state.targetX - state.x) < 0.18 && Math.abs(state.vx) < 0.45) {
        state.x = state.targetX;
        state.vx = 0;
        state.rafId = 0;
        paintVisuals(barWidth, state.x, 0);
        return;
      }

      paintVisuals(barWidth, state.x, state.vx);
      state.rafId = requestAnimationFrame(step);
    };

    state.rafId = requestAnimationFrame(step);
    return () => {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    };
  }, [activeIndex, barWidth, isHiddenRoute, items.length, paintVisuals]);

  if (isHiddenRoute || items.length === 0) return null;

  const staticInitialPath = initialGeometryRef.current.path;
  const staticInitialCx = initialGeometryRef.current.cx;

  function handleTabClick(targetHref: string) {
    if (targetHref === normalizedPathname) {
      if (typeof window !== 'undefined' && window.scrollY > 40) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    recordMobileTabNavigation(normalizedPathname, targetHref);
    setPendingHref(targetHref);
    if (pendingSafetyRef.current) clearTimeout(pendingSafetyRef.current);
    pendingSafetyRef.current = setTimeout(() => {
      setPendingHref(null);
    }, 4500);
  }

  return (
    <>
      {/* Sleek Mobile Hairline Transition Progress Bar (top edge during tab fetch) */}
      {isTransitioning && (
        <div
          aria-hidden="true"
          className="md:hidden fixed top-0 inset-x-0 z-[70] h-[2.5px] bg-primary-container/60 overflow-hidden pointer-events-none"
        >
          <div className="mobile-tab-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-primary/40 via-primary to-[#3B82F6]" />
        </div>
      )}

      {/* Floating Curved-Notch Bottom Navigation Bar (Mobile Only) */}
      <nav
        aria-label="Navigasi Cepat Mobile"
        aria-hidden={keyboardOpen ? true : undefined}
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3 pt-6 pb-[calc(0.65rem+env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          keyboardOpen ? 'translate-y-[140%] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          ref={barRef}
          style={{ height: `${BAR_HEIGHT}px` }}
          className={`relative max-w-[420px] mx-auto select-none ${
            keyboardOpen ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* True Transparent Concave U-Cutout Pure White Bar SVG */}
          <svg
            aria-hidden="true"
            width={barWidth}
            height={BAR_HEIGHT}
            viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none drop-shadow-[0_10px_26px_rgba(15,23,42,0.16)]"
          >
            <path
              ref={svgPathRef}
              d={staticInitialPath}
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.25"
            />
          </svg>

          {/* Floating Active Cobalt Orb nestled cleanly inside the concave cradle */}
          <div
            ref={orbRef}
            data-cart-target={activeItem?.isCart ? 'header-mobile' : undefined}
            aria-hidden="true"
            style={{
              top: '-20px',
              left: 0,
              transform: `translate3d(${staticInitialCx}px, 0, 0) translate3d(-50%, 0, 0)`,
            }}
            className="pointer-events-none absolute z-20 w-[44px] h-[44px] min-[375px]:w-[46px] min-[375px]:h-[46px] rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_10px_22px_-5px_rgba(0,83,219,0.58)] will-change-transform"
          >
            {activeItem && (
              <span
                key={`${activeItem.href}-${activeItem.isCart ? cartPulseKey : 0}`}
                className={`mobile-orb-icon-enter material-symbols-outlined text-[23px] leading-none ${
                  activeItem.isCart && cartPulseKey > 0 ? 'cart-receive-bounce' : ''
                }`}
              >
                {activeItem.icon}
              </span>
            )}
            {activeItem?.isCart && cartCount > 0 && (
              <span
                key={`${cartCount}-${cartPulseKey}`}
                className="animate-badge-pop absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-surface text-primary border-2 border-primary font-label text-[10px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
              >
                {cartCount}
              </span>
            )}
          </div>

          {/* Interactive Tab Hit Targets, Resting Icons & Tab Labels */}
          <div
            style={{
              paddingLeft: `${INNER_PAD_X}px`,
              paddingRight: `${INNER_PAD_X}px`,
              gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
            }}
            className="relative z-10 grid h-full"
          >
            {items.map((item, idx) => {
              const isActive = idx === activeIndex;
              const isCart = Boolean(item.isCart);
              const badge = isCart && cartCount > 0 ? cartCount : undefined;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  onClick={() => handleTabClick(item.href)}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={item.href === normalizedPathname ? 'page' : undefined}
                  className="relative flex flex-col items-center justify-end pb-[8px] gap-[3px] h-full px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
                >
                  <span
                    data-cart-target={isCart && !isActive ? 'header-mobile' : undefined}
                    className={`relative inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'opacity-0 translate-y-2 scale-75 pointer-events-none'
                        : 'opacity-100 translate-y-0 scale-100 text-on-surface-variant active:scale-90'
                    }`}
                  >
                    <span
                      key={isCart ? cartPulseKey : undefined}
                      className={`material-symbols-outlined text-[22px] ${
                        isCart && cartPulseKey > 0 ? 'cart-receive-bounce text-primary' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    {badge !== undefined && !isActive && (
                      <span
                        key={`${badge}-${cartPulseKey}`}
                        className="animate-badge-pop absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary font-label text-[10px] leading-none flex items-center justify-center tabular-nums shadow-sm"
                      >
                        {badge}
                      </span>
                    )}
                  </span>

                  <span
                    className={`font-body text-[10.5px] leading-tight truncate max-w-full transition-colors duration-200 ${
                      isActive
                        ? 'font-semibold text-primary'
                        : 'font-medium text-on-surface-variant'
                    }`}
                  >
                    {item.shortLabel}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
