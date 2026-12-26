'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface AdminAuthBackdropProps {
  children: ReactNode;
}

interface NodeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  speed: number;
  kind: 'node' | 'bokeh';
  tint: 'primary' | 'secondary' | 'white';
}

interface LightStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  width: number;
}

function parseHexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return fallback;
}

export function AdminAuthBackdrop({ children }: AdminAuthBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parallaxLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const primaryRgb = parseHexToRgb(
      styles.getPropertyValue('--color-primary') || '#0053DB',
      [0, 83, 219]
    );
    const secondaryRgb = parseHexToRgb(
      styles.getPropertyValue('--color-secondary') || '#006591',
      [0, 101, 145]
    );

    const rgba = (rgb: [number, number, number], a: number) =>
      `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;

    const particles: NodeParticle[] = [];
    const streaks: LightStreak[] = [];
    let lastStreakAt = 0;

    function buildParticles() {
      particles.length = 0;
      const isCompact = width < 640;
      const nodeCount = isCompact ? 22 : 44;
      const bokehCount = isCompact ? 6 : 12;

      for (let i = 0; i < nodeCount; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.36 - 0.06,
          r: 1.5 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.014 + Math.random() * 0.018,
          kind: 'node',
          tint: i % 3 === 0 ? 'secondary' : 'primary',
        });
      }

      for (let i = 0; i < bokehCount; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.14 - Math.random() * 0.22,
          r: 16 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.01,
          kind: 'bokeh',
          tint: i % 3 === 0 ? 'white' : i % 2 === 0 ? 'primary' : 'secondary',
        });
      }
    }

    function resize() {
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    }

    function spawnStreak() {
      const fromLeft = Math.random() > 0.35;
      const startX = fromLeft ? -120 : width * (0.15 + Math.random() * 0.55);
      const startY = fromLeft ? height * (0.05 + Math.random() * 0.55) : -80;
      const speed = 5.5 + Math.random() * 4;
      const angle = (22 + Math.random() * 14) * (Math.PI / 180);
      streaks.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 110 + Math.random() * 110,
        life: 0,
        maxLife: 70 + Math.random() * 45,
        width: 1.4 + Math.random() * 1.4,
      });
    }

    function handlePointerMove(e: PointerEvent) {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      targetPx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

      container.style.setProperty('--auth-mx', `${pointerX}px`);
      container.style.setProperty('--auth-my', `${pointerY}px`);
    }

    function handlePointerLeave() {
      pointerX = -9999;
      pointerY = -9999;
      targetPx = 0;
      targetPy = 0;
    }

    function drawFrame(now: number) {
      if (!ctx) return;

      if (document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Smooth cursor parallax for floating decorative prisms
      smoothPx += (targetPx - smoothPx) * 0.06;
      smoothPy += (targetPy - smoothPy) * 0.06;
      if (parallaxLayerRef.current && !reducedMotion) {
        parallaxLayerRef.current.style.transform = `translate3d(${(-smoothPx * 18).toFixed(2)}px, ${(-smoothPy * 14).toFixed(2)}px, 0)`;
      }

      // Soft radial spotlight following mouse on canvas
      if (pointerX > -1000 && pointerY > -1000) {
        const glow = ctx.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, 210);
        glow.addColorStop(0, rgba(primaryRgb, 0.14));
        glow.addColorStop(0.45, rgba(secondaryRgb, 0.055));
        glow.addColorStop(1, rgba(primaryRgb, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointerX, pointerY, 210, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Bokeh orbs
      for (const p of particles) {
        if (p.kind !== 'bokeh') continue;
        if (!reducedMotion) {
          p.phase += p.speed;
          p.x += p.vx + Math.sin(p.phase) * 0.16;
          p.y += p.vy;
          if (p.y < -p.r * 2) {
            p.y = height + p.r * 1.5;
            p.x = Math.random() * width;
          }
          if (p.x < -p.r * 2) p.x = width + p.r;
          if (p.x > width + p.r * 2) p.x = -p.r;
        }

        const pulse = 0.65 + Math.sin(p.phase) * 0.35;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        if (p.tint === 'white') {
          grad.addColorStop(0, `rgba(255, 255, 255, ${(0.55 * pulse).toFixed(3)})`);
          grad.addColorStop(0.55, rgba(primaryRgb, 0.07 * pulse));
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          const rgb = p.tint === 'primary' ? primaryRgb : secondaryRgb;
          grad.addColorStop(0, rgba(rgb, 0.18 * pulse));
          grad.addColorStop(0.55, rgba(rgb, 0.06 * pulse));
          grad.addColorStop(1, rgba(rgb, 0));
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Constellation nodes + links
      const nodes: NodeParticle[] = [];
      for (const p of particles) {
        if (p.kind !== 'node') continue;
        nodes.push(p);

        if (!reducedMotion) {
          p.phase += p.speed;
          p.x += p.vx;
          p.y += p.vy;

          // Gentle magnetic attraction toward pointer
          if (pointerX > -1000) {
            const dx = pointerX - p.x;
            const dy = pointerY - p.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 400 && distSq < 28000) {
              const dist = Math.sqrt(distSq);
              p.x += (dx / dist) * 0.28;
              p.y += (dy / dist) * 0.28;
            }
          }

          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }
      }

      const maxLinkDist = width < 640 ? 105 : 145;
      const maxLinkSq = maxLinkDist * maxLinkDist;

      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxLinkSq) {
            const ratio = 1 - Math.sqrt(dSq) / maxLinkDist;
            ctx.strokeStyle = rgba(primaryRgb, ratio * 0.2);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Link to cursor when nearby
        if (pointerX > -1000) {
          const dx = a.x - pointerX;
          const dy = a.y - pointerY;
          const dSq = dx * dx + dy * dy;
          if (dSq < 25600) {
            const ratio = 1 - Math.sqrt(dSq) / 160;
            ctx.strokeStyle = rgba(primaryRgb, ratio * 0.34);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointerX, pointerY);
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        const alpha = 0.32 + Math.sin(n.phase) * 0.24;
        const rgb = n.tint === 'primary' ? primaryRgb : secondaryRgb;
        ctx.fillStyle = rgba(rgb, alpha);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();

        // Tiny bright core
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Periodic cinematic light streaks
      if (!reducedMotion && now - lastStreakAt > 2600 && streaks.length < 3) {
        lastStreakAt = now;
        spawnStreak();
      }

      for (let i = streaks.length - 1; i >= 0; i -= 1) {
        const s = streaks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;

        const progress = s.life / s.maxLife;
        const opacity = Math.sin(Math.min(1, progress) * Math.PI) * 0.55;
        const tailX = s.x - (s.vx / Math.hypot(s.vx, s.vy)) * s.length;
        const tailY = s.y - (s.vy / Math.hypot(s.vx, s.vy)) * s.length;

        const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
        grad.addColorStop(0, rgba(primaryRgb, 0));
        grad.addColorStop(0.65, rgba(primaryRgb, opacity * 0.65));
        grad.addColorStop(1, `rgba(255, 255, 255, ${opacity.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        // Luminous head spark
        ctx.fillStyle = `rgba(255, 255, 255, ${(opacity * 1.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.width * 1.15, 0, Math.PI * 2);
        ctx.fill();

        if (s.life >= s.maxLife || s.x > width + 200 || s.y > height + 200) {
          streaks.splice(i, 1);
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    resize();
    rafId = window.requestAnimationFrame(drawFrame);

    window.addEventListener('resize', resize, { passive: true });
    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="auth-stage relative min-h-screen w-full overflow-hidden flex flex-col justify-center items-center px-4 sm:px-page-margin py-8 sm:py-section isolate"
    >
      {/* Layer 1: Base luminous gradient & morphing aurora mesh blobs */}
      <div className="pointer-events-none absolute inset-0 -z-30 overflow-hidden" aria-hidden="true">
        <div className="auth-blob auth-blob-a" />
        <div className="auth-blob auth-blob-b" />
        <div className="auth-blob auth-blob-c" />
        <div className="auth-light-sweep" />
      </div>

      {/* Layer 2: Architectural studio dot-grid + subtle radial mask */}
      <div
        className="auth-grid-overlay pointer-events-none absolute inset-0 -z-20"
        aria-hidden="true"
      />

      {/* Layer 3: Concentric orbiting studio rings centered behind card */}
      <div
        className="pointer-events-none absolute inset-0 -z-20 flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <div className="auth-orbit-ring auth-orbit-outer">
          <span className="auth-orbit-dot auth-orbit-dot-a" />
          <span className="auth-orbit-dot auth-orbit-dot-b" />
        </div>
        <div className="auth-orbit-ring auth-orbit-inner">
          <span className="auth-orbit-dot auth-orbit-dot-c" />
        </div>
      </div>

      {/* Layer 4: Mouse-parallax floating frosted geometric accents (desktop margins) */}
      <div
        ref={parallaxLayerRef}
        className="pointer-events-none absolute inset-0 -z-10 hidden md:block will-change-transform"
        aria-hidden="true"
      >
        {/* Top-left floating frosted studio card prism */}
        <div className="auth-float-a absolute top-[12%] left-[7%] lg:left-[11%] w-24 h-24 rounded-2xl border border-white/80 bg-white/40 backdrop-blur-md shadow-[0_18px_40px_-18px_color-mix(in_srgb,var(--color-primary)_35%,transparent)] flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px] text-primary/70">
            movie_edit
          </span>
        </div>

        {/* Bottom-left floating glass aperture ring */}
        <div className="auth-float-b absolute bottom-[14%] left-[9%] lg:left-[14%] w-20 h-20 rounded-full border border-white/85 bg-white/35 backdrop-blur-md shadow-[0_16px_36px_-16px_color-mix(in_srgb,var(--color-primary)_32%,transparent)] flex items-center justify-center">
          <span className="material-symbols-outlined text-[26px] text-primary/65">
            photo_camera
          </span>
        </div>

        {/* Top-right floating 3D cube tile */}
        <div className="auth-float-c absolute top-[15%] right-[8%] lg:right-[12%] w-[88px] h-[88px] rounded-2xl border border-white/85 bg-white/40 backdrop-blur-md shadow-[0_18px_40px_-18px_color-mix(in_srgb,var(--color-secondary)_38%,transparent)] flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px] text-primary/70">
            view_in_ar
          </span>
        </div>

        {/* Bottom-right floating creative spark tile */}
        <div className="auth-float-a absolute bottom-[13%] right-[9%] lg:right-[13%] w-20 h-20 rounded-2xl border border-white/80 bg-white/35 backdrop-blur-md shadow-[0_16px_36px_-16px_color-mix(in_srgb,var(--color-primary)_30%,transparent)] flex items-center justify-center [animation-delay:1.8s]">
          <span className="material-symbols-outlined text-[26px] text-primary/65">
            auto_awesome
          </span>
        </div>
      </div>

      {/* Layer 5: Interactive 60fps Canvas Constellation, Bokeh & Light Streaks */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />

      {/* Foreground: Elevated Frosted Auth Card with Luminous Animated Rim */}
      <div className="auth-card-shell animate-hero-scale relative z-10 w-full max-w-md rounded-2xl p-[1.5px]">
        <div
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
          }}
          className="studio-spotlight relative w-full rounded-[14.5px] bg-surface/88 backdrop-blur-xl p-6 sm:p-8 flex flex-col gap-6 shadow-[0_28px_72px_-24px_color-mix(in_srgb,var(--color-primary)_34%,transparent),0_8px_24px_-12px_rgba(15,23,42,0.12)]"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
