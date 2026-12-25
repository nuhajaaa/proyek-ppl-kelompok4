'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { recordMobileTabNavigation } from '@/lib/mobile-tab-transition';

export interface DesktopNavItem {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  isCart?: boolean;
}

interface DesktopNotchNavProps {
  items: DesktopNavItem[];
  headerRef: RefObject<HTMLElement | null>;
  scrolled: boolean;
  cartCount?: number;
  cartPulseKey?: number;
}

const HEADER_HEIGHT = 68;
const MAX_ARCH_HEIGHT = 38;
const ARCH_HALF_WIDTH = 37;

/**
 * Generates the seamless desktop frosted-glass header silhouette & crisp border path.
 * - `depthFactor` (0..1): smoothly opens/closes the inverted bottom concave arch.
 * - `scrollFactor` (0..1): smoothly morphs from edge-to-edge full width at top of page
 *   into a floating rounded frosted-glass bar (`rt = 18px`, `rb = 20px`) on scroll.
 */
function buildUnifiedHeaderPaths(
  width: number,
  height: number,
  cx: number,
  depthFactor: number,
  scrollFactor: number
): { fillPath: string; strokePath: string } {
  const safeW = Math.max(320, width);
  const dFactor = Math.max(0, Math.min(1, depthFactor));
  const sFactor = Math.max(0, Math.min(1, scrollFactor));

  const maxInsetX = Math.max(12, (safeW - 1312) / 2);
  const left = maxInsetX * sFactor;
  const right = safeW - left;
  const top = 5 * sFactor;
  const bottom = height;
  const rt = 18 * sFactor;
  const rb = 20 * sFactor;
  const archH = MAX_ARCH_HEIGHT * dFactor;
  const hasArch = archH >= 0.35;

  const minCx = left + rb + ARCH_HALF_WIDTH + 10;
  const maxCx = right - rb - ARCH_HALF_WIDTH - 10;
  const c = Math.max(minCx, Math.min(maxCx, cx));
  const lx = c - ARCH_HALF_WIDTH;
  const rx = c + ARCH_HALF_WIDTH;
  const c1 = 23;
  const c2 = 24;
  const peakY = bottom - archH;

  const archRightToLeft = hasArch
    ? [
        `L ${rx.toFixed(2)} ${bottom}`,
        `C ${(c + c1).toFixed(2)} ${bottom} ${(c + c2).toFixed(2)} ${peakY.toFixed(2)} ${c.toFixed(
          2
        )} ${peakY.toFixed(2)}`,
        `C ${(c - c2).toFixed(2)} ${peakY.toFixed(2)} ${(c - c1).toFixed(2)} ${bottom} ${lx.toFixed(
          2
        )} ${bottom}`,
      ]
    : [];

  const fillPath = [
    `M ${(left + rt).toFixed(2)} ${top.toFixed(2)}`,
    `L ${(right - rt).toFixed(2)} ${top.toFixed(2)}`,
    `Q ${right.toFixed(2)} ${top.toFixed(2)} ${right.toFixed(2)} ${(top + rt).toFixed(2)}`,
    `L ${right.toFixed(2)} ${(bottom - rb).toFixed(2)}`,
    `Q ${right.toFixed(2)} ${bottom} ${(right - rb).toFixed(2)} ${bottom}`,
    ...archRightToLeft,
    `L ${(left + rb).toFixed(2)} ${bottom}`,
    `Q ${left.toFixed(2)} ${bottom} ${left.toFixed(2)} ${(bottom - rb).toFixed(2)}`,
    `L ${left.toFixed(2)} ${(top + rt).toFixed(2)}`,
    `Q ${left.toFixed(2)} ${top.toFixed(2)} ${(left + rt).toFixed(2)} ${top.toFixed(2)}`,
    'Z',
  ].join(' ');

  if (sFactor >= 0.04) {
    // Full rounded perimeter glass stroke when floating on scroll
    return { fillPath, strokePath: fillPath };
  }

  // Flush bottom hairline + concave arch when docked edge-to-edge at top of page
  const bottomLineStroke = hasArch
    ? [
        `M 0 ${bottom}`,
        `L ${lx.toFixed(2)} ${bottom}`,
        `C ${(c - c1).toFixed(2)} ${bottom} ${(c - c2).toFixed(2)} ${peakY.toFixed(2)} ${c.toFixed(
          2
        )} ${peakY.toFixed(2)}`,
        `C ${(c + c2).toFixed(2)} ${peakY.toFixed(2)} ${(c + c1).toFixed(2)} ${bottom} ${rx.toFixed(
          2
        )} ${bottom}`,
        `L ${safeW.toFixed(2)} ${bottom}`,
      ].join(' ')
    : `M 0 ${bottom} L ${safeW.toFixed(2)} ${bottom}`;

  return { fillPath, strokePath: bottomLineStroke };
}

/**
 * Desktop-only (hidden md:...) unified full-width curved-bottom header navigation.
 * Merges seamlessly into the header's own white surface with an inverted bottom concave arch
 * cradling the floating cobalt orb right below the active tab — driven by 60fps spring physics.
 */
export function DesktopNotchNav({
  items,
  headerRef,
  scrolled,
  cartCount = 0,
  cartPulseKey = 0,
}: DesktopNotchNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [layoutMetrics, setLayoutMetrics] = useState<{
    headerWidth: number;
    centers: number[];
  }>({ headerWidth: 1280, centers: [] });

  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const glassBgRef = useRef<HTMLDivElement | null>(null);
  const strokePathRef = useRef<SVGPathElement | null>(null);
  const highlightPathRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const pendingSafetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const effectivePath = pendingPath ?? normalizedPathname;

  const matchedIndex = items.findIndex((item) => {
    const cleanHref = item.href.split('#')[0] || '/';
    return cleanHref === effectivePath;
  });
  const hasActiveTab = matchedIndex >= 0;
  const activeItem = hasActiveTab ? items[matchedIndex] : null;
  const isTransitioning = pendingPath !== null && pendingPath !== normalizedPathname;

  const animRef = useRef<{
    initialized: boolean;
    x: number;
    vx: number;
    targetX: number;
    depth: number;
    vDepth: number;
    targetDepth: number;
    scrollProgress: number;
    vScroll: number;
    targetScroll: number;
    lastWidth: number;
    rafId: number;
    lastTime: number;
  }>({
    initialized: false,
    x: 640,
    vx: 0,
    targetX: 640,
    depth: 0,
    vDepth: 0,
    targetDepth: 0,
    scrollProgress: 0,
    vScroll: 0,
    targetScroll: 0,
    lastWidth: 1280,
    rafId: 0,
    lastTime: 0,
  });

  useEffect(() => {
    setPendingPath(null);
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

  const paintVisuals = useCallback(
    (width: number, cx: number, vx: number, depth: number, scrollProgress: number) => {
      const clampedDepth = Math.max(0, Math.min(1.06, depth));
      const clampedScroll = Math.max(0, Math.min(1, scrollProgress));
      const { fillPath, strokePath } = buildUnifiedHeaderPaths(
        width,
        HEADER_HEIGHT,
        cx,
        clampedDepth,
        clampedScroll
      );

      if (glassBgRef.current) {
        const cssClip = `path('${fillPath}')`;
        glassBgRef.current.style.clipPath = cssClip;
        glassBgRef.current.style.setProperty('-webkit-clip-path', cssClip);
      }
      if (strokePathRef.current) strokePathRef.current.setAttribute('d', strokePath);
      if (highlightPathRef.current) highlightPathRef.current.setAttribute('d', strokePath);

      const orbEl = orbRef.current;
      if (orbEl) {
        const maxInsetX = Math.max(12, (Math.max(320, width) - 1312) / 2);
        const left = maxInsetX * clampedScroll;
        const minCx = left + 20 * clampedScroll + ARCH_HALF_WIDTH + 10;
        const maxCx = Math.max(320, width) - minCx;
        const clampedX = Math.max(minCx, Math.min(maxCx, cx));
        const speed = Math.abs(vx);
        const stretch = Math.min(0.1, speed * 0.00011);
        const dipY = Math.min(3.2, speed * 0.0038);
        const presence = Math.max(0, Math.min(1, clampedDepth));
        const orbScale = 0.55 + presence * 0.45;
        const sx = (orbScale * (1 + stretch)).toFixed(3);
        const sy = (orbScale * (1 - stretch * 0.65)).toFixed(3);
        const retractOffset = -(1 - presence) * 16;
        orbEl.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${(
          retractOffset + dipY
        ).toFixed(2)}px, 0) translate3d(-50%, 0, 0) scale(${sx}, ${sy})`;
        orbEl.style.opacity = presence.toFixed(3);
      }
    },
    []
  );

  // Measure live full-width header and exact center X of every desktop tab link
  const measureGeometry = useCallback(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;
    const hRect = headerEl.getBoundingClientRect();
    if (hRect.width < 768) return;

    const centers = items.map((_, idx) => {
      const linkEl = tabRefs.current[idx];
      if (!linkEl) return hRect.width / 2;
      const lRect = linkEl.getBoundingClientRect();
      return lRect.left + lRect.width / 2 - hRect.left;
    });

    setLayoutMetrics((prev) => {
      const sameWidth = Math.abs(prev.headerWidth - hRect.width) < 0.5;
      const sameCenters =
        prev.centers.length === centers.length &&
        prev.centers.every((v, i) => Math.abs(v - centers[i]) < 0.5);
      if (sameWidth && sameCenters) return prev;
      return { headerWidth: hRect.width, centers };
    });
  }, [headerRef, items]);

  useLayoutEffect(() => {
    measureGeometry();
  }, [measureGeometry]);

  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureGeometry, { passive: true });
      return () => window.removeEventListener('resize', measureGeometry);
    }

    const observer = new ResizeObserver(measureGeometry);
    observer.observe(headerEl);
    window.addEventListener('resize', measureGeometry, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureGeometry);
    };
  }, [headerRef, measureGeometry]);

  // Animate full-width header bottom arch, floating rounded corners on scroll & cobalt orb with 60fps springs
  useEffect(() => {
    const { headerWidth, centers } = layoutMetrics;
    if (items.length === 0 || centers.length === 0) return;

    const state = animRef.current;
    const targetDepth = hasActiveTab ? 1 : 0;
    const targetScroll = scrolled ? 1 : 0;
    const targetX =
      hasActiveTab && centers[matchedIndex] !== undefined
        ? centers[matchedIndex]
        : state.x;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    state.targetX = targetX;
    state.targetDepth = targetDepth;
    state.targetScroll = targetScroll;

    if (!state.initialized || reducedMotion) {
      state.initialized = true;
      state.x = hasActiveTab && centers[matchedIndex] !== undefined
        ? centers[matchedIndex]
        : centers[0] ?? headerWidth / 2;
      state.vx = 0;
      state.depth = targetDepth;
      state.vDepth = 0;
      state.scrollProgress = targetScroll;
      state.vScroll = 0;
      state.lastWidth = headerWidth;
      paintVisuals(headerWidth, state.x, 0, state.depth, state.scrollProgress);
      return;
    }

    // Re-entering from /checkout (arch was flat): bloom directly above the clicked tab
    if (state.depth < 0.08 && targetDepth === 1) {
      state.x = targetX;
      state.vx = 0;
    }

    // On viewport resize, snap cleanly to the new measured center without spurious bounce
    if (Math.abs(state.lastWidth - headerWidth) > 0.5) {
      state.lastWidth = headerWidth;
      state.x = targetX;
      state.vx = 0;
      paintVisuals(headerWidth, state.x, 0, state.depth, state.scrollProgress);
      if (
        Math.abs(state.targetDepth - state.depth) < 0.01 &&
        Math.abs(state.targetScroll - state.scrollProgress) < 0.01
      ) {
        return;
      }
    }

    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }

    const stiffness = 285;
    const damping = 26;
    const depthStiffness = 260;
    const depthDamping = 24;
    const scrollStiffness = 210;
    const scrollDamping = 26;
    state.lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - state.lastTime) / 1000));
      state.lastTime = now;

      const ax = (state.targetX - state.x) * stiffness - state.vx * damping;
      state.vx += ax * dt;
      state.x += state.vx * dt;

      const ad = (state.targetDepth - state.depth) * depthStiffness - state.vDepth * depthDamping;
      state.vDepth += ad * dt;
      state.depth += state.vDepth * dt;

      const as =
        (state.targetScroll - state.scrollProgress) * scrollStiffness -
        state.vScroll * scrollDamping;
      state.vScroll += as * dt;
      state.scrollProgress += state.vScroll * dt;

      const xSettled = Math.abs(state.targetX - state.x) < 0.16 && Math.abs(state.vx) < 0.4;
      const dSettled =
        Math.abs(state.targetDepth - state.depth) < 0.006 && Math.abs(state.vDepth) < 0.02;
      const sSettled =
        Math.abs(state.targetScroll - state.scrollProgress) < 0.005 &&
        Math.abs(state.vScroll) < 0.02;

      if (xSettled && dSettled && sSettled) {
        state.x = state.targetX;
        state.vx = 0;
        state.depth = state.targetDepth;
        state.vDepth = 0;
        state.scrollProgress = state.targetScroll;
        state.vScroll = 0;
        state.rafId = 0;
        paintVisuals(headerWidth, state.x, 0, state.depth, state.scrollProgress);
        return;
      }

      paintVisuals(headerWidth, state.x, state.vx, state.depth, state.scrollProgress);
      state.rafId = requestAnimationFrame(step);
    };

    state.rafId = requestAnimationFrame(step);
    return () => {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    };
  }, [hasActiveTab, items.length, layoutMetrics, matchedIndex, paintVisuals, scrolled]);

  const initialPathsRef = useRef<{ fillPath: string; strokePath: string } | null>(null);
  if (!initialPathsRef.current) {
    initialPathsRef.current = buildUnifiedHeaderPaths(1280, HEADER_HEIGHT, 640, 0, 0);
  }

  if (items.length === 0) return null;

  const initialPaths = initialPathsRef.current;

  function handleNavClick(href: string) {
    const cleanTarget = href.split('#')[0] || '/';
    if (cleanTarget === normalizedPathname) {
      if (typeof window !== 'undefined' && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    recordMobileTabNavigation(normalizedPathname, cleanTarget);
    setPendingPath(cleanTarget);
    if (pendingSafetyRef.current) clearTimeout(pendingSafetyRef.current);
    pendingSafetyRef.current = setTimeout(() => {
      setPendingPath(null);
    }, 4500);
  }

  return (
    <>
      {/* Sleek Desktop Hairline Transition Progress Bar (top edge during tab switch) */}
      {isTransitioning && (
        <div
          aria-hidden="true"
          className="hidden md:block fixed top-0 inset-x-0 z-[70] h-[2.5px] bg-primary-container/60 overflow-hidden pointer-events-none"
        >
          <div className="mobile-tab-progress-bar h-full w-1/3 rounded-full bg-gradient-to-r from-primary/40 via-primary to-[#3B82F6]" />
        </div>
      )}

      {/* Full-Width Frosted Glass Header Background + Elevated Bottom Concave Arch (Desktop Only) */}
      {/* Important: NO filter/drop-shadow on this wrapper so backdrop-filter blurs the real page beneath */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 z-0 pointer-events-none overflow-visible"
      >
        {/* True Native CSS Clipped Frosted-Glass Surface (works cleanly in Chrome, Edge, Safari, Firefox) */}
        <div
          ref={glassBgRef}
          style={{
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          }}
          className={`absolute inset-0 transition-colors duration-300 ${
            scrolled ? 'bg-white/85' : 'bg-white/80'
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-white/20 to-primary-container/20" />
        </div>

        {/* Crisp Curved Glass Edge Border & Specular Highlight (separate sibling so drop-shadow never breaks blur) */}
        <svg
          width={layoutMetrics.headerWidth}
          height={HEADER_HEIGHT}
          viewBox={`0 0 ${layoutMetrics.headerWidth} ${HEADER_HEIGHT}`}
          preserveAspectRatio="none"
          className={`relative w-full h-full overflow-visible transition-[filter] duration-300 ${
            scrolled
              ? 'drop-shadow-[0_8px_20px_rgba(0,83,219,0.16)]'
              : 'drop-shadow-[0_2px_8px_rgba(15,23,42,0.06)]'
          }`}
        >
          <path
            ref={highlightPathRef}
            d={initialPaths.strokePath}
            fill="none"
            stroke="rgba(255, 255, 255, 0.85)"
            strokeWidth="2"
          />
          <path
            ref={strokePathRef}
            d={initialPaths.strokePath}
            fill="none"
            stroke="rgba(148, 163, 184, 0.45)"
            strokeWidth="1.25"
          />
        </svg>

        {/* Lifted Active Cobalt Orb (32px — never larger than brand logo) + Frosted Glass Label underneath */}
        <div
          ref={orbRef}
          style={{
            top: '36px',
            left: 0,
            transformOrigin: 'center 16px',
          }}
          className="pointer-events-none absolute z-20 opacity-0 flex flex-col items-center gap-1 will-change-transform"
        >
          <div
            data-cart-target={activeItem?.isCart ? 'header-desktop' : undefined}
            className="relative w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(0,83,219,0.55),inset_0_1px_1px_rgba(255,255,255,0.4)]"
          >
            {activeItem && (
              <span
                key={`${activeItem.href}-${activeItem.isCart ? cartPulseKey : 0}`}
                className={`mobile-orb-icon-enter material-symbols-outlined text-[17px] leading-none ${
                  activeItem.isCart && cartPulseKey > 0 ? 'cart-receive-bounce' : ''
                }`}
              >
                {activeItem.icon}
              </span>
            )}
            {activeItem?.isCart && cartCount > 0 && (
              <span
                key={`${cartCount}-${cartPulseKey}`}
                className="animate-badge-pop absolute -top-1 -right-1 min-w-[16px] h-[16px] px-0.5 rounded-full bg-surface text-primary border-[1.5px] border-primary font-label text-[9px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
              >
                {cartCount}
              </span>
            )}
          </div>
          {activeItem && (
            <span
              key={`${activeItem.href}-label`}
              style={{
                backdropFilter: 'blur(14px) saturate(160%)',
                WebkitBackdropFilter: 'blur(14px) saturate(160%)',
              }}
              className="mobile-orb-icon-enter px-2 py-[1px] rounded-full bg-white/88 border border-white/90 font-body text-[11px] font-semibold text-primary whitespace-nowrap leading-tight shadow-[0_4px_12px_-4px_rgba(0,83,219,0.2)]"
            >
              {activeItem.label}
            </span>
          )}
        </div>
      </div>

      {/* Desktop Center Navigation Links (Compact proportional Icon on top, Label below icon) */}
      <nav
        aria-label="Navigasi Utama"
        className={`hidden md:flex items-stretch h-full relative z-10 gap-1 lg:gap-2.5 select-none transition-transform duration-300 ${
          scrolled ? 'md:translate-y-[2.5px]' : ''
        }`}
      >
        {items.map((item, idx) => {
          const isActive = hasActiveTab && idx === matchedIndex;
          const isCart = Boolean(item.isCart);
          const badge = isCart && cartCount > 0 ? cartCount : undefined;
          return (
            <Link
              key={item.href}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              href={item.href}
              prefetch
              onMouseEnter={() => {
                const targetPath = item.href.split('#')[0] || '/';
                if (targetPath !== normalizedPathname) router.prefetch(targetPath);
              }}
              onPointerDown={() => {
                const targetPath = item.href.split('#')[0] || '/';
                if (targetPath !== normalizedPathname) router.prefetch(targetPath);
              }}
              onClick={() => handleNavClick(item.href)}
              aria-current={item.active ? 'page' : undefined}
              className="group relative flex flex-col items-center justify-center min-w-[82px] lg:min-w-[98px] px-2 h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className={`flex flex-col items-center justify-center gap-0.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'opacity-0 translate-y-2.5 scale-90 pointer-events-none'
                    : 'opacity-100 translate-y-0 scale-100 text-on-surface-variant group-hover:text-primary group-hover:-translate-y-0.5'
                }`}
              >
                <span
                  data-cart-target={isCart && !isActive ? 'header-desktop' : undefined}
                  className="relative inline-flex items-center justify-center"
                >
                  <span
                    key={isCart ? cartPulseKey : undefined}
                    className={`material-symbols-outlined text-[17px] ${
                      isCart && cartPulseKey > 0 ? 'cart-receive-bounce text-primary' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  {badge !== undefined && !isActive && (
                    <span
                      key={`${badge}-${cartPulseKey}`}
                      className="animate-badge-pop absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-0.5 rounded-full bg-primary text-on-primary font-label text-[9px] leading-none flex items-center justify-center tabular-nums shadow-sm"
                    >
                      {badge}
                    </span>
                  )}
                </span>
                <span className="font-body text-[12px] leading-tight whitespace-nowrap font-medium">
                  {item.label}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
