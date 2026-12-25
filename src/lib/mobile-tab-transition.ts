'use client';

export type MobileTabDirection = 'forward' | 'backward' | 'none';

const TAB_ORDER: Record<string, number> = {
  '/': 0,
  '/paket-harga': 1,
  '/portofolio': 2,
  '/checkout': 3,
};

let lastCommittedPath: string | null = null;
let pendingDirection: MobileTabDirection | null = null;

function normalizeTabPath(path: string | null | undefined): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

export function getTabIndex(path: string | null | undefined): number {
  const clean = normalizeTabPath(path);
  return clean in TAB_ORDER ? TAB_ORDER[clean] : -1;
}

export function recordMobileTabNavigation(fromPath: string, toPath: string): MobileTabDirection {
  const fromIdx = getTabIndex(fromPath);
  const toIdx = getTabIndex(toPath);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) {
    pendingDirection = 'none';
    return 'none';
  }
  const dir: MobileTabDirection = toIdx > fromIdx ? 'forward' : 'backward';
  pendingDirection = dir;
  return dir;
}

/** Pure read (Strict-Mode safe): computes direction without mutating state */
export function peekMobileTabDirection(currentPath: string): MobileTabDirection {
  const clean = normalizeTabPath(currentPath);

  if (pendingDirection !== null) {
    return pendingDirection;
  }

  if (lastCommittedPath === null || lastCommittedPath === clean) {
    return 'none';
  }

  const prevIdx = getTabIndex(lastCommittedPath);
  const nextIdx = getTabIndex(clean);

  if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
    return nextIdx > prevIdx ? 'forward' : 'backward';
  }
  return 'none';
}

/** Commit after mount so subsequent navigations compare against the settled path */
export function commitMobileTabPath(currentPath: string): void {
  lastCommittedPath = normalizeTabPath(currentPath);
  pendingDirection = null;
}
