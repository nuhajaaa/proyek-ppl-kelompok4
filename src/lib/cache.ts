import { revalidatePath, revalidateTag } from 'next/cache';

export const PUBLIC_CACHE_TAGS = {
  settings: 'site-settings',
  services: 'public-services',
  portfolio: 'public-portfolio',
  testimonials: 'public-testimonials',
  faqs: 'public-faqs',
  stats: 'completed-orders-count',
} as const;

export type PublicCacheTag = (typeof PUBLIC_CACHE_TAGS)[keyof typeof PUBLIC_CACHE_TAGS];

/**
 * Invalidates tagged server caches and affected public Next.js routes immediately
 * whenever an admin edits studio content, services, portfolio, testimonials, FAQs, or orders.
 */
export function revalidatePublicStudioCache(tags: PublicCacheTag[]) {
  const uniqueTags = new Set(tags);

  for (const tag of uniqueTags) {
    revalidateTag(tag);
  }

  if (uniqueTags.has(PUBLIC_CACHE_TAGS.settings)) {
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/paket-harga');
    revalidatePath('/portofolio');
    revalidatePath('/checkout');
    return;
  }

  if (uniqueTags.has(PUBLIC_CACHE_TAGS.services)) {
    revalidatePath('/');
    revalidatePath('/paket-harga');
    revalidatePath('/checkout');
  }

  if (uniqueTags.has(PUBLIC_CACHE_TAGS.faqs)) {
    revalidatePath('/paket-harga');
  }

  if (
    uniqueTags.has(PUBLIC_CACHE_TAGS.portfolio) ||
    uniqueTags.has(PUBLIC_CACHE_TAGS.testimonials) ||
    uniqueTags.has(PUBLIC_CACHE_TAGS.stats)
  ) {
    revalidatePath('/');
    revalidatePath('/portofolio');
  }
}
