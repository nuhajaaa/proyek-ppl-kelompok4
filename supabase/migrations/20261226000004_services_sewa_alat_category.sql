-- ============================================================================
-- ANINDITA Creative Studio - Support 'sewa-alat' category on public.services
-- ============================================================================

alter table public.services
  drop constraint if exists chk_services_category;

alter table public.services
  add constraint chk_services_category
  check (category in ('editing', 'produksi', '3d', 'bundling', 'sewa-alat'));

-- Reclassify existing equipment rental entries into 'sewa-alat'
update public.services
set
  category = 'sewa-alat',
  category_label = 'Sewa Alat',
  unit_label = '/ hari',
  icon = case
    when icon is null or icon = '' or icon = 'movie_edit' then 'photo_camera'
    else icon
  end
where id in (
  'canon-1100d-v54v',
  'sony-a6400-nuoa',
  'brica-b-stedy-pro-2024-ypcn',
  'lensa-sigma-55mm-l74q'
);
