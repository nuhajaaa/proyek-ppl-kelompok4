-- ============================================================================
-- ANINDITA Creative Studio - Classify 'paket-bulanan' as a Bundling package
-- ============================================================================

update public.services
set
  category = 'bundling',
  category_label = 'Bundling',
  service_type = 'bundling',
  unit_label = '/ paket',
  subtitle = case when subtitle is null or btrim(subtitle) = '' then 'Paket Studio Bulanan' else subtitle end,
  features = case
    when features is null or jsonb_array_length(features) = 0 then
      '["8 Video Reels / TikTok teredit profesional", "12 Desain Feed & Story selaras identitas brand", "Konsultasi brief & kalender konten bulanan"]'::jsonb
    else features
  end
where id = 'paket-bulanan';
