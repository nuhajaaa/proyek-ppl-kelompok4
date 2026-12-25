import crypto from 'node:crypto';

const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MIN_HUMAN_SOLVE_MS = 2000; // 2 seconds minimum before submit
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_ORDERS = 5; // max 5 orders per 10 min per IP or phone
const BURST_COOLDOWN_MS = 20 * 1000; // 20 seconds cooldown between orders

interface GuardGlobalState {
  usedNonces: Map<string, number>;
  rateHits: Map<string, number[]>;
}

const globalForGuard = globalThis as unknown as {
  __aninditaCheckoutGuard?: GuardGlobalState;
};

function getGuardState(): GuardGlobalState {
  if (!globalForGuard.__aninditaCheckoutGuard) {
    globalForGuard.__aninditaCheckoutGuard = {
      usedNonces: new Map<string, number>(),
      rateHits: new Map<string, number[]>(),
    };
  }
  return globalForGuard.__aninditaCheckoutGuard;
}

function getSigningSecret(): string {
  const configured = process.env.CHECKOUT_CHALLENGE_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  const seed = `${process.env.NEXT_PUBLIC_SUPABASE_URL || 'anindita'}::${
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'local-guard'
  }::anindita-checkout-hmac-v1`;
  return crypto.createHash('sha256').update(seed).digest('hex');
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
}

function hashAnswer(nonce: string, normalizedAnswer: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${nonce}:${normalizedAnswer}`)
    .digest('hex');
}

function cleanupExpiredState(now: number) {
  const state = getGuardState();
  for (const [nonce, exp] of state.usedNonces.entries()) {
    if (exp <= now) state.usedNonces.delete(nonce);
  }
  for (const [key, timestamps] of state.rateHits.entries()) {
    const fresh = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (fresh.length === 0) state.rateHits.delete(key);
    else state.rateHits.set(key, fresh);
  }
}

function randInt(min: number, max: number): number {
  return crypto.randomInt(min, max + 1);
}

function buildChallengeSvg(expression: string): string {
  const width = 220;
  const height = 60;
  const chars = expression.split('');

  // Subtle decorative noise curves & dots to deter naive OCR while staying crisp for humans
  const lines: string[] = [];
  for (let i = 0; i < 4; i++) {
    const y1 = randInt(8, height - 8);
    const y2 = randInt(8, height - 8);
    const cy = randInt(4, height - 4);
    const opacity = (0.14 + (i % 3) * 0.06).toFixed(2);
    lines.push(
      `<path d="M 0 ${y1} Q ${Math.round(width / 2)} ${cy} ${width} ${y2}" fill="none" stroke="#0053DB" stroke-opacity="${opacity}" stroke-width="1.4" />`
    );
  }

  const dots: string[] = [];
  for (let i = 0; i < 16; i++) {
    const cx = randInt(8, width - 8);
    const cy = randInt(6, height - 6);
    const r = (1 + (i % 2) * 0.7).toFixed(1);
    dots.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#3B82F6" fill-opacity="0.22" />`);
  }

  const startX = 24;
  const stepX = Math.floor((width - 44) / Math.max(1, chars.length));
  const glyphs = chars.map((ch, idx) => {
    const x = startX + idx * stepX + randInt(-2, 2);
    const y = 39 + randInt(-4, 4);
    const rot = ch === ' ' ? 0 : randInt(-11, 11);
    const size = ch === '=' || ch === '?' ? 22 : randInt(23, 27);
    const fill = idx % 2 === 0 ? '#0038A8' : '#0053DB';
    const safeChar = ch
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<text x="${x}" y="${y}" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="${size}" font-weight="700" fill="${fill}" transform="rotate(${rot} ${x} ${y})">${safeChar}</text>`;
  });

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EEF4FF"/><stop offset="100%" stop-color="#FFFFFF"/></linearGradient></defs>`,
    `<rect width="100%" height="100%" rx="8" fill="url(#bg)"/>`,
    ...lines,
    ...dots,
    ...glyphs,
    `</svg>`,
  ].join('');

  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

export interface GeneratedChallenge {
  token: string;
  image_data_url: string;
  expires_at: number;
}

export function createCheckoutChallenge(): GeneratedChallenge {
  const now = Date.now();
  cleanupExpiredState(now);

  const isAdd = crypto.randomInt(0, 2) === 0;
  let a: number;
  let b: number;
  let answer: number;
  let expr: string;

  if (isAdd) {
    a = randInt(4, 19);
    b = randInt(2, 15);
    answer = a + b;
    expr = `${a} + ${b} = ?`;
  } else {
    a = randInt(10, 25);
    b = randInt(2, 9);
    answer = a - b;
    expr = `${a} - ${b} = ?`;
  }

  const nonce = crypto.randomBytes(12).toString('hex');
  const expiresAt = now + CHALLENGE_TTL_MS;
  const payload = {
    n: nonce,
    h: hashAnswer(nonce, String(answer)),
    iat: now,
    exp: expiresAt,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);

  return {
    token: `${payloadB64}.${sig}`,
    image_data_url: buildChallengeSvg(expr),
    expires_at: expiresAt,
  };
}

export function verifyCheckoutChallenge(
  token: string | undefined | null,
  rawAnswer: string | undefined | null
): { ok: true } | { ok: false; error: string; status: number } {
  const now = Date.now();
  cleanupExpiredState(now);

  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return {
      ok: false,
      status: 400,
      error: 'Sesi verifikasi keamanan tidak ditemukan. Silakan muat ulang kode verifikasi.',
    };
  }

  const normalizedAnswer = String(rawAnswer ?? '').trim();
  if (!normalizedAnswer) {
    return {
      ok: false,
      status: 400,
      error: 'Mohon isi hasil verifikasi keamanan sebelum mengirim pesanan.',
    };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return {
      ok: false,
      status: 400,
      error: 'Token verifikasi tidak valid. Silakan muat ulang kode verifikasi.',
    };
  }

  const [payloadB64, providedSig] = parts;
  const expectedSig = signPayload(payloadB64);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Verifikasi keamanan tidak valid. Silakan muat ulang kode.',
    };
  }

  let payload: { n?: string; h?: string; iat?: number; exp?: number };
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Data verifikasi rusak. Silakan muat ulang kode verifikasi.',
    };
  }

  if (!payload.n || !payload.h || !payload.iat || !payload.exp) {
    return {
      ok: false,
      status: 400,
      error: 'Token verifikasi tidak lengkap. Silakan muat ulang kode.',
    };
  }

  if (now > payload.exp) {
    return {
      ok: false,
      status: 400,
      error: 'Kode verifikasi sudah kedaluwarsa. Silakan klik muat ulang kode.',
    };
  }

  if (now - payload.iat < MIN_HUMAN_SOLVE_MS) {
    return {
      ok: false,
      status: 429,
      error: 'Pengiriman terlalu cepat. Mohon tunggu 2 detik lalu coba lagi.',
    };
  }

  const state = getGuardState();
  if (state.usedNonces.has(payload.n)) {
    return {
      ok: false,
      status: 400,
      error: 'Kode verifikasi ini sudah digunakan. Silakan gunakan kode verifikasi baru.',
    };
  }

  const computedHash = hashAnswer(payload.n, normalizedAnswer);
  const hashA = Buffer.from(computedHash, 'utf8');
  const hashB = Buffer.from(payload.h, 'utf8');
  if (hashA.length !== hashB.length || !crypto.timingSafeEqual(hashA, hashB)) {
    return {
      ok: false,
      status: 400,
      error: 'Jawaban verifikasi keamanan salah. Mohon periksa kembali angkanya.',
    };
  }

  // Mark nonce as consumed immediately (single-use anti-replay)
  state.usedNonces.set(payload.n, payload.exp);
  return { ok: true };
}

export function extractClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown-ip';
}

export function checkCheckoutRateLimit(
  ip: string,
  phone: string
): { ok: true } | { ok: false; error: string; retryAfterSec: number } {
  const now = Date.now();
  cleanupExpiredState(now);
  const state = getGuardState();

  const normalizedPhone = phone.replace(/\D/g, '');
  const keys = [`ip:${ip}`];
  if (normalizedPhone.length >= 7) {
    keys.push(`phone:${normalizedPhone}`);
  }

  for (const key of keys) {
    const hits = (state.rateHits.get(key) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (hits.length > 0) {
      const lastHit = hits[hits.length - 1];
      const sinceLast = now - lastHit;
      if (sinceLast < BURST_COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((BURST_COOLDOWN_MS - sinceLast) / 1000));
        return {
          ok: false,
          retryAfterSec,
          error: `Mohon tunggu ${retryAfterSec} detik sebelum mengirim pesanan berikutnya.`,
        };
      }
    }
    if (hits.length >= RATE_LIMIT_MAX_ORDERS) {
      const oldest = hits[0];
      const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
      return {
        ok: false,
        retryAfterSec,
        error: 'Batas pengiriman pesanan sementara tercapai untuk mencegah spam. Silakan coba beberapa menit lagi.',
      };
    }
  }

  return { ok: true };
}

export function recordCheckoutRateHit(ip: string, phone: string) {
  const now = Date.now();
  const state = getGuardState();
  const normalizedPhone = phone.replace(/\D/g, '');
  const keys = [`ip:${ip}`];
  if (normalizedPhone.length >= 7) {
    keys.push(`phone:${normalizedPhone}`);
  }

  for (const key of keys) {
    const hits = (state.rateHits.get(key) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    hits.push(now);
    state.rateHits.set(key, hits);
  }
}
