'use client';

import { useEffect, useRef } from 'react';

type TextFieldElement = HTMLInputElement | HTMLTextAreaElement;

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  shape: 'dot' | 'star' | 'shard' | 'streak';
  angle: number;
  spin: number;
}

interface ShockRing {
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface KineticGlyph {
  char: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: string;
  glow: string;
  fontSize: number;
  life: number;
  maxLife: number;
  mode: 'insert' | 'delete';
}

interface SlashEffect {
  x: number;
  y: number;
  length: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

const SUPPORTED_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  '',
]);

const DELETE_COLORS = ['#EF4444', '#F97316', '#FB7185', '#F59E0B', '#94A3B8'];

const MAX_PARTICLES = 180;
const MAX_GLYPHS = 20;

const MIRROR_STYLE_PROPS: (keyof CSSStyleDeclaration)[] = [
  'boxSizing',
  'width',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'textTransform',
  'textIndent',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'lineHeight',
  'textAlign',
  'tabSize',
];

function isSupportedField(target: EventTarget | null): target is TextFieldElement {
  if (!target || !(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled;
  }
  if (target instanceof HTMLInputElement) {
    const type = (target.getAttribute('type') || 'text').toLowerCase();
    return SUPPORTED_INPUT_TYPES.has(type) && !target.readOnly && !target.disabled;
  }
  return false;
}

function isPasswordField(el: TextFieldElement): boolean {
  return el instanceof HTMLInputElement && (el.type || '').toLowerCase() === 'password';
}

function diffStrings(
  prev: string,
  curr: string
): { kind: 'insert' | 'delete' | 'replace' | 'none'; text: string; count: number } {
  if (prev === curr) return { kind: 'none', text: '', count: 0 };

  let prefix = 0;
  const minLen = Math.min(prev.length, curr.length);
  while (prefix < minLen && prev[prefix] === curr[prefix]) {
    prefix++;
  }

  let prevEnd = prev.length;
  let currEnd = curr.length;
  while (prevEnd > prefix && currEnd > prefix && prev[prevEnd - 1] === curr[currEnd - 1]) {
    prevEnd--;
    currEnd--;
  }

  const removed = prev.slice(prefix, prevEnd);
  const added = curr.slice(prefix, currEnd);

  if (added.length > 0 && removed.length === 0) {
    return { kind: 'insert', text: added, count: added.length };
  }
  if (removed.length > 0 && added.length === 0) {
    return { kind: 'delete', text: removed, count: removed.length };
  }
  if (removed.length > added.length) {
    return { kind: 'delete', text: removed, count: removed.length };
  }
  return { kind: 'insert', text: added || removed, count: Math.max(1, added.length) };
}

function createMirrorElement(): HTMLDivElement {
  const div = document.createElement('div');
  div.setAttribute('aria-hidden', 'true');
  div.style.position = 'fixed';
  div.style.top = '-9999px';
  div.style.left = '-9999px';
  div.style.visibility = 'hidden';
  div.style.pointerEvents = 'none';
  div.style.overflow = 'hidden';
  document.body.appendChild(div);
  return div;
}

function measureCaretPoint(
  el: TextFieldElement,
  mirror: HTMLDivElement
): { x: number; y: number; fontSize: number; rect: DOMRect } {
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  const fontSize = parseFloat(cs.fontSize) || 15;
  const padLeft = parseFloat(cs.paddingLeft) || 12;
  const padRight = parseFloat(cs.paddingRight) || 12;
  const padTop = parseFloat(cs.paddingTop) || 8;
  const padBottom = parseFloat(cs.paddingBottom) || 8;

  // Fallback for input types that disallow selectionStart (e.g. number/email in some browsers)
  let caretIdx = el.value.length;
  try {
    if (typeof el.selectionStart === 'number') {
      caretIdx = el.selectionStart;
    }
  } catch {
    caretIdx = el.value.length;
  }

  const isTextarea = el instanceof HTMLTextAreaElement;
  for (const prop of MIRROR_STYLE_PROPS) {
    const val = cs[prop];
    if (typeof val === 'string') {
      (mirror.style as unknown as Record<string, string>)[prop as string] = val;
    }
  }

  mirror.style.width = `${rect.width}px`;
  mirror.style.whiteSpace = isTextarea ? 'pre-wrap' : 'pre';
  mirror.style.wordBreak = isTextarea ? 'break-word' : 'normal';
  mirror.style.overflowWrap = isTextarea ? 'break-word' : 'normal';

  const maskedVal = isPasswordField(el) ? '•'.repeat(el.value.length) : el.value;
  const beforeText = maskedVal.slice(0, caretIdx);

  mirror.textContent = beforeText;
  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.appendChild(marker);

  const markerLeft = marker.offsetLeft;
  const markerTop = marker.offsetTop;
  const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.4;

  let x = rect.left + markerLeft - el.scrollLeft;
  let y = isTextarea
    ? rect.top + markerTop - el.scrollTop + Math.min(lineHeight, fontSize * 1.35) * 0.5
    : rect.top + rect.height * 0.5;

  // For single-line centered inputs (e.g. Verification answer), align accurately with text center
  if (!isTextarea && cs.textAlign === 'center') {
    const fullTextWidth = marker.offsetLeft - padLeft;
    if (fullTextWidth <= 2 && el.value.length === 0) {
      x = rect.left + rect.width * 0.5;
    }
  }

  // Clamp cleanly inside visible field bounds
  const minX = rect.left + Math.min(padLeft, rect.width * 0.25) + 4;
  const maxX = rect.right - Math.min(padRight, rect.width * 0.25) - 4;
  const minY = rect.top + Math.min(padTop, rect.height * 0.35) + 4;
  const maxY = rect.bottom - Math.min(padBottom, rect.height * 0.35) - 4;

  x = Math.max(minX, Math.min(maxX, x));
  y = Math.max(minY, Math.min(maxY, y));

  return { x, y, fontSize, rect };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Global 60fps Caret-Tracked Typing & Deleting FX Engine.
 * - Typing: luminous cobalt/cyan/gold micro-sparks, kinetic rising glyph, expanding shockwave, combo momentum & subtle field glow pulse.
 * - Deleting: coral-crimson/amber ember shatter shards, collapsing implosion ring, vapor slash, bulk-wipe sweep & tactile field micro-recoil.
 * - Zero CPU when idle (rAF halts automatically once particles finish); respects prefers-reduced-motion.
 */
export function TypingFXOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mirror = createMirrorElement();
    const prevValues = new WeakMap<TextFieldElement, string>();
    const fieldTimers = new WeakMap<TextFieldElement, number>();

    const particles: SparkParticle[] = [];
    const rings: ShockRing[] = [];
    const glyphs: KineticGlyph[] = [];
    const slashes: SlashEffect[] = [];

    let rafId = 0;
    let lastTs = 0;
    let comboCount = 0;
    let lastTypeTs = 0;
    let dpr = 1;
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    function triggerFieldPulse(el: TextFieldElement, mode: 'insert' | 'delete') {
      const existing = fieldTimers.get(el);
      if (existing) window.clearTimeout(existing);

      // Toggle cleanly to retrigger CSS keyframe even on rapid consecutive keystrokes
      if (el.dataset.typingFx === mode) {
        delete el.dataset.typingFx;
        // Force lightweight animation restart on this single element
        void el.offsetWidth;
      }
      el.dataset.typingFx = mode;

      const duration = mode === 'delete' ? 210 : 280;
      const timer = window.setTimeout(() => {
        if (el.dataset.typingFx === mode) {
          delete el.dataset.typingFx;
        }
        fieldTimers.delete(el);
      }, duration);
      fieldTimers.set(el, timer);
    }

    function pushParticle(p: SparkParticle) {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      particles.push(p);
    }

    function pushGlyph(g: KineticGlyph) {
      if (glyphs.length >= MAX_GLYPHS) {
        glyphs.shift();
      }
      glyphs.push(g);
    }

    function ensureLoop() {
      if (rafId) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function getThemeColors(): { primary: string; secondary: string; palette: string[]; combo: string[] } {
      const rootStyle = window.getComputedStyle(document.documentElement);
      const primary = rootStyle.getPropertyValue('--color-primary').trim() || '#0053DB';
      const secondary = rootStyle.getPropertyValue('--color-secondary').trim() || '#06B6D4';
      return {
        primary,
        secondary,
        palette: [primary, secondary, '#38BDF8', '#60A5FA', primary],
        combo: [primary, secondary, '#F59E0B', '#38BDF8', primary],
      };
    }

    function spawnFocusBloom(x: number, y: number) {
      const tc = getThemeColors();
      rings.push({
        x,
        y,
        startRadius: 3,
        endRadius: 22,
        color: tc.primary,
        lineWidth: 1.6,
        life: 0,
        maxLife: 0.34,
      });

      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
        const speed = 35 + Math.random() * 45;
        pushParticle({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 18,
          size: 2.2 + Math.random() * 1.4,
          color: tc.palette[i % tc.palette.length],
          alpha: 0.9,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.14,
          gravity: 50,
          drag: 0.9,
          shape: i % 2 === 0 ? 'star' : 'dot',
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 6,
        });
      }
      ensureLoop();
    }

    function spawnTypeBurst(
      x: number,
      y: number,
      insertedText: string,
      isPwd: boolean,
      fontSize: number
    ) {
      const now = performance.now();
      if (now - lastTypeTs < 340) {
        comboCount = Math.min(16, comboCount + 1);
      } else {
        comboCount = 1;
      }
      lastTypeTs = now;

      const tc = getThemeColors();
      const highCombo = comboCount >= 5;
      const palette = highCombo ? tc.combo : tc.palette;
      const isBulkPaste = insertedText.length >= 4;
      const particleCount = isBulkPaste ? 18 : highCombo ? 11 : 8;

      // Expanding theme-matched shockwave ring at caret
      rings.push({
        x,
        y,
        startRadius: 3,
        endRadius: isBulkPaste ? 36 : highCombo ? 28 : 22,
        color: highCombo && comboCount % 3 === 0 ? tc.secondary : tc.primary,
        lineWidth: highCombo ? 2 : 1.5,
        life: 0,
        maxLife: isBulkPaste ? 0.42 : 0.32,
      });

      if (isBulkPaste) {
        rings.push({
          x,
          y,
          startRadius: 6,
          endRadius: 50,
          color: tc.secondary,
          lineWidth: 1.2,
          life: 0,
          maxLife: 0.5,
        });
      }

      // Sparks & stars bursting outward
      for (let i = 0; i < particleCount; i++) {
        const angle = -Math.PI * 0.95 + Math.random() * Math.PI * 1.9;
        const speed = (isBulkPaste ? 85 : 55) + Math.random() * (highCombo ? 125 : 85);
        const shapeRoll = Math.random();
        const shape: SparkParticle['shape'] =
          shapeRoll < 0.34 ? 'star' : shapeRoll < 0.65 ? 'streak' : 'dot';

        pushParticle({
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (26 + Math.random() * 24),
          size: shape === 'star' ? 3.2 + Math.random() * 2.4 : 2 + Math.random() * 2,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 0.95,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.24,
          gravity: 165,
          drag: 0.91,
          shape,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 10,
        });
      }

      // Floating kinetic pop glyph for typed character
      const lastChar = insertedText.slice(-1);
      const displayChar = isPwd
        ? '✦'
        : isBulkPaste
          ? '✦'
          : lastChar === ' '
            ? '•'
            : lastChar;

      if (displayChar && displayChar !== '\n' && displayChar !== '\r') {
        pushGlyph({
          char: displayChar,
          x: x - 3,
          y: y - 4,
          vx: (Math.random() - 0.5) * 28,
          vy: -(48 + Math.random() * 26),
          rot: (Math.random() - 0.5) * 0.22,
          vRot: (Math.random() - 0.5) * 1.4,
          color: highCombo && comboCount % 4 === 0 ? tc.secondary : tc.primary,
          glow: 'rgba(15, 23, 42, 0.22)',
          fontSize: Math.max(14, Math.min(22, fontSize + 2)),
          life: 0,
          maxLife: 0.46,
          mode: 'insert',
        });
      }

      ensureLoop();
    }

    function spawnDeleteShatter(
      x: number,
      y: number,
      deletedText: string,
      isPwd: boolean,
      fontSize: number,
      fieldRect: DOMRect
    ) {
      comboCount = 0;
      const isBulkDelete = deletedText.length >= 4;
      const shardCount = isBulkDelete ? 28 : 13;

      // Collapsing implosion ring (distinct reverse-motion compared to typing!)
      rings.push({
        x,
        y,
        startRadius: isBulkDelete ? 38 : 26,
        endRadius: 3,
        color: '#EF4444',
        lineWidth: 2,
        life: 0,
        maxLife: 0.28,
      });

      // Crisp diagonal vapor-slash line
      slashes.push({
        x,
        y,
        length: isBulkDelete ? 42 : 24,
        angle: -Math.PI * 0.24 + (Math.random() - 0.5) * 0.35,
        color: '#F97316',
        life: 0,
        maxLife: 0.22,
      });

      // Shatter embers & angular glass shards tumbling downward/backward
      const spreadX = isBulkDelete ? Math.min(fieldRect.width * 0.45, 160) : 6;
      for (let i = 0; i < shardCount; i++) {
        const originX = isBulkDelete ? x + (Math.random() - 0.5) * spreadX : x;
        const originY = y + (Math.random() - 0.5) * 6;
        const angle = Math.random() * Math.PI * 2;
        const speed = (isBulkDelete ? 95 : 65) + Math.random() * 120;
        const isShard = i % 3 !== 0;

        pushParticle({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed - 22,
          vy: Math.sin(angle) * speed - 24,
          size: isShard ? 2.6 + Math.random() * 2.8 : 1.8 + Math.random() * 1.8,
          color: DELETE_COLORS[Math.floor(Math.random() * DELETE_COLORS.length)],
          alpha: 0.96,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.26,
          gravity: 340,
          drag: 0.93,
          shape: isShard ? 'shard' : 'dot',
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 18,
        });
      }

      // Dramatic falling/dissolving ghost of the deleted character(s)
      const charsToEcho = isPwd
        ? ['✕']
        : isBulkDelete
          ? deletedText
              .replace(/\s+/g, '')
              .slice(-4)
              .split('')
          : [deletedText.slice(-1)];

      charsToEcho.forEach((rawCh, idx) => {
        const ch = rawCh === ' ' ? '⌫' : rawCh;
        if (!ch || ch === '\n' || ch === '\r') return;
        pushGlyph({
          char: ch,
          x: x + idx * 10 - (charsToEcho.length - 1) * 5,
          y,
          vx: -(24 + Math.random() * 36) + (Math.random() - 0.5) * 24,
          vy: -(16 + Math.random() * 24),
          rot: (Math.random() - 0.5) * 0.25,
          vRot: (Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 3.5),
          color: idx % 2 === 0 ? '#EF4444' : '#F97316',
          glow: 'rgba(239, 68, 68, 0.45)',
          fontSize: Math.max(14, Math.min(21, fontSize + 1)),
          life: 0,
          maxLife: 0.44,
          mode: 'delete',
        });
      });

      ensureLoop();
    }

    function tick(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.036, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      ctx.clearRect(0, 0, vw, vh);

      // 1. Shockwave & Implosion Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        const radius = r.startRadius + (r.endRadius - r.startRadius) * eased;
        const alpha = (1 - t) * 0.65;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(0.6, r.lineWidth * (1 - t * 0.6));
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(1, radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Delete Vapor Slashes
      for (let i = slashes.length - 1; i >= 0; i--) {
        const s = slashes[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          slashes.splice(i, 1);
          continue;
        }
        const t = s.life / s.maxLife;
        const halfLen = s.length * 0.5 * (0.35 + t * 0.85);
        const alpha = (1 - t) * 0.85;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.globalAlpha = Math.max(0, alpha);
        const grad = ctx.createLinearGradient(-halfLen, 0, halfLen, 0);
        grad.addColorStop(0, 'rgba(249, 115, 22, 0)');
        grad.addColorStop(0.5, s.color);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2 * (1 - t * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-halfLen, 0);
        ctx.lineTo(halfLen, 0);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Sparks, Stars, Velocity Streaks & Shatter Shards
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;

        const t = p.life / p.maxLife;
        const alpha = p.alpha * (1 - t * t);
        const scale = Math.max(0.15, 1 - t * 0.65);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;

        if (p.shape === 'star') {
          drawFourPointStar(ctx, p.x, p.y, p.size * 1.45 * scale, p.size * 0.5 * scale, p.angle);
        } else if (p.shape === 'shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          const sz = p.size * scale;
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.3);
          ctx.lineTo(sz * 0.9, sz * 0.35);
          ctx.lineTo(-sz * 0.75, sz * 1.05);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'streak') {
          const speed = Math.hypot(p.vx, p.vy);
          const len = Math.min(14, Math.max(3, speed * 0.065));
          const dir = Math.atan2(p.vy, p.vx);
          ctx.lineWidth = Math.max(1.2, p.size * 0.7 * scale);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(dir) * len, p.y - Math.sin(dir) * len);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, p.size * scale), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Floating Kinetic Pop & Dissolving Shatter Glyphs
      for (let i = glyphs.length - 1; i >= 0; i--) {
        const g = glyphs[i];
        g.life += dt;
        if (g.life >= g.maxLife) {
          glyphs.splice(i, 1);
          continue;
        }
        const t = g.life / g.maxLife;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.rot += g.vRot * dt;

        let scale = 1;
        let alpha = 1;
        if (g.mode === 'insert') {
          g.vy *= Math.pow(0.92, dt * 60);
          // Spring pop-in then gentle float fade
          scale = t < 0.22 ? 0.65 + (t / 0.22) * 0.58 : 1.23 - ((t - 0.22) / 0.78) * 0.35;
          alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - Math.pow((t - 0.15) / 0.85, 1.8));
        } else {
          // Gravity drop & shrink-dissolve for deleted glyph
          g.vy += 260 * dt;
          scale = Math.max(0.25, 1.08 - t * 0.72);
          alpha = Math.max(0, 1 - Math.pow(t, 1.5));
        }

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rot);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${g.fontSize}px "Plus Jakarta Sans", "Instrument Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = g.glow;
        ctx.shadowBlur = 10;
        ctx.fillStyle = g.color;
        ctx.fillText(g.char, 0, 0);
        ctx.restore();
      }

      if (particles.length > 0 || rings.length > 0 || glyphs.length > 0 || slashes.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, vw, vh);
      }
    }

    function handleFocusIn(e: FocusEvent) {
      if (!isSupportedField(e.target)) return;
      const el = e.target;
      prevValues.set(el, el.value);
      const pt = measureCaretPoint(el, mirror);
      spawnFocusBloom(pt.x, pt.y);
    }

    function handleInput(e: Event) {
      if (!isSupportedField(e.target)) return;
      const el = e.target;
      const prev = prevValues.get(el) ?? '';
      const curr = el.value;
      prevValues.set(el, curr);

      const inputEvt = e as InputEvent;
      const inputType = inputEvt.inputType || '';
      const diff = diffStrings(prev, curr);

      const isDeleteEvent =
        inputType.startsWith('delete') ||
        diff.kind === 'delete';

      if (diff.kind === 'none' && !isDeleteEvent) return;

      const pt = measureCaretPoint(el, mirror);
      const isPwd = isPasswordField(el);

      if (isDeleteEvent) {
        const deletedText = diff.text || '•';
        spawnDeleteShatter(pt.x, pt.y, deletedText, isPwd, pt.fontSize, pt.rect);
        triggerFieldPulse(el, 'delete');
      } else {
        const insertedText =
          (typeof inputEvt.data === 'string' && inputEvt.data.length > 0
            ? inputEvt.data
            : diff.text) || '✦';
        spawnTypeBurst(pt.x, pt.y, insertedText, isPwd, pt.fontSize);
        triggerFieldPulse(el, 'insert');
      }
    }

    function handleBeforeInput(e: Event) {
      if (!isSupportedField(e.target)) return;
      prevValues.set(e.target, e.target.value);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (!isSupportedField(e.target)) return;
      const el = e.target;
      // Keep baseline fresh right before edit (handles programmatic React value changes cleanly)
      prevValues.set(el, el.value);
      // Subtle responsive bump when pressing Backspace/Delete on an already-empty field
      if ((e.key === 'Backspace' || e.key === 'Delete') && el.value.length === 0) {
        const pt = measureCaretPoint(el, mirror);
        rings.push({
          x: pt.x,
          y: pt.y,
          startRadius: 14,
          endRadius: 3,
          color: '#94A3B8',
          lineWidth: 1.4,
          life: 0,
          maxLife: 0.2,
        });
        triggerFieldPulse(el, 'delete');
        ensureLoop();
      }
    }

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('beforeinput', handleBeforeInput, true);
    document.addEventListener('input', handleInput, true);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('beforeinput', handleBeforeInput, true);
      document.removeEventListener('input', handleInput, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', resizeCanvas);
      if (rafId) cancelAnimationFrame(rafId);
      mirror.remove();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[90] pointer-events-none select-none"
    />
  );
}
