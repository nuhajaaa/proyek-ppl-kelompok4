import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { createClient as createSupabaseJsClient } from '@supabase/supabase-js';
import { PUBLIC_CACHE_TAGS } from '@/lib/cache';
import { createClient } from '@/lib/supabase/server';
import {
  DEFAULT_SITE_SETTINGS,
  mergeSiteSettings,
  type FaqItem,
  type InquiryRecord,
  type OrderCartItem,
  type OrderRecord,
  type OrderWorkflowStage,
  type PortfolioItem,
  type ServiceItem,
  type SiteSettings,
  type TestimonialItem,
} from '@/types/studio';
import type { Database, Json } from '@/types/database';

type ServiceRow = Database['public']['Tables']['services']['Row'];
type PortfolioRow = Database['public']['Tables']['portfolio']['Row'];
type TestimonialRow = Database['public']['Tables']['testimonials']['Row'];
type OrderRow = Database['public']['Tables']['orders']['Row'];
type InquiryRow = Database['public']['Tables']['inquiries']['Row'];
type FaqRow = Database['public']['Tables']['faqs']['Row'];

export function mapServiceRow(row: ServiceRow): ServiceItem {
  const category = (
    ['editing', 'produksi', '3d', 'bundling', 'sewa-alat'].includes(row.category)
      ? row.category
      : 'editing'
  ) as ServiceItem['category'];
  const serviceType = (
    row.service_type === 'bundling' ? 'bundling' : 'satuan'
  ) as ServiceItem['service_type'];
  const isRental = category === 'sewa-alat';

  const features = Array.isArray(row.features)
    ? row.features.filter((f): f is string => typeof f === 'string')
    : [];

  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? '',
    short_desc: row.short_desc ?? '',
    price: Number(row.price ?? 0),
    original_price:
      row.original_price !== null && row.original_price !== undefined
        ? Number(row.original_price)
        : null,
    promo_badge: row.promo_badge ?? '',
    is_discount_highlight: Boolean(row.is_discount_highlight),
    price_label: row.price_label ?? 'Mulai dari',
    package: row.package ?? row.title,
    estimate: row.estimate ?? (isRental ? '1 Hari' : '2–3 Hari Kerja'),
    icon: row.icon ?? (isRental ? 'photo_camera' : 'movie_edit'),
    media_url: row.media_url ?? '',
    gradient: row.gradient ?? 'linear-gradient(135deg, #DBEAFE 0%, #EEF4FF 55%, #FFFFFF 100%)',
    category,
    category_label:
      row.category_label ||
      (isRental ? 'Sewa Alat' : serviceType === 'bundling' ? 'Bundling' : 'Video & Motion'),
    service_type: serviceType,
    unit_label:
      row.unit_label ||
      (isRental ? '/ hari' : serviceType === 'bundling' ? '/ paket' : '/ layanan'),
    features,
    is_popular: Boolean(row.is_popular),
    is_active: Boolean(row.is_active),
    cta_label: row.cta_label || 'Masukkan ke Keranjang',
    sort_order: Number(row.sort_order ?? 0),
  };
}

export function mapPortfolioRow(row: PortfolioRow): PortfolioItem {
  const slug = (
    ['3d', 'produksi', 'editing'].includes(row.category_slug) ? row.category_slug : '3d'
  ) as PortfolioItem['category_slug'];

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    badge: row.badge ?? '',
    client: row.client ?? '',
    year: row.year ?? '2026',
    media_url: row.media_url ?? '',
    gradient: row.gradient ?? 'linear-gradient(135deg, #DBEAFE 0%, #EEF4FF 60%, #FFFFFF 100%)',
    description: row.description ?? '',
    category_slug: slug,
    metric_1_value: row.metric_1_value ?? '',
    metric_1_label: row.metric_1_label ?? '',
    metric_2_value: row.metric_2_value ?? '',
    metric_2_label: row.metric_2_label ?? '',
    is_featured_home: Boolean(row.is_featured_home),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
  };
}

export function mapTestimonialRow(row: TestimonialRow): TestimonialItem {
  return {
    id: row.id,
    name: row.name,
    role: row.role ?? '',
    company: row.company ?? '',
    rating: Number(row.rating ?? 5),
    quote: row.quote,
    avatar_url: row.avatar_url ?? '',
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
  };
}

export function mapFaqRow(row: FaqRow): FaqItem {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    sort_order: Number(row.sort_order ?? 0),
    is_published: Boolean(row.is_published),
  };
}

export function mapOrderRow(row: OrderRow): OrderRecord {
  const items: OrderCartItem[] = Array.isArray(row.items)
    ? row.items
        .filter(
          (i): i is { [key: string]: Json | undefined } =>
            Boolean(i && typeof i === 'object' && !Array.isArray(i))
        )
        .map((i) => ({
          id: String(i.id ?? ''),
          name: String(i.name ?? i.title ?? 'Layanan'),
          price: Number(i.price ?? 0),
          original_price:
            i.original_price !== null && i.original_price !== undefined
              ? Number(i.original_price)
              : null,
          qty: Number(i.qty ?? i.quantity ?? 1),
        }))
    : [];

  const validStages: OrderWorkflowStage[] = [
    'Menunggu DP',
    'Proses Produksi',
    'Revisi',
    'Selesai',
    'Dibatalkan',
  ];
  const stage = (
    validStages.includes(row.workflow_stage as OrderWorkflowStage)
      ? row.workflow_stage
      : 'Menunggu DP'
  ) as OrderWorkflowStage;

  const status = (
    ['pending_wa', 'processing', 'done', 'cancelled'].includes(row.status ?? '')
      ? row.status
      : 'pending_wa'
  ) as OrderRecord['status'];

  const total = Number(row.total ?? 0);

  return {
    id: row.id,
    order_code: row.order_code || `#${row.id.toUpperCase()}`,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    brand_name: row.brand_name ?? '',
    deadline: row.deadline ?? 'Normal (5–7 Hari Kerja)',
    reference_link: row.reference_link ?? '',
    drive_link: row.drive_link || row.reference_link || '',
    brief_notes: row.brief_notes ?? '',
    service_summary:
      row.service_summary ||
      items.map((it) => (it.qty > 1 ? `${it.name} (${it.qty}x)` : it.name)).join(' + ') ||
      'Layanan Studio ANINDITA',
    whatsapp_message: row.whatsapp_message ?? '',
    items,
    subtotal: Number(row.subtotal ?? total),
    discount: Number(row.discount ?? 0),
    total,
    dp_amount: Number(row.dp_amount || Math.round(total * 0.5)),
    status,
    status_label: row.status_label || stage,
    workflow_stage: stage,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? new Date().toISOString(),
  };
}

export function mapInquiryRow(row: InquiryRow): InquiryRecord {
  const status = (
    ['new', 'replied', 'archived'].includes(row.status) ? row.status : 'new'
  ) as InquiryRecord['status'];

  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    whatsapp: row.whatsapp,
    brand_name: row.brand_name,
    service_needed: row.service_needed,
    service_label: row.service_label,
    project_details: row.project_details,
    status,
    source_page: row.source_page,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

let publicSupabaseClient: ReturnType<typeof createSupabaseJsClient<Database>> | null = null;

/**
 * Lightweight cookie-free Supabase client for public read-only data.
 * Avoids touching `cookies()` so Next.js can cache & prefetch public pages cleanly.
 */
function getPublicSupabaseClient() {
  if (!publicSupabaseClient) {
    publicSupabaseClient = createSupabaseJsClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return publicSupabaseClient;
}

const PUBLIC_REVALIDATE_SECONDS = 60;

/**
 * Uncached fresh site settings read for Admin dashboard & settings mutations.
 */
export async function getFreshSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('site_content')
      .select('data')
      .eq('id', 'settings')
      .maybeSingle();

    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return mergeSiteSettings(data.data);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

const fetchCachedSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    try {
      const supabase = getPublicSupabaseClient();
      const { data, error } = await supabase
        .from('site_content')
        .select('data')
        .eq('id', 'settings')
        .maybeSingle();

      if (error || !data) return DEFAULT_SITE_SETTINGS;
      return mergeSiteSettings(data.data);
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  },
  ['anindita-site-settings'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.settings] }
);

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  return fetchCachedSiteSettings();
});

const fetchCachedPublicServices = unstable_cache(
  async (): Promise<ServiceItem[]> => {
    const supabase = getPublicSupabaseClient();
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error || !data) return [];
    return data.map(mapServiceRow);
  },
  ['anindita-public-services'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.services] }
);

export const getPublicServices = cache(async (): Promise<ServiceItem[]> => {
  return fetchCachedPublicServices();
});

const fetchCachedPublicPortfolio = unstable_cache(
  async (): Promise<PortfolioItem[]> => {
    const supabase = getPublicSupabaseClient();
    const { data, error } = await supabase
      .from('portfolio')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error || !data) return [];
    return data.map(mapPortfolioRow);
  },
  ['anindita-public-portfolio'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.portfolio] }
);

export const getPublicPortfolio = cache(async (): Promise<PortfolioItem[]> => {
  return fetchCachedPublicPortfolio();
});

const fetchCachedPublicTestimonials = unstable_cache(
  async (): Promise<TestimonialItem[]> => {
    const supabase = getPublicSupabaseClient();
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (error || !data) return [];
    return data.map(mapTestimonialRow);
  },
  ['anindita-public-testimonials'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.testimonials] }
);

export const getPublicTestimonials = cache(async (): Promise<TestimonialItem[]> => {
  return fetchCachedPublicTestimonials();
});

const fetchCachedPublicFaqs = unstable_cache(
  async (): Promise<FaqItem[]> => {
    const supabase = getPublicSupabaseClient();
    const { data, error } = await supabase
      .from('faqs')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });

    if (error || !data) return [];
    return data.map(mapFaqRow);
  },
  ['anindita-public-faqs'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.faqs] }
);

export const getPublicFaqs = cache(async (): Promise<FaqItem[]> => {
  return fetchCachedPublicFaqs();
});

const fetchCachedCompletedOrdersCount = unstable_cache(
  async (): Promise<number> => {
    try {
      const supabase = getPublicSupabaseClient();
      const { data, error } = await supabase
        .from('public_studio_stats')
        .select('completed_orders_count')
        .eq('id', 'summary')
        .maybeSingle();

      if (error || !data) return 0;
      return Math.max(0, Number(data.completed_orders_count ?? 0));
    } catch {
      return 0;
    }
  },
  ['anindita-completed-orders-count'],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CACHE_TAGS.stats] }
);

export const getCompletedOrdersCount = cache(async (): Promise<number> => {
  return fetchCachedCompletedOrdersCount();
});
