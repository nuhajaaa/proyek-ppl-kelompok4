export const CART_STORAGE_KEY = 'anindita_cart_v2';
export const LEGACY_CART_STORAGE_KEY = 'anindita_cart_v1';

export const CART_UPDATED_EVENT = 'anindita-cart-updated';
export const CART_FLY_EVENT = 'anindita-cart-fly';
export const CART_LANDED_EVENT = 'anindita-cart-landed';

export interface StoredCartEntry {
  id: string;
  qty: number;
}

export interface FlyToCartDetail {
  serviceId: string;
  title: string;
  price?: number;
  imageUrl?: string | null;
  icon?: string;
  sourceRect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  preferTarget?: 'checkout-cart' | 'header';
  onLand?: () => void;
}

export interface CartLandedDetail {
  serviceId: string;
  targetType: 'checkout-cart' | 'header';
}

export function readCartStorage(): StoredCartEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e: unknown): e is StoredCartEntry =>
          Boolean(e && typeof e === 'object' && 'id' in e && 'qty' in e) &&
          typeof (e as StoredCartEntry).id === 'string' &&
          Number((e as StoredCartEntry).qty) > 0
      )
      .map((e) => ({ id: e.id, qty: Number(e.qty) }));
  } catch {
    return [];
  }
}

export function writeCartStorage(entries: StoredCartEntry[], notify = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(entries));
    if (notify) {
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function addServiceToCartStorage(
  serviceId: string,
  qty = 1,
  notify = true
): StoredCartEntry[] {
  const current = readCartStorage();
  const existing = current.find((item) => item.id === serviceId);
  const next = existing
    ? current.map((item) =>
        item.id === serviceId ? { ...item, qty: item.qty + qty } : item
      )
    : [...current, { id: serviceId, qty }];
  writeCartStorage(next, notify);
  return next;
}

export function getCartTotalCount(): number {
  return readCartStorage().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
}

export function dispatchFlyToCart(params: {
  serviceId: string;
  title: string;
  price?: number;
  imageUrl?: string | null;
  icon?: string;
  sourceEl: HTMLElement | null;
  preferTarget?: 'checkout-cart' | 'header';
  onLand?: () => void;
}): void {
  if (typeof window === 'undefined') {
    params.onLand?.();
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect = params.sourceEl?.getBoundingClientRect();

  if (reducedMotion || !rect || (rect.width === 0 && rect.height === 0)) {
    params.onLand?.();
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    window.dispatchEvent(
      new CustomEvent<CartLandedDetail>(CART_LANDED_EVENT, {
        detail: {
          serviceId: params.serviceId,
          targetType: params.preferTarget ?? 'header',
        },
      })
    );
    return;
  }

  const detail: FlyToCartDetail = {
    serviceId: params.serviceId,
    title: params.title,
    price: params.price,
    imageUrl: params.imageUrl,
    icon: params.icon,
    sourceRect: {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    },
    preferTarget: params.preferTarget ?? 'header',
    onLand: params.onLand,
  };

  window.dispatchEvent(new CustomEvent<FlyToCartDetail>(CART_FLY_EVENT, { detail }));
}
