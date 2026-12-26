'use client';

export const ADMIN_TAB_SESSION_KEY = 'anindita_admin_tab_active';

export function markAdminTabSessionActive(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ADMIN_TAB_SESSION_KEY, '1');
  } catch {
    // Ignore storage access restrictions
  }
}

export function hasAdminTabSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ADMIN_TAB_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearAdminTabSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY);
  } catch {
    // Ignore storage access restrictions
  }
}

/**
 * Reliable fire-and-forget logout used when leaving the admin page, closing a tab,
 * or navigating to another URL. Uses sendBeacon first so the request survives page teardown.
 */
export function fireAdminLogoutBeacon(): void {
  clearAdminTabSession();
  if (typeof window === 'undefined') return;

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([JSON.stringify({ reason: 'leave_admin' })], {
        type: 'application/json',
      });
      const sent = navigator.sendBeacon('/api/auth/logout', blob);
      if (sent) return;
    }
  } catch {
    // Fallback to keepalive fetch below
  }

  try {
    void fetch('/api/auth/logout', {
      method: 'POST',
      keepalive: true,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'leave_admin' }),
    });
  } catch {
    // Ignore network errors during unload
  }
}

/**
 * Awaited logout used for explicit actions (Keluar button, Lihat Website Publik, or unauthorized tab guard).
 */
export async function logoutAdminSession(): Promise<void> {
  clearAdminTabSession();
  if (typeof window === 'undefined') return;

  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      keepalive: true,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'explicit_exit' }),
    });
  } catch {
    // Best-effort cleanup
  }
}
