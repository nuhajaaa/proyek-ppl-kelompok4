'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CART_FLY_EVENT,
  CART_LANDED_EVENT,
  CART_UPDATED_EVENT,
  type CartLandedDetail,
  type FlyToCartDetail,
} from '@/lib/cart';
import { formatRupiah } from '@/lib/format';

interface ActiveFlight {
  id: number;
  detail: FlyToCartDetail;
  targetType: 'checkout-cart' | 'header';
  startX: number;
  startY: number;
  controlX: number;
  controlY: number;
  endX: number;
  endY: number;
  duration: number;
}

interface ImpactBurst {
  id: number;
  x: number;
  y: number;
}

function isRectVisible(rect: DOMRect, requireInViewport = false): boolean {
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (!requireInViewport) return true;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const bottomSafe = isMobile ? 136 : 16;
  const topSafe = isMobile ? 60 : 68;
  return (
    rect.top >= topSafe &&
    rect.bottom <= window.innerHeight - bottomSafe &&
    rect.left >= 0 &&
    rect.right <= window.innerWidth
  );
}

function resolveCartTarget(prefer: 'checkout-cart' | 'header'): {
  x: number;
  y: number;
  targetType: 'checkout-cart' | 'header';
} | null {
  if (prefer === 'checkout-cart') {
    const checkoutEl = document.querySelector<HTMLElement>('[data-cart-target="checkout-cart"]');
    if (checkoutEl) {
      const rect = checkoutEl.getBoundingClientRect();
      if (isRectVisible(rect, true)) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          targetType: 'checkout-cart',
        };
      }
    }
  }

  const headerCandidates = document.querySelectorAll<HTMLElement>(
    '[data-cart-target="header-desktop"], [data-cart-target="header-mobile"]'
  );
  for (const el of headerCandidates) {
    const rect = el.getBoundingClientRect();
    if (isRectVisible(rect, false)) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        targetType: 'header',
      };
    }
  }

  return null;
}

/** Smooth cubic-bezier-inspired S-curve with gentle anticipation & silky deceleration */
function easeFlight(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function quadBezierTangent(p0: number, p1: number, p2: number, t: number): number {
  return 2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1);
}

function FlightParticle({
  flight,
  onComplete,
}: {
  flight: ActiveFlight;
  onComplete: (flight: ActiveFlight) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const trail0Ref = useRef<HTMLDivElement | null>(null);
  const trail1Ref = useRef<HTMLDivElement | null>(null);
  const trail2Ref = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    const trails = [
      { ref: trail0Ref, lag: 0.055, baseScale: 1.0, maxOpacity: 0.45 },
      { ref: trail1Ref, lag: 0.11, baseScale: 0.72, maxOpacity: 0.28 },
      { ref: trail2Ref, lag: 0.165, baseScale: 0.46, maxOpacity: 0.14 },
    ];

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / flight.duration);
      const p = easeFlight(rawT);

      const x = quadBezier(flight.startX, flight.controlX, flight.endX, p);
      const y = quadBezier(flight.startY, flight.controlY, flight.endY, p);
      const vx = quadBezierTangent(flight.startX, flight.controlX, flight.endX, p);
      const vy = quadBezierTangent(flight.startY, flight.controlY, flight.endY, p);

      // Subtle tilt following flight direction, damped near start & landing
      const angleDeg = Math.atan2(vy, vx) * (180 / Math.PI);
      const tiltEnvelope = Math.sin(rawT * Math.PI);
      const tilt = Math.max(-13, Math.min(13, (angleDeg / 8) * tiltEnvelope));

      // Organic scale & opacity envelope: pop-out -> graceful glide -> suction into cart
      let scale: number;
      let opacity: number;
      if (rawT < 0.15) {
        const k = rawT / 0.15;
        const easeOut = 1 - Math.pow(1 - k, 3);
        scale = 0.72 + easeOut * 0.34; // 0.72 -> 1.06
        opacity = Math.min(1, k * 1.4);
      } else if (rawT < 0.82) {
        const k = (rawT - 0.15) / 0.67;
        scale = 1.06 - k * 0.44; // 1.06 -> 0.62
        opacity = 1;
      } else {
        const k = (rawT - 0.82) / 0.18;
        const easeIn = k * k;
        scale = 0.62 - easeIn * 0.42; // 0.62 -> 0.20
        opacity = Math.max(0.08, 1 - easeIn * 0.92);
      }

      const cardEl = cardRef.current;
      if (cardEl) {
        cardEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) scale(${scale.toFixed(
          3
        )}) rotate(${tilt.toFixed(2)}deg)`;
        cardEl.style.opacity = opacity.toFixed(3);
      }

      // Soft luminous stardust trail following behind the curve
      for (const tr of trails) {
        const el = tr.ref.current;
        if (!el) continue;
        const tp = Math.max(0, p - tr.lag);
        const tx = quadBezier(flight.startX, flight.controlX, flight.endX, tp);
        const ty = quadBezier(flight.startY, flight.controlY, flight.endY, tp);
        const fade = Math.sin(rawT * Math.PI) * tr.maxOpacity * (tp > 0.01 ? 1 : 0);
        const s = tr.baseScale * (1 - rawT * 0.45);
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate3d(-50%, -50%, 0) scale(${s.toFixed(
          3
        )})`;
        el.style.opacity = fade.toFixed(3);
      }

      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [flight, onComplete]);

  const { title, price, imageUrl, icon } = flight.detail;
  const cleanImageUrl = imageUrl && imageUrl.trim().length > 0 ? imageUrl.trim() : null;

  return (
    <>
      {/* Soft Cobalt Comet Trail Orbs */}
      <div
        ref={trail2Ref}
        aria-hidden="true"
        className="fixed top-0 left-0 w-3 h-3 rounded-full bg-primary/60 blur-[1px] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />
      <div
        ref={trail1Ref}
        aria-hidden="true"
        className="fixed top-0 left-0 w-4 h-4 rounded-full bg-primary/70 blur-[0.5px] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />
      <div
        ref={trail0Ref}
        aria-hidden="true"
        className="fixed top-0 left-0 w-5 h-5 rounded-full bg-primary/80 shadow-[0_0_16px_rgba(0,83,219,0.55)] pointer-events-none will-change-transform"
        style={{ opacity: 0 }}
      />

      {/* Flying Mini Service Card */}
      <div
        ref={cardRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 pointer-events-none will-change-transform flex items-center gap-2 sm:gap-2.5 max-w-[190px] sm:max-w-[230px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-surface/95 backdrop-blur-md border-2 border-primary shadow-[0_18px_38px_-10px_rgba(0,83,219,0.48),0_0_0_4px_rgba(0,83,219,0.12)]"
      >
        {cleanImageUrl && !imgFailed ? (
          <img
            src={cleanImageUrl}
            alt=""
            onError={() => setImgFailed(true)}
            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-outline-variant"
          />
        ) : (
          <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[20px]">
              {icon || 'shopping_bag'}
            </span>
          </div>
        )}
        <div className="flex flex-col min-w-0 pr-1">
          <span className="font-headline text-xs font-semibold text-on-surface truncate leading-tight">
            {title}
          </span>
          {typeof price === 'number' && price > 0 && (
            <span className="font-label text-[11px] text-primary tabular-nums leading-tight mt-0.5">
              {formatRupiah(price)}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

export function CartFlyOverlay() {
  const [flights, setFlights] = useState<ActiveFlight[]>([]);
  const [bursts, setBursts] = useState<ImpactBurst[]>([]);
  const nextIdRef = useRef(1);

  useEffect(() => {
    const onFly = (event: Event) => {
      const customEvent = event as CustomEvent<FlyToCartDetail>;
      const detail = customEvent.detail;
      if (!detail) return;

      const target = resolveCartTarget(detail.preferTarget ?? 'header');
      if (!target) {
        detail.onLand?.();
        window.dispatchEvent(new Event(CART_UPDATED_EVENT));
        window.dispatchEvent(
          new CustomEvent<CartLandedDetail>(CART_LANDED_EVENT, {
            detail: {
              serviceId: detail.serviceId,
              targetType: detail.preferTarget ?? 'header',
            },
          })
        );
        return;
      }

      const startX = detail.sourceRect.left + detail.sourceRect.width / 2;
      const startY = detail.sourceRect.top + detail.sourceRect.height / 2;
      const endX = target.x;
      const endY = target.y;

      const dx = endX - startX;
      const dy = endY - startY;
      const dist = Math.hypot(dx, dy);

      // Graceful parabolic control point (arcs smoothly up & inward toward the cart)
      const arcLift = Math.max(75, Math.min(185, dist * 0.3));
      const controlX = startX + dx * 0.44;
      const controlY = Math.max(26, Math.min(startY, endY) - arcLift);
      const duration = Math.max(620, Math.min(840, Math.round(520 + dist * 0.34)));

      const id = nextIdRef.current++;
      setFlights((prev) => [
        ...prev,
        {
          id,
          detail,
          targetType: target.targetType,
          startX,
          startY,
          controlX,
          controlY,
          endX,
          endY,
          duration,
        },
      ]);
    };

    window.addEventListener(CART_FLY_EVENT, onFly);
    return () => window.removeEventListener(CART_FLY_EVENT, onFly);
  }, []);

  const handleComplete = useRef((flight: ActiveFlight) => {
    setFlights((prev) => prev.filter((item) => item.id !== flight.id));

    // Spawn ripple shockwave & +1 spark right at the cart target
    const burstId = nextIdRef.current++;
    setBursts((prev) => [...prev, { id: burstId, x: flight.endX, y: flight.endY }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 680);

    // Sync cart state & notify target to perform elastic receive bounce
    flight.detail.onLand?.();
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    window.dispatchEvent(
      new CustomEvent<CartLandedDetail>(CART_LANDED_EVENT, {
        detail: {
          serviceId: flight.detail.serviceId,
          targetType: flight.targetType,
        },
      })
    );
  }).current;

  if (flights.length === 0 && bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9000] pointer-events-none overflow-hidden"
    >
      {flights.map((flight) => (
        <FlightParticle key={flight.id} flight={flight} onComplete={handleComplete} />
      ))}

      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: burst.x, top: burst.y }}
          className="fixed pointer-events-none -translate-x-1/2 -translate-y-1/2"
        >
          <span className="cart-impact-ring block w-11 h-11 rounded-full border-2 border-primary" />
          <span className="cart-impact-ring-secondary absolute inset-0 block w-11 h-11 rounded-full bg-primary/15" />
          <span className="cart-plus-one absolute left-1/2 top-0 -translate-x-1/2 font-label text-xs font-bold text-primary whitespace-nowrap drop-shadow-sm">
            +1
          </span>
        </div>
      ))}
    </div>
  );
}
