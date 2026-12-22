-- ============================================================================
-- ANINDITA Creative Studio - Discount Highlights on public.services
-- ============================================================================

alter table public.services
  add column if not exists original_price bigint,
  add column if not exists promo_badge text not null default '',
  add column if not exists is_discount_highlight boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_services_original_price_non_negative'
      and conrelid = 'public.services'::regclass
  ) then
    alter table public.services
      add constraint chk_services_original_price_non_negative
      check (original_price is null or original_price >= 0);
  end if;
end $$;

create index if not exists idx_services_discount_highlight
  on public.services (is_active, is_discount_highlight, sort_order);
