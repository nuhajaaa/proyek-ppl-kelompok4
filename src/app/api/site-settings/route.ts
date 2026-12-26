import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PUBLIC_CACHE_TAGS, revalidatePublicStudioCache } from '@/lib/cache';
import { getFreshSiteSettings, getSiteSettings } from '@/lib/data';
import { requireAdmin } from '@/lib/supabase/server';
import { DEFAULT_SITE_SETTINGS, mergeSiteSettings } from '@/types/studio';
import type { Json } from '@/types/database';

const sectionBlockSchema = z.object({
  eyebrow: z.string().trim().max(120),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(1200),
  cta_label: z.string().trim().max(100),
});

const siteSettingsSchema = z.object({
  studio_name: z.string().trim().min(1).max(120),
  logo_url: z.string().trim().min(1).max(1000),
  logo_height: z.coerce.number().int().min(20).max(64),
  wa_number: z.string().trim().min(8).max(25),
  email: z.string().trim().email(),
  instagram_url: z.string().trim().max(500).optional().default(''),
  youtube_url: z.string().trim().max(500).optional().default(''),
  copyright_text: z.string().trim().min(1).max(200),
  theme_preset: z.string().optional().default('blue-white'),
  font_pair: z.enum(['redhat-instrument', 'plusjakarta', 'space-grotesk']),
  radius_style: z.enum(['balanced', 'soft', 'sharp']),
  hero_title: z.string().trim().min(1).max(240),
  hero_subtitle: z.string().trim().min(1).max(1200),
  hero_cta: z.string().trim().min(1).max(80),
  hero_secondary_cta: z.string().trim().max(80).optional(),
  marquee_tools: z.array(z.string().trim().min(1).max(60)).min(1).max(24),
  sections: z.object({
    services_grid: z.boolean(),
    showcase_3d: z.boolean(),
    pricing_page: z.boolean(),
    case_studies: z.boolean(),
    checkout_wa: z.boolean(),
    footer_contact: z.boolean(),
  }),
  impact_metrics: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1).max(100),
      })
    )
    .min(1)
    .max(6)
    .optional(),
  studio_capacity_percent: z.coerce.number().int().min(0).max(100).optional(),
  studio_capacity_note: z.string().trim().max(240).optional(),
  media: z
    .object({
      hero_bg: z.string().trim().max(1500),
      edit_video_img: z.string().trim().max(1500),
      animasi_3d_img: z.string().trim().max(1500),
      produksi_img: z.string().trim().max(1500),
      banner_img: z.string().trim().max(1500),
      tentang_img: z.string().trim().max(1500),
      pricing_hero_bg: z.string().trim().max(1500).optional().default(''),
      portfolio_hero_bg: z.string().trim().max(1500).optional().default(''),
      checkout_hero_bg: z.string().trim().max(1500).optional().default(''),
    })
    .optional(),
  home_sections: z
    .object({
      header_cta_label: z.string().trim().min(1).max(80),
      hero_scroll_label: z.string().trim().min(1).max(40),
      nav_home_label: z.string().trim().min(1).max(40).optional(),
      nav_pricing_label: z.string().trim().min(1).max(40).optional(),
      nav_pricing_short: z.string().trim().min(1).max(30).optional(),
      nav_portfolio_label: z.string().trim().min(1).max(40).optional(),
      nav_checkout_label: z.string().trim().min(1).max(40).optional(),
      nav_checkout_short: z.string().trim().min(1).max(30).optional(),
      quick_nav_labels: z.array(z.string().trim().min(1).max(60)).min(1).max(12).optional(),
      service_card_cta: z.string().trim().min(1).max(50).optional(),
      portfolio_card_cta: z.string().trim().min(1).max(80).optional(),
      footer_notes_placeholder: z.string().trim().max(400).optional(),
      edit_video: sectionBlockSchema,
      services_intro: z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(1000),
      }),
      animasi_3d: sectionBlockSchema,
      produksi: sectionBlockSchema,
      banner: sectionBlockSchema,
      tentang: z.object({
        eyebrow: z.string().trim().max(120),
        title: z.string().trim().min(1).max(240),
        description: z.string().trim().max(1200),
        cta_primary: z.string().trim().max(100),
        cta_secondary: z.string().trim().max(100),
      }),
      portfolio_intro: z.object({
        title: z.string().trim().min(1).max(200),
        cta_label: z.string().trim().max(100),
      }),
      footer: z.object({
        title: z.string().trim().min(1).max(200),
        subtitle: z.string().trim().max(1000),
        cta_label: z.string().trim().min(1).max(80),
      }),
    })
    .optional(),
  pages_copy: z
    .object({
      catalog_tab_jasa: z.string().trim().min(1).max(60).optional(),
      catalog_tab_bundling: z.string().trim().min(1).max(60).optional(),
      catalog_tab_rental: z.string().trim().min(1).max(60).optional(),

      pricing_badge: z.string().trim().max(100).optional(),
      pricing_title: z.string().trim().min(1).max(240),
      pricing_subtitle: z.string().trim().max(1000),
      pricing_discount_title: z.string().trim().max(200).optional(),
      pricing_discount_subtitle: z.string().trim().max(600).optional(),
      pricing_discount_cta: z.string().trim().max(80).optional(),
      pricing_bundling_eyebrow: z.string().trim().max(100).optional(),
      pricing_bundling_title: z.string().trim().max(200).optional(),
      pricing_bundling_subtitle: z.string().trim().max(600).optional(),
      pricing_bundling_discount_title: z.string().trim().max(200).optional(),
      pricing_bundling_discount_subtitle: z.string().trim().max(600).optional(),
      pricing_bundling_discount_cta: z.string().trim().max(80).optional(),
      pricing_satuan_eyebrow: z.string().trim().max(100).optional(),
      pricing_satuan_title: z.string().trim().max(200).optional(),
      pricing_satuan_subtitle: z.string().trim().max(600).optional(),
      pricing_satuan_cta: z.string().trim().max(80).optional(),
      pricing_jasa_filter_all: z.string().trim().max(60).optional(),
      pricing_jasa_filter_editing: z.string().trim().max(60).optional(),
      pricing_jasa_filter_produksi: z.string().trim().max(60).optional(),
      pricing_jasa_filter_3d: z.string().trim().max(60).optional(),
      pricing_rental_discount_title: z.string().trim().max(200).optional(),
      pricing_rental_discount_subtitle: z.string().trim().max(600).optional(),
      pricing_rental_discount_cta: z.string().trim().max(80).optional(),
      pricing_rental_eyebrow: z.string().trim().max(100).optional(),
      pricing_rental_title: z.string().trim().max(200).optional(),
      pricing_rental_subtitle: z.string().trim().max(600).optional(),
      pricing_rental_cta: z.string().trim().max(80).optional(),
      pricing_rental_filter_all: z.string().trim().max(60).optional(),
      pricing_rental_filter_kamera: z.string().trim().max(60).optional(),
      pricing_rental_filter_lensa: z.string().trim().max(60).optional(),
      pricing_rental_filter_aksesoris: z.string().trim().max(60).optional(),
      pricing_faq_title: z.string().trim().max(200).optional(),
      pricing_faq_subtitle: z.string().trim().max(600).optional(),
      pricing_footer_subtitle: z.string().trim().max(800).optional(),

      portfolio_badge: z.string().trim().max(100).optional(),
      portfolio_title: z.string().trim().min(1).max(240),
      portfolio_subtitle: z.string().trim().max(1000),
      portfolio_metric_1_label: z.string().trim().max(100).optional(),
      portfolio_metric_2_label: z.string().trim().max(100).optional(),
      portfolio_metric_3_label: z.string().trim().max(100).optional(),
      portfolio_cases_eyebrow: z.string().trim().max(100).optional(),
      portfolio_cases_title: z.string().trim().max(200).optional(),
      portfolio_cases_cta: z.string().trim().max(100).optional(),
      portfolio_filter_all: z.string().trim().max(60).optional(),
      portfolio_filter_3d: z.string().trim().max(60).optional(),
      portfolio_filter_produksi: z.string().trim().max(60).optional(),
      portfolio_filter_editing: z.string().trim().max(60).optional(),
      portfolio_testimonials_eyebrow: z.string().trim().max(100).optional(),
      portfolio_testimonials_title: z.string().trim().max(200).optional(),
      portfolio_footer_subtitle: z.string().trim().max(800).optional(),

      checkout_badge: z.string().trim().max(100).optional(),
      checkout_title: z.string().trim().min(1).max(240),
      checkout_subtitle: z.string().trim().max(1000),
      checkout_back_label: z.string().trim().max(100).optional(),
      checkout_catalog_title: z.string().trim().max(200).optional(),
      checkout_catalog_subtitle: z.string().trim().max(600).optional(),
      checkout_bundling_title: z.string().trim().max(200).optional(),
      checkout_bundling_subtitle: z.string().trim().max(600).optional(),
      checkout_rental_title: z.string().trim().max(200).optional(),
      checkout_rental_subtitle: z.string().trim().max(600).optional(),
      checkout_add_cta: z.string().trim().max(50).optional(),
      checkout_added_cta: z.string().trim().max(50).optional(),
      checkout_clear_cart_label: z.string().trim().max(80).optional(),
      checkout_mobile_cta: z.string().trim().max(60).optional(),
      checkout_cart_title: z.string().trim().max(200).optional(),
      checkout_empty_title: z.string().trim().max(200).optional(),
      checkout_empty_subtitle: z.string().trim().max(600).optional(),
      checkout_form_title: z.string().trim().max(200).optional(),
      checkout_form_subtitle: z.string().trim().max(600).optional(),
      checkout_deadline_options: z.array(z.string().trim().min(1).max(120)).min(1).max(12).optional(),
      checkout_notes_placeholder: z.string().trim().max(400).optional(),
      checkout_summary_eyebrow: z.string().trim().max(100).optional(),
      checkout_summary_title: z.string().trim().max(200).optional(),
      checkout_dp_percent: z.coerce.number().int().min(0).max(100).optional(),
      checkout_wa_preview_title: z.string().trim().max(200).optional(),
      checkout_submit_label: z.string().trim().max(100).optional(),
      checkout_copy_label: z.string().trim().max(100).optional(),
      checkout_footer_subtitle: z.string().trim().max(800).optional(),
    })
    .optional(),
});

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  if (
    body &&
    typeof body === 'object' &&
    'reset' in body &&
    (body as { reset?: boolean }).reset === true
  ) {
    const { error } = await guard.supabase
      .from('site_content')
      .upsert(
        { id: 'settings', data: DEFAULT_SITE_SETTINGS as unknown as NonNullable<Json> },
        { onConflict: 'id' }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.settings]);
    return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS });
  }

  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Data pengaturan website tidak valid.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const current = await getFreshSiteSettings();
  const merged = mergeSiteSettings({
    ...current,
    ...parsed.data,
    theme_preset: 'blue-white',
    media: {
      ...current.media,
      ...(parsed.data.media ?? {}),
    },
    home_sections: parsed.data.home_sections ?? current.home_sections,
    pages_copy: {
      ...current.pages_copy,
      ...(parsed.data.pages_copy ?? {}),
    },
    impact_metrics: parsed.data.impact_metrics ?? current.impact_metrics,
  });

  const { error } = await guard.supabase
    .from('site_content')
    .upsert(
      { id: 'settings', data: merged as unknown as NonNullable<Json> },
      { onConflict: 'id' }
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePublicStudioCache([PUBLIC_CACHE_TAGS.settings]);
  return NextResponse.json({ settings: merged });
}
