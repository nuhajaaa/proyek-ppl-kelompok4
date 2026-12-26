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

export function computePortfolioMetrics(
  completedOrdersCount: number,
  testimonials: Pick<TestimonialItem, 'is_published' | 'rating'>[],
  labels?: [string, string, string]
): ImpactMetric[] {
  const safeCompletedCount =
    Number.isFinite(completedOrdersCount) && completedOrdersCount >= 0
      ? Math.round(completedOrdersCount)
      : 0;
  const publishedTestimonials = testimonials.filter((item) => item.is_published);
  const ratedTestimonials = publishedTestimonials.filter(
    (item) => Number.isFinite(item.rating) && item.rating > 0 && item.rating <= 5
  );

  const avgRating =
    ratedTestimonials.length > 0
      ? ratedTestimonials.reduce((sum, item) => sum + item.rating, 0) / ratedTestimonials.length
      : null;

  return [
    {
      value: String(safeCompletedCount),
      label: labels?.[0]?.trim() || 'Proyek Visual Selesai',
    },
    {
      value: avgRating !== null ? `${avgRating.toFixed(1)} / 5` : '—',
      label: labels?.[1]?.trim() || 'Rating Kepuasan Klien',
    },
    {
      value: String(publishedTestimonials.length),
      label: labels?.[2]?.trim() || 'Testimoni Klien',
    },
  ];
}

export interface SiteMediaConfig {
  hero_bg: string;
  edit_video_img: string;
  animasi_3d_img: string;
  produksi_img: string;
  banner_img: string;
  tentang_img: string;
  pricing_hero_bg: string;
  portfolio_hero_bg: string;
  checkout_hero_bg: string;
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
  nav_home_label: string;
  nav_pricing_label: string;
  nav_pricing_short: string;
  nav_portfolio_label: string;
  nav_checkout_label: string;
  nav_checkout_short: string;
  quick_nav_labels: string[];
  service_card_cta: string;
  portfolio_card_cta: string;
  footer_notes_placeholder: string;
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
  // Tombol 3 Kategori Utama (Paket & Harga + Checkout)
  catalog_tab_jasa: string;
  catalog_tab_bundling: string;
  catalog_tab_rental: string;

  // Tab Paket & Harga
  pricing_title: string;
  pricing_subtitle: string;
  pricing_discount_title: string;
  pricing_discount_subtitle: string;
  pricing_discount_cta: string;
  pricing_bundling_eyebrow: string;
  pricing_bundling_title: string;
  pricing_bundling_subtitle: string;
  pricing_bundling_discount_title: string;
  pricing_bundling_discount_subtitle: string;
  pricing_bundling_discount_cta: string;
  pricing_satuan_eyebrow: string;
  pricing_satuan_title: string;
  pricing_satuan_subtitle: string;
  pricing_satuan_cta: string;
  pricing_jasa_filter_all: string;
  pricing_jasa_filter_editing: string;
  pricing_jasa_filter_produksi: string;
  pricing_jasa_filter_3d: string;
  pricing_rental_discount_title: string;
  pricing_rental_discount_subtitle: string;
  pricing_rental_discount_cta: string;
  pricing_rental_eyebrow: string;
  pricing_rental_title: string;
  pricing_rental_subtitle: string;
  pricing_rental_cta: string;
  pricing_rental_filter_all: string;
  pricing_rental_filter_kamera: string;
  pricing_rental_filter_lensa: string;
  pricing_rental_filter_aksesoris: string;
  pricing_faq_title: string;
  pricing_faq_subtitle: string;
  pricing_footer_subtitle: string;

  // Tab Portofolio
  portfolio_title: string;
  portfolio_subtitle: string;
  portfolio_metric_1_label: string;
  portfolio_metric_2_label: string;
  portfolio_metric_3_label: string;
  portfolio_cases_eyebrow: string;
  portfolio_cases_title: string;
  portfolio_cases_cta: string;
  portfolio_filter_all: string;
  portfolio_filter_3d: string;
  portfolio_filter_produksi: string;
  portfolio_filter_editing: string;
  portfolio_testimonials_eyebrow: string;
  portfolio_testimonials_title: string;
  portfolio_footer_subtitle: string;

  // Tab Checkout
  checkout_title: string;
  checkout_subtitle: string;
  checkout_back_label: string;
  checkout_catalog_title: string;
  checkout_catalog_subtitle: string;
  checkout_bundling_title: string;
  checkout_bundling_subtitle: string;
  checkout_rental_title: string;
  checkout_rental_subtitle: string;
  checkout_add_cta: string;
  checkout_added_cta: string;
  checkout_clear_cart_label: string;
  checkout_mobile_cta: string;
  checkout_cart_title: string;
  checkout_empty_title: string;
  checkout_empty_subtitle: string;
  checkout_form_title: string;
  checkout_form_subtitle: string;
  checkout_deadline_options: string[];
  checkout_notes_placeholder: string;
  checkout_summary_eyebrow: string;
  checkout_summary_title: string;
  checkout_dp_percent: number;
  checkout_wa_preview_title: string;
  checkout_submit_label: string;
  checkout_copy_label: string;
  checkout_footer_subtitle: string;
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
    pricing_hero_bg:
      'https://xcnhaxqlfxvmtbirmxvj.supabase.co/storage/v1/object/public/media/website/1797766164253-03g3d3.jpeg',
    portfolio_hero_bg:
      'https://xcnhaxqlfxvmtbirmxvj.supabase.co/storage/v1/object/public/media/website/1797765137741-g8j7x4.jpeg',
    checkout_hero_bg:
      'https://xcnhaxqlfxvmtbirmxvj.supabase.co/storage/v1/object/public/media/website/1797765421938-q4ca0q.jpeg',
  },
  home_sections: {
    header_cta_label: 'Hubungi Kami',
    hero_scroll_label: 'Gulir',
    nav_home_label: 'Beranda',
    nav_pricing_label: 'Paket & Harga',
    nav_pricing_short: 'Paket',
    nav_portfolio_label: 'Portofolio',
    nav_checkout_label: 'Checkout',
    nav_checkout_short: 'Keranjang',
    quick_nav_labels: [
      'Edit Video',
      'Edit Feed',
      '3D Animasi Logo',
      '3D Text Animasi',
      'Videographer',
      'Photographer',
      'Portofolio',
    ],
    service_card_cta: 'Pesan',
    portfolio_card_cta: 'Lihat Detail Proyek',
    footer_notes_placeholder:
      'Ceritakan konsep, target jadwal, atau referensi yang diinginkan...',
    edit_video: {
      eyebrow: '',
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
      eyebrow: '',
      title: 'Animasi logo & teks 3D yang ikonik',
      description:
        'Beri dimensi baru pada identitas brand Anda. Mulai dari pemodelan logo 3D, material metalik atau kaca yang realistis, hingga animasi teks 3D dinamis untuk pembuka video, layar acara, dan kampanye digital.',
      cta_label: 'Pesan Animasi 3D',
    },
    produksi: {
      eyebrow: '',
      title: 'Produksi visual sinematik & presisi',
      description:
        'Tim videographer dan photographer kami siap menangani dokumentasi acara, sesi foto produk, hingga produksi video komersial dengan perlengkapan kamera sinema dan tata cahaya terarah.',
      cta_label: 'Jadwalkan Sesi Foto & Video',
    },
    banner: {
      eyebrow: '',
      title: 'Karya visual yang langsung mencuri perhatian',
      description:
        'Kami memadukan kepekaan estetika, ritme editing modern, dan teknologi grafis 3D agar setiap proyek menghasilkan dampak nyata bagi bisnis Anda.',
      cta_label: 'Diskusikan Konsep Anda',
    },
    tentang: {
      eyebrow: '',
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
    catalog_tab_jasa: 'Layanan Jasa',
    catalog_tab_bundling: 'Paket Bundling',
    catalog_tab_rental: 'Sewa Alat',

    pricing_title: 'Pilih Paket Kreatif yang Tepat untuk Brand Anda',
    pricing_subtitle:
      'Harga transparan tanpa biaya tersembunyi. Pilih paket bundling hemat atau layanan satuan mulai dari edit video, edit feed, fotografi, videografi, hingga animasi 3D.',
    pricing_discount_title: 'Highlight Harga Sedang Diskon',
    pricing_discount_subtitle:
      'Ambil penawaran hemat pilihan untuk mempercepat produksi konten visual brand Anda.',
    pricing_discount_cta: 'Ambil Harga Promo',
    pricing_bundling_eyebrow: '',
    pricing_bundling_title: 'Paket Bundling Favorit',
    pricing_bundling_subtitle:
      'Dirancang untuk konten rutin mingguan maupun kampanye peluncuran produk baru.',
    pricing_bundling_discount_title: 'Promo Diskon Paket Bundling',
    pricing_bundling_discount_subtitle:
      'Paket bundling gabungan layanan kreatif pilihan dengan potongan harga spesial.',
    pricing_bundling_discount_cta: 'Pilih Paket',
    pricing_satuan_eyebrow: '',
    pricing_satuan_title: 'Rincian Layanan Per Jasa',
    pricing_satuan_subtitle:
      'Butuh satu layanan spesifik? Pilih jasa satuan berikut sesuai kebutuhan proyek Anda.',
    pricing_satuan_cta: 'Pesan',
    pricing_jasa_filter_all: 'Semua Jasa',
    pricing_jasa_filter_editing: 'Edit Video & Feed',
    pricing_jasa_filter_produksi: 'Foto & Video',
    pricing_jasa_filter_3d: '3D Animasi',
    pricing_rental_discount_title: 'Promo Diskon Sewa Alat',
    pricing_rental_discount_subtitle:
      'Peralatan kamera, lensa, dan perlengkapan produksi pilihan dengan harga sewa spesial.',
    pricing_rental_discount_cta: 'Sewa Sekarang',
    pricing_rental_eyebrow: '',
    pricing_rental_title: 'Daftar Peralatan Siap Sewa',
    pricing_rental_subtitle:
      'Pilih kamera, lensa, gimbal, dan peralatan produksi siap pakai dengan tarif sewa transparan.',
    pricing_rental_cta: 'Sewa',
    pricing_rental_filter_all: 'Semua Alat',
    pricing_rental_filter_kamera: 'Kamera',
    pricing_rental_filter_lensa: 'Lensa',
    pricing_rental_filter_aksesoris: 'Gimbal & Aksesoris',
    pricing_faq_title: 'Pertanyaan yang Sering Diajukan',
    pricing_faq_subtitle:
      'Informasi singkat seputar alur pengerjaan, revisi, dan pengiriman file akhir.',
    pricing_footer_subtitle:
      'Ceritakan paket atau layanan yang Anda butuhkan. Tim ANINDITA siap membantu mewujudkan visual brand yang cerah dan berkarakter.',

    portfolio_title: 'Cerita Nyata dari Brand yang Bertumbuh Bersama ANINDITA',
    portfolio_subtitle:
      'Lihat bagaimana edit video, penataan feed, fotografi, videografi, dan animasi 3D kami membantu klien tampil lebih menonjol di setiap platform.',
    portfolio_metric_1_label: 'Proyek Visual Selesai',
    portfolio_metric_2_label: 'Rating Kepuasan Klien',
    portfolio_metric_3_label: 'Testimoni Klien',
    portfolio_cases_eyebrow: '',
    portfolio_cases_title: 'Hasil Terukur di Setiap Karya',
    portfolio_cases_cta: 'Buat Proyek Serupa',
    portfolio_filter_all: 'Semua',
    portfolio_filter_3d: '3D Animasi',
    portfolio_filter_produksi: 'Foto & Video',
    portfolio_filter_editing: 'Edit Video & Feed',
    portfolio_testimonials_eyebrow: '',
    portfolio_testimonials_title: 'Dipercaya Kreator & Brand Berkembang',
    portfolio_footer_subtitle:
      'Ingin brand Anda jadi studi kasus sukses berikutnya? Ceritakan kebutuhan video, feed, foto, atau animasi 3D Anda kepada tim ANINDITA.',

    checkout_title: 'Keranjang Layanan & Pesan via WhatsApp',
    checkout_subtitle:
      'Pilih paket atau layanan satuan ke dalam keranjang, isi detail singkat proyek Anda, lalu simpan pesanan otomatis ke sistem & kirim langsung ke WhatsApp admin ANINDITA.',
    checkout_back_label: 'Kembali ke Paket & Harga',
    checkout_catalog_title: 'Tambah Layanan ke Keranjang',
    checkout_catalog_subtitle:
      'Klik tombol tambah untuk memasukkan layanan kreatif ke pesanan Anda.',
    checkout_bundling_title: 'Tambah Paket Bundling ke Keranjang',
    checkout_bundling_subtitle:
      'Pilih paket bundling hemat yang sudah menggabungkan beberapa layanan sekaligus.',
    checkout_rental_title: 'Tambah Sewa Alat ke Keranjang',
    checkout_rental_subtitle:
      'Pilih kamera, lensa, atau perlengkapan produksi untuk dimasukkan ke pesanan Anda.',
    checkout_add_cta: 'Tambah',
    checkout_added_cta: 'Masuk',
    checkout_clear_cart_label: 'Kosongkan Keranjang',
    checkout_mobile_cta: 'Checkout WA',
    checkout_cart_title: 'Keranjang Pesanan Anda',
    checkout_empty_title: 'Keranjang Anda masih kosong.',
    checkout_empty_subtitle: 'Pilih layanan di atas untuk mulai membuat pesanan WhatsApp.',
    checkout_form_title: 'Detail Pemesan & Brief',
    checkout_form_subtitle:
      'Data di bawah otomatis mengisi template chat WhatsApp dan tercatat di dashboard admin ANINDITA.',
    checkout_deadline_options: [
      'Normal (5–7 Hari Kerja)',
      'Ekspres (2–3 Hari Kerja)',
      'Jadwal Fleksibel',
    ],
    checkout_notes_placeholder:
      'Tulis nuansa warna, referensi video, atau detail logo 3D yang diinginkan...',
    checkout_summary_eyebrow: '',
    checkout_summary_title: 'Total Estimasi',
    checkout_dp_percent: 50,
    checkout_wa_preview_title: 'Pratinjau Template Chat WhatsApp',
    checkout_submit_label: 'Kirim Pesanan ke WhatsApp',
    checkout_copy_label: 'Salin Template Chat',
    checkout_footer_subtitle:
      'Ceritakan kebutuhan edit video, edit feed, sesi foto/video, atau animasi 3D Anda. Tim ANINDITA akan membalas dengan estimasi waktu dan penawaran terbaik.',
  },
};

export type ServiceCategory = 'editing' | 'produksi' | '3d' | 'bundling' | 'sewa-alat';
export type CatalogGroup = 'jasa' | 'bundling' | 'sewa-alat';

export function isBundlingPackage(
  item: Pick<ServiceItem, 'service_type' | 'category'>
): boolean {
  return item.service_type === 'bundling' || item.category === 'bundling';
}

export function isEquipmentRental(
  item: Pick<ServiceItem, 'category' | 'category_label' | 'subtitle'>
): boolean {
  if (item.category === 'sewa-alat') return true;
  const label = `${item.category_label || ''} ${item.subtitle || ''}`.toLowerCase();
  return /\bsewa\b/.test(label);
}

export function getCatalogGroup(
  item: Pick<ServiceItem, 'service_type' | 'category' | 'category_label' | 'subtitle'>
): CatalogGroup {
  if (isBundlingPackage(item)) return 'bundling';
  if (isEquipmentRental(item)) return 'sewa-alat';
  return 'jasa';
}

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
  category: ServiceCategory;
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
  original_price?: number | null;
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
      pricing_hero_bg:
        obj.media?.pricing_hero_bg ||
        obj.media?.banner_img ||
        obj.media?.hero_bg ||
        DEFAULT_SITE_SETTINGS.media.pricing_hero_bg,
      portfolio_hero_bg:
        obj.media?.portfolio_hero_bg ||
        obj.media?.animasi_3d_img ||
        obj.media?.hero_bg ||
        DEFAULT_SITE_SETTINGS.media.portfolio_hero_bg,
      checkout_hero_bg:
        obj.media?.checkout_hero_bg ||
        obj.media?.produksi_img ||
        obj.media?.hero_bg ||
        DEFAULT_SITE_SETTINGS.media.checkout_hero_bg,
    },
    home_sections: {
      header_cta_label:
        hs?.header_cta_label ?? DEFAULT_SITE_SETTINGS.home_sections.header_cta_label,
      hero_scroll_label:
        hs?.hero_scroll_label ?? DEFAULT_SITE_SETTINGS.home_sections.hero_scroll_label,
      nav_home_label:
        hs?.nav_home_label || DEFAULT_SITE_SETTINGS.home_sections.nav_home_label,
      nav_pricing_label:
        hs?.nav_pricing_label || DEFAULT_SITE_SETTINGS.home_sections.nav_pricing_label,
      nav_pricing_short:
        hs?.nav_pricing_short || DEFAULT_SITE_SETTINGS.home_sections.nav_pricing_short,
      nav_portfolio_label:
        hs?.nav_portfolio_label || DEFAULT_SITE_SETTINGS.home_sections.nav_portfolio_label,
      nav_checkout_label:
        hs?.nav_checkout_label || DEFAULT_SITE_SETTINGS.home_sections.nav_checkout_label,
      nav_checkout_short:
        hs?.nav_checkout_short || DEFAULT_SITE_SETTINGS.home_sections.nav_checkout_short,
      quick_nav_labels:
        Array.isArray(hs?.quick_nav_labels) &&
        hs.quick_nav_labels.filter((s) => typeof s === 'string' && s.trim()).length > 0
          ? hs.quick_nav_labels.filter((s) => typeof s === 'string' && s.trim())
          : DEFAULT_SITE_SETTINGS.home_sections.quick_nav_labels,
      service_card_cta:
        hs?.service_card_cta || DEFAULT_SITE_SETTINGS.home_sections.service_card_cta,
      portfolio_card_cta:
        hs?.portfolio_card_cta || DEFAULT_SITE_SETTINGS.home_sections.portfolio_card_cta,
      footer_notes_placeholder:
        hs?.footer_notes_placeholder ||
        DEFAULT_SITE_SETTINGS.home_sections.footer_notes_placeholder,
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
      checkout_deadline_options:
        Array.isArray(obj.pages_copy?.checkout_deadline_options) &&
        obj.pages_copy.checkout_deadline_options.filter((s) => typeof s === 'string' && s.trim()).length > 0
          ? obj.pages_copy.checkout_deadline_options.filter((s) => typeof s === 'string' && s.trim())
          : DEFAULT_SITE_SETTINGS.pages_copy.checkout_deadline_options,
      checkout_dp_percent:
        typeof obj.pages_copy?.checkout_dp_percent === 'number' &&
        Number.isFinite(obj.pages_copy.checkout_dp_percent)
          ? Math.max(0, Math.min(100, Math.round(obj.pages_copy.checkout_dp_percent)))
          : DEFAULT_SITE_SETTINGS.pages_copy.checkout_dp_percent,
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
