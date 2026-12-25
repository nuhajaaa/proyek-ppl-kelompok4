'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface AdminBottomNavItem<T extends string = string> {
  tab: T;
  label: string;
  shortLabel: string;
  icon: string;
  badge?: number;
}

interface AdminMobileBottomNavProps<T extends string> {
  items: AdminBottomNavItem<T>[];
  activeTab: T;
  onSelectTab: (tab: T) => void;
  hiddenByOverlay?: boolean;
}

const BAR_HEIGHT = 66;
const INNER_PAD_X = 8;

function getSlotCenterX(barWidth: number, count: number, index: number): number {
  const usableW = Math.max(200, barWidth - INNER_PAD_X * 2);
  const slotW = usableW / Math.max(1, count);
  return INNER_PAD_X + slotW * (index + 0.5);
}

/**
 * C1-continuous pure-white floating curved-notch silhouette matching the public website's
 * MobileBottomNav, proportioned cleanly for 6 admin tabs across 320px–1023px mobile/tablet widths.
 */
function buildAdminCurvedBarPath(width: number, height: number, cx: number): string {
  const safeW = Math.max(260, width);
  const scale = Math.min(1.08, Math.max(0.84, safeW / 360));
  const rt = 8 * scale;
  const rb = 22 * Math.min(1, scale);
  const notchHalf = 28 * scale;
  const notchDepth = 26 * scale;

  const minCx = rt + notchHalf;
  const maxCx = safeW - rt - notchHalf;
  const c = Math.max(minCx, Math.min(maxCx, cx));

  const lx = c - notchHalf;
  const rx = c + notchHalf;
  const c1 = 18.5 * scale;
  const c2 = 22 * scale;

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
 * Mobile & tablet (< lg) curved-notch floating white bottom navigation bar for Admin Dashboard.
 * Matches the main website's MobileBottomNav design & 60fps spring animation identically.
 */
export function AdminMobileBottomNav<T extends string>({
  items,
  activeTab,
  onSelectTab,
  hiddenByOverlay = false,
}: AdminMobileBottomNavProps<T>) {
  const [barWidth, setBarWidth] = useState(360);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const svgPathRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const matchedIndex = items.findIndex((item) => item.tab === activeTab);
  const activeIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const activeItem = items[activeIndex];

  const initialGeometryRef = useRef<{ cx: number; path: string } | null>(null);
  if (!initialGeometryRef.current) {
    const cx = getSlotCenterX(360, Math.max(1, items.length), activeIndex);
    initialGeometryRef.current = {
      cx,
      path: buildAdminCurvedBarPath(360, BAR_HEIGHT, cx),
    };
  }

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
    lastWidth: 360,
    rafId: 0,
    lastTime: 0,
  });

  // Auto-hide bottom nav while typing in any admin form input on mobile/tablet
  useEffect(() => {
    if (typeof window === 'undefined') return;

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
      if (!window.matchMedia('(max-width: 1023px)').matches) return;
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
  }, []);

  useEffect(() => {
    return () => {
      if (animRef.current.rafId) cancelAnimationFrame(animRef.current.rafId);
    };
  }, []);

  const paintVisuals = useCallback((width: number, cx: number, vx = 0) => {
    const pathEl = svgPathRef.current;
    if (pathEl) {
      pathEl.setAttribute('d', buildAdminCurvedBarPath(width, BAR_HEIGHT, cx));
    }
    const orbEl = orbRef.current;
    if (orbEl) {
      const safeW = Math.max(260, width);
      const scale = Math.min(1.08, Math.max(0.84, safeW / 360));
      const minCx = 8 * scale + 28 * scale;
      const maxCx = safeW - minCx;
      const clampedX = Math.max(minCx, Math.min(maxCx, cx));
      const speed = Math.abs(vx);
      const stretch = Math.min(0.11, speed * 0.00012);
      const hopY = Math.min(3.2, speed * 0.004);
      const sx = (1 + stretch).toFixed(3);
      const sy = (1 - stretch * 0.65).toFixed(3);
      orbEl.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${(-hopY).toFixed(
        2
      )}px, 0) translate3d(-50%, 0, 0) scale(${sx}, ${sy})`;
    }
  }, []);

  useEffect(() => {
    const node = barRef.current;
    if (!node) return;

    const updateWidth = () => {
      const w = node.getBoundingClientRect().width;
      if (w > 160) setBarWidth(w);
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth, { passive: true });
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 60fps damped spring physics matching MobileBottomNav
  useEffect(() => {
    if (items.length === 0) return;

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

    if (Math.abs(state.lastWidth - barWidth) > 0.5) {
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

      const accel = (state.targetX - state.x) * stiffness - state.vx * damping;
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
  }, [activeIndex, barWidth, items.length, paintVisuals]);

  if (items.length === 0) return null;

  const isHidden = keyboardOpen || hiddenByOverlay;
  const staticInitialPath = initialGeometryRef.current.path;
  const staticInitialCx = initialGeometryRef.current.cx;

  return (
    <nav
      aria-label="Navigasi Cepat Admin Mobile"
      aria-hidden={isHidden ? true : undefined}
      className={`lg:hidden fixed bottom-0 inset-x-0 z-30 pointer-events-none px-2.5 sm:px-4 pt-6 pb-[calc(0.65rem+env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isHidden ? 'translate-y-[145%] opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <div
        ref={barRef}
        style={{ height: `${BAR_HEIGHT}px` }}
        className={`relative max-w-[460px] mx-auto select-none ${
          isHidden ? 'pointer-events-none' : 'pointer-events-auto'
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
          aria-hidden="true"
          style={{
            left: 0,
            transform: `translate3d(${staticInitialCx}px, 0, 0) translate3d(-50%, 0, 0)`,
          }}
          className="pointer-events-none absolute -top-[17px] min-[390px]:-top-[19px] z-20 w-[38px] h-[38px] min-[390px]:w-[42px] min-[390px]:h-[42px] rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_10px_22px_-5px_rgba(0,83,219,0.58)] will-change-transform"
        >
          {activeItem && (
            <span
              key={activeItem.tab}
              className="mobile-orb-icon-enter material-symbols-outlined text-[20px] min-[390px]:text-[21px] leading-none"
            >
              {activeItem.icon}
            </span>
          )}
          {activeItem?.badge !== undefined && activeItem.badge > 0 && (
            <span
              key={activeItem.badge}
              className="animate-badge-pop absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-surface text-primary border-[1.5px] border-primary font-label text-[9px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
            >
              {activeItem.badge > 99 ? '99+' : activeItem.badge}
            </span>
          )}
        </div>

        {/* Interactive Admin Tab Buttons & Labels */}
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
            const badge = item.badge !== undefined && item.badge > 0 ? item.badge : undefined;

            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => {
                  if (isActive) {
                    if (typeof window !== 'undefined' && window.scrollY > 40) {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                    return;
                  }
                  onSelectTab(item.tab);
                }}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className="relative flex flex-col items-center justify-end pb-[8px] gap-[3px] h-full px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
              >
                <span
                  className={`relative inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'opacity-0 translate-y-2 scale-75 pointer-events-none'
                      : 'opacity-100 translate-y-0 scale-100 text-on-surface-variant active:scale-90'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[20px] min-[390px]:text-[21px]"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  {badge !== undefined && !isActive && (
                    <span
                      key={badge}
                      className="animate-badge-pop absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-0.5 rounded-full bg-primary text-on-primary font-label text-[9px] leading-none flex items-center justify-center tabular-nums shadow-sm"
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </span>

                <span
                  className={`font-body text-[9.5px] min-[390px]:text-[10.5px] leading-tight truncate max-w-full transition-colors duration-200 ${
                    isActive
                      ? 'font-semibold text-primary'
                      : 'font-medium text-on-surface-variant'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
