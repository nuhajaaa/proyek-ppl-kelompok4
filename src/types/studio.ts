export type ThemePreset = 'blue-white' | 'cyan-fresh' | 'ocean-clean';
export type FontPair = 'redhat-instrument' | 'plusjakarta' | 'space-grotesk';
export type RadiusStyle = 'balanced' | 'soft' | 'sharp';

export type OrderWorkflowStage =
  | 'Menunggu DP'
  | 'Proses Produksi'
  | 'Revisi'
  | 'Selesai'
  | 'Dibatalkan';

export type InquiryStatus = 'new' | 'replied' | 'archived';

export interface SiteSectionsConfig {
  services_grid: boolean;
  showcase_3d: boolean;
  pricing_page: boolean;
  case_studies: boolean;
  checkout_wa: boolean;
  footer_contact: boolean;
}

export interface ImpactMetric {
  value: string;
  label: string;
}

export interface SiteMediaConfig {
  hero_bg: string;
  edit_video_img: string;
  animasi_3d_img: string;
  produksi_img: string;
  banner_img: string;
  tentang_img: string;
}

export interface HomeSectionTextBlock {
  eyebrow: string;
  title: string;
  description: string;
  cta_label: string;
}

export interface HomeSectionsContent {
  header_cta_label: string;
  hero_scroll_label: string;
  edit_video: HomeSectionTextBlock;
  services_intro: {
    title: string;
    description: string;
  };
  animasi_3d: HomeSectionTextBlock;
  produksi: HomeSectionTextBlock;
  banner: HomeSectionTextBlock;
  tentang: {
    eyebrow: string;
    title: string;
    description: string;
    cta_primary: string;
    cta_secondary: string;
  };
  portfolio_intro: {
    title: string;
    cta_label: string;
  };
  footer: {
    title: string;
    subtitle: string;
    cta_label: string;
  };
}

export interface PagesCopyConfig {
  pricing_badge: string;
  pricing_title: string;
  pricing_subtitle: string;
  portfolio_badge: string;
  portfolio_title: string;
  portfolio_subtitle: string;
  checkout_badge: string;
  checkout_title: string;
  checkout_subtitle: string;
}

export interface SiteSettings {
  studio_name: string;
  logo_url: string;
  logo_height: number;
  wa_number: string;
  email: string;
  instagram_url: string;
  youtube_url: string;
  copyright_text: string;
  theme_preset: ThemePreset;
  font_pair: FontPair;
  radius_style: RadiusStyle;
  hero_title: string;
  hero_subtitle: string;
  hero_cta: string;
  hero_secondary_cta: string;
  marquee_tools: string[];
  sections: SiteSectionsConfig;
  impact_metrics: ImpactMetric[];
  studio_capacity_percent: number;
  studio_capacity_note: string;
  media: SiteMediaConfig;
  home_sections: HomeSectionsContent;
  pages_copy: PagesCopyConfig;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  studio_name: 'ANINDITA Creative Studio',
  logo_url: '/images/anindita-logo-blue.png',
  logo_height: 32,
  wa_number: '6289681961225',
  email: 'halo@anindita.studio',
  instagram_url: 'https://instagram.com/aninditastudio',
  youtube_url: 'https://youtube.com/@aninditastudio',
  copyright_text: '© 2026 ANINDITA Creative Studio. Seluruh hak cipta dilindungi.',
  theme_preset: 'blue-white',
  font_pair: 'redhat-instrument',
  radius_style: 'balanced',
  hero_title: 'Visual Tajam.\nKarya Berkarakter.',
  hero_subtitle:
    'ANINDITA menghadirkan layanan kreatif terpadu—mulai dari edit video, edit feed media sosial, videografi, fotografi, hingga edit 3D animasi logo dan 3D text animasi untuk memperkuat identitas visual brand Anda.',
  hero_cta: 'Mulai Proyek Anda',
  hero_secondary_cta: 'Lihat Portofolio',
  marquee_tools: [
    'Premiere Pro',
    'After Effects',
    'Blender 3D',
    'Cinema 4D',
    'DaVinci Resolve',
    'Sony Alpha',
    'Lightroom',
    'CapCut Pro',
  ],
  sections: {
    services_grid: true,
    showcase_3d: true,
    pricing_page: true,
    case_studies: true,
    checkout_wa: true,
    footer_contact: true,
  },
  impact_metrics: [
    { value: '140+', label: 'Proyek Visual Selesai' },
    { value: '4.9 / 5', label: 'Rating Kepuasan Klien' },
    { value: '3.2x', label: 'Rata-rata Kenaikan Engagement' },
  ],
  studio_capacity_percent: 75,
  studio_capacity_note: 'Tersisa 3 slot produksi untuk paket kilat & animasi 3D.',
  media: {
    hero_bg:
      'https://lh3.googleusercontent.com/aida/ALJJyrDF5yW876aEsKlY4l_Ec9wzVeLYX7Yw5a0mk8LhVpd55hNCTgGp4T-BgqZyLum0sKVnfQIsTsa5NCkgXnsBg7ziIDvHUJLNcNteCQ6FofDJ4tjW1ONiEh36VzkmIMZE7ytqCTqG3xGQk3u_KTFKCfsRLnLCiLmWs00dtBrBzjXhijc2WmKVyAkb8Mtdi8xhazaABP5Z-2aEQgxg1Mtwe46CICk1uf_UeYAD5qDsFPMJZ1tSnIJvjFmwFunUVA',
    edit_video_img:
      'https://lh3.googleusercontent.com/aida/ALJJyrBmNKPHhKbYzpvWrZDO9RfSExOD9sBc6ZI8F-b0QHGHh7ONs0oqcDPVYslsI0vetI43A9HthedfTZqiPtm5nrKfcoYiW9ZcFVCLCismR2-24Jm3M9dCVDlVYqOAA4WLA6d-A7bmx8pGn_YLeAm2Tp73qvNTLOExSr9MqfN5znMWJDcjlGUEfaS7al3SW_Bcn2HucVtb9eT773iHQxff5Z74_BCBzBB2k2fGy-fe_EKdiBUO_9qclEVoYBDQoM0',
    animasi_3d_img:
      'https://lh3.googleusercontent.com/aida/ALJJyrAijRR23JWf9NeeeQ9PAs58spzVJiUBo9yZqrsfXvATHTQ50wKkP18-lrW0xbRRalbiXu2hQAaurrtaS3otEiql8WqDFdx72dfF6mZhhlTxpi78BzbKG6XT3zWPsx0bn5OyApJq6E15j-OZsYJoolePv-mZIyyBIafLa2w8Ufj4N0_IUZGaiwcDAJQKwM0XvMICF9vPvmV-Ys6Ojcw0vvhVT6runPpc6VTR5ouaJF2lyksDB9iIcR4Gkym8',
    produksi_img:
      'https://lh3.googleusercontent.com/aida/ALJJyrCtHgNxDzvFQOo1s5GWHQnFYqz8WyEQqhK8v4pI_IDssdWA8BvA_Bfn9dCk77hTXOO6HbD3QPR1t-eHX8Gh0Q8l0K1y9lvDRf7WXt6YCoqbMg3QmADEptEHAVeK3l82-y1d6Dwio-CHqLdrfuSAe-Ifdh00jpi2nZ4dc_KiCOCwuW8iP9KM-6cnEsrndkODgTqS3p95Az5KLiZh6GYoKWFHv35btSszfcR82qQN6jiG3N3cVD8ToPIyxehTuJtHbQ',
    banner_img:
      'https://lh3.googleusercontent.com/aida/ALJJyrA_3TFNZbA5gupNlgypgEt1gcz6Tp78o_qUR2ArPOEUzQopmm-0Ms_6pTQn6M_qSyokqVZDa9xqwOkhwMG8BvrmtyK3gAqjkDhGkokF8QOhAh6UjG1YsfEoSOSkUrvIf6PSqB0J2K8trWY7q403pzPMfC39O-GaXcOlVzIEkavvcd50k9sI_6R9ZXgF4Nufozgq90KN8O7XoiL0DzRmCdPpF1On2VqFu0SXlRMh_COjkI8iRh5hAKDST_r364Rr2DDfOA',
    tentang_img:
      'https://lh3.googleusercontent.com/aida/ALJJyrBMd-JSOcNflPk7rPW85b0gM5AIlQPnth0E96Xt4WOlPxLDjVNbPQT4DvZKfRif6t7iEjzP140A_DfD6jHd_4IW3Qb1F3Ng8sihyA3vBJUjRLcZMrFaTYmqhCFbb9PshqVljiymrBuNbxGktJ3UxYqqo8W6brtJSDJ7Q7IRWrqvCqm57-24ogqyAwKbsIDOC0eYrMsFPjZaFkrvOqITlS7GqcAu44BaRcdt-hfr9625P-uVLxydbzpUIl1g1Q',
  },
  home_sections: {
    header_cta_label: 'Hubungi Kami',
    hero_scroll_label: 'Gulir',
    edit_video: {
      eyebrow: 'Edit Video & Edit Feed',
      title: 'Tampil beda.\nLebih memikat.',
      description:
        'Kami merangkai potongan video yang ritmis, color grading sinematik, dan tata letak feed media sosial yang konsisten. Setiap frame dan desain carousel dibuat agar audiens berhenti menggulir dan langsung terhubung dengan pesan brand Anda.',
      cta_label: 'Eksplorasi Layanan',
    },
    services_intro: {
      title: 'Layanan kreatif lengkap',
      description:
        'Satu pintu untuk kebutuhan konten visual modern—dari pengambilan gambar di lapangan hingga sentuhan akhir animasi 3D.',
    },
    animasi_3d: {
      eyebrow: '3D Animasi & Motion',
      title: 'Animasi logo & teks 3D yang ikonik',
      description:
        'Beri dimensi baru pada identitas brand Anda. Mulai dari pemodelan logo 3D, material metalik atau kaca yang realistis, hingga animasi teks 3D dinamis untuk pembuka video, layar acara, dan kampanye digital.',
      cta_label: 'Pesan Animasi 3D',
    },
    produksi: {
      eyebrow: 'Videografi & Fotografi',
      title: 'Produksi visual sinematik & presisi',
      description:
        'Tim videographer dan photographer kami siap menangani dokumentasi acara, sesi foto produk, hingga produksi video komersial dengan perlengkapan kamera sinema dan tata cahaya terarah.',
      cta_label: 'Jadwalkan Sesi Foto & Video',
    },
    banner: {
      eyebrow: 'Pendekatan Kreatif',
      title: 'Karya visual yang langsung mencuri perhatian',
      description:
        'Kami memadukan kepekaan estetika, ritme editing modern, dan teknologi grafis 3D agar setiap proyek menghasilkan dampak nyata bagi bisnis Anda.',
      cta_label: 'Diskusikan Konsep Anda',
    },
    tentang: {
      eyebrow: 'Tentang ANINDITA',
      title: 'Dedikasi, detail, dan karakter visual',
      description:
        'Berawal dari kecintaan pada sinematografi dan desain gerak 3D, ANINDITA tumbuh menjadi partner kreatif tepercaya bagi UMKM, kreator konten, hingga brand korporat. Kami memastikan alur kerja yang komunikatif, revisi terstruktur, dan hasil akhir tepat waktu.',
      cta_primary: 'Lihat Paket & Harga',
      cta_secondary: 'Lihat Karya Terbaru',
    },
    portfolio_intro: {
      title: 'Karya & Proyek Terbaru',
      cta_label: 'Lihat Semua Studi Kasus',
    },
    footer: {
      title: 'Halo, mari berkolaborasi.',
      subtitle:
        'Ceritakan kebutuhan edit video, edit feed, sesi foto/video, atau animasi 3D Anda. Tim ANINDITA akan membalas dengan estimasi waktu dan penawaran terbaik.',
      cta_label: 'Kirim Pesan',
    },
  },
  pages_copy: {
    pricing_badge: 'Paket & Harga Layanan',
    pricing_title: 'Pilih Paket Kreatif yang Tepat untuk Brand Anda',
    pricing_subtitle:
      'Harga transparan tanpa biaya tersembunyi. Pilih paket bundling hemat atau layanan satuan mulai dari edit video, edit feed, fotografi, videografi, hingga animasi 3D.',
    portfolio_badge: 'Testimoni & Studi Kasus',
    portfolio_title: 'Cerita Nyata dari Brand yang Bertumbuh Bersama ANINDITA',
    portfolio_subtitle:
      'Lihat bagaimana edit video, penataan feed, fotografi, videografi, dan animasi 3D kami membantu klien tampil lebih menonjol di setiap platform.',
    checkout_badge: 'Checkout WhatsApp',
    checkout_title: 'Keranjang Layanan & Pesan via WhatsApp',
    checkout_subtitle:
      'Pilih paket atau layanan satuan ke dalam keranjang, isi detail singkat proyek Anda, lalu simpan pesanan otomatis ke sistem & kirim langsung ke WhatsApp admin ANINDITA.',
  },
};

export interface ServiceItem {
  id: string;
  title: string;
  subtitle: string;
  short_desc: string;
  price: number;
  original_price: number | null;
  promo_badge: string;
  is_discount_highlight: boolean;
  price_label: string;
  package: string;
  estimate: string;
  icon: string;
  media_url: string;
  gradient: string;
  category: 'editing' | 'produksi' | '3d' | 'bundling';
  category_label: string;
  service_type: 'satuan' | 'bundling';
  unit_label: string;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  cta_label: string;
  sort_order: number;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  badge: string;
  client: string;
  year: string;
  media_url: string;
  gradient: string;
  description: string;
  category_slug: '3d' | 'produksi' | 'editing';
  metric_1_value: string;
  metric_1_label: string;
  metric_2_value: string;
  metric_2_label: string;
  is_featured_home: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  rating: number;
  quote: string;
  avatar_url: string;
  is_published: boolean;
  sort_order: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_published: boolean;
}

export interface OrderCartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  brand_name: string;
  deadline: string;
  reference_link: string;
  drive_link: string;
  brief_notes: string;
  service_summary: string;
  whatsapp_message: string;
  items: OrderCartItem[];
  subtotal: number;
  discount: number;
  total: number;
  dp_amount: number;
  status: 'pending_wa' | 'processing' | 'done' | 'cancelled';
  status_label: string;
  workflow_stage: OrderWorkflowStage;
  created_at: string;
  updated_at: string;
}

export interface InquiryRecord {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  whatsapp: string;
  brand_name: string;
  service_needed: string;
  service_label: string;
  project_details: string;
  status: InquiryStatus;
  source_page: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUserProfile {
  user_id: string;
  email: string;
  display_name: string;
  role_title: string;
  avatar_url: string;
}

export function mergeSiteSettings(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_SETTINGS;
  const obj = raw as Partial<SiteSettings>;
  const hs = obj.home_sections;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...obj,
    marquee_tools:
      Array.isArray(obj.marquee_tools) && obj.marquee_tools.length > 0
        ? obj.marquee_tools
        : DEFAULT_SITE_SETTINGS.marquee_tools,
    sections: {
      ...DEFAULT_SITE_SETTINGS.sections,
      ...(obj.sections ?? {}),
    },
    impact_metrics:
      Array.isArray(obj.impact_metrics) && obj.impact_metrics.length > 0
        ? obj.impact_metrics
        : DEFAULT_SITE_SETTINGS.impact_metrics,
    media: {
      ...DEFAULT_SITE_SETTINGS.media,
      ...(obj.media ?? {}),
    },
    home_sections: {
      header_cta_label:
        hs?.header_cta_label ?? DEFAULT_SITE_SETTINGS.home_sections.header_cta_label,
      hero_scroll_label:
        hs?.hero_scroll_label ?? DEFAULT_SITE_SETTINGS.home_sections.hero_scroll_label,
      edit_video: {
        ...DEFAULT_SITE_SETTINGS.home_sections.edit_video,
        ...(hs?.edit_video ?? {}),
      },
      services_intro: {
        ...DEFAULT_SITE_SETTINGS.home_sections.services_intro,
        ...(hs?.services_intro ?? {}),
      },
      animasi_3d: {
        ...DEFAULT_SITE_SETTINGS.home_sections.animasi_3d,
        ...(hs?.animasi_3d ?? {}),
      },
      produksi: {
        ...DEFAULT_SITE_SETTINGS.home_sections.produksi,
        ...(hs?.produksi ?? {}),
      },
      banner: {
        ...DEFAULT_SITE_SETTINGS.home_sections.banner,
        ...(hs?.banner ?? {}),
      },
      tentang: {
        ...DEFAULT_SITE_SETTINGS.home_sections.tentang,
        ...(hs?.tentang ?? {}),
      },
      portfolio_intro: {
        ...DEFAULT_SITE_SETTINGS.home_sections.portfolio_intro,
        ...(hs?.portfolio_intro ?? {}),
      },
      footer: {
        ...DEFAULT_SITE_SETTINGS.home_sections.footer,
        ...(hs?.footer ?? {}),
      },
    },
    pages_copy: {
      ...DEFAULT_SITE_SETTINGS.pages_copy,
      ...(obj.pages_copy ?? {}),
    },
  };
}

export function buildThemeCssVars(settings: SiteSettings): Record<string, string> {
  const palettes: Record<ThemePreset, Record<string, string>> = {
    'blue-white': {
      '--color-primary': '#0053DB',
      '--color-on-primary': '#FFFFFF',
      '--color-primary-container': '#DBEAFE',
      '--color-on-primary-container': '#00174B',
      '--color-secondary': '#006591',
      '--color-surface': '#FFFFFF',
      '--color-surface-container-low': '#F5F9FF',
      '--color-surface-container': '#EEF4FF',
      '--color-surface-container-high': '#DBEAFE',
      '--color-surface-container-highest': '#C7DCFF',
    },
    'cyan-fresh': {
      '--color-primary': '#0284C7',
      '--color-on-primary': '#FFFFFF',
      '--color-primary-container': '#E0F2FE',
      '--color-on-primary-container': '#082F49',
      '--color-secondary': '#0369A1',
      '--color-surface': '#FFFFFF',
      '--color-surface-container-low': '#F0F9FF',
      '--color-surface-container': '#E6F5FE',
      '--color-surface-container-high': '#CFEBFD',
      '--color-surface-container-highest': '#BAE6FD',
    },
    'ocean-clean': {
      '--color-primary': '#1D4ED8',
      '--color-on-primary': '#FFFFFF',
      '--color-primary-container': '#E0E7FF',
      '--color-on-primary-container': '#1E1B4B',
      '--color-secondary': '#0F766E',
      '--color-surface': '#FFFFFF',
      '--color-surface-container-low': '#F8FAFC',
      '--color-surface-container': '#EFF6FF',
      '--color-surface-container-high': '#DBEAFE',
      '--color-surface-container-highest': '#BFDBFE',
    },
  };

  const fonts: Record<FontPair, Record<string, string>> = {
    'redhat-instrument': {
      '--font-display': '"Red Hat Text"',
      '--font-body': '"Instrument Sans"',
    },
    plusjakarta: {
      '--font-display': '"Plus Jakarta Sans"',
      '--font-body': '"Inter"',
    },
    'space-grotesk': {
      '--font-display': '"Space Grotesk"',
      '--font-body': '"DM Sans"',
    },
  };

  const radii: Record<RadiusStyle, Record<string, string>> = {
    balanced: {
      '--radius-sm': '4px',
      '--radius-default': '6px',
      '--radius-md': '12px',
      '--radius-lg': '16px',
      '--radius-xl': '24px',
    },
    soft: {
      '--radius-sm': '8px',
      '--radius-default': '12px',
      '--radius-md': '20px',
      '--radius-lg': '24px',
      '--radius-xl': '32px',
    },
    sharp: {
      '--radius-sm': '2px',
      '--radius-default': '4px',
      '--radius-md': '6px',
      '--radius-lg': '10px',
      '--radius-xl': '14px',
    },
  };

  return {
    ...(palettes[settings.theme_preset] ?? palettes['blue-white']),
    ...(fonts[settings.font_pair] ?? fonts['redhat-instrument']),
    ...(radii[settings.radius_style] ?? radii.balanced),
  };
}
