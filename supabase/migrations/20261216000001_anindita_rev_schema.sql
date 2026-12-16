-- ============================================================================
-- ANINDITA Creative Studio (Rev) - Complete Reproducible Supabase Schema & RLS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 1. Admin Users
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default 'Admin ANINDITA',
  role_title text not null default 'Studio Manager',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop trigger if exists trg_admin_users_updated_at on public.admin_users;
create trigger trg_admin_users_updated_at
  before update on public.admin_users
  for each row execute function public.set_updated_at();

grant select on public.admin_users to authenticated;

drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

-- 2. Site Content & CMS Settings
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.site_content enable row level security;

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at
  before update on public.site_content
  for each row execute function public.set_updated_at();

-- 3. Services & Bundling Packages
create table if not exists public.services (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  short_desc text,
  price bigint not null default 0 check (price >= 0),
  price_label text default 'Mulai dari',
  package text,
  estimate text,
  icon text default 'movie_edit',
  media_url text default '',
  gradient text default 'linear-gradient(135deg, #DBEAFE 0%, #EEF4FF 55%, #FFFFFF 100%)',
  category text not null default 'editing' check (category in ('editing', 'produksi', '3d', 'bundling')),
  category_label text not null default '',
  service_type text not null default 'satuan' check (service_type in ('satuan', 'bundling')),
  unit_label text not null default '/ layanan',
  features jsonb not null default '[]'::jsonb,
  is_popular boolean not null default false,
  is_active boolean not null default true,
  cta_label text not null default 'Masukkan ke Keranjang',
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz not null default now()
);

alter table public.services enable row level security;
create index if not exists idx_services_active_type_order on public.services (is_active, service_type, sort_order);

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- 4. Portfolio & Case Studies
create table if not exists public.portfolio (
  id text primary key,
  title text not null,
  category text not null,
  badge text,
  client text,
  year text,
  media_url text default '',
  gradient text default 'linear-gradient(135deg, #DBEAFE 0%, #EEF4FF 60%, #FFFFFF 100%)',
  description text not null default '',
  category_slug text not null default '3d' check (category_slug in ('3d', 'produksi', 'editing')),
  metric_1_value text not null default '',
  metric_1_label text not null default '',
  metric_2_value text not null default '',
  metric_2_label text not null default '',
  is_featured_home boolean not null default false,
  is_published boolean not null default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolio enable row level security;
create index if not exists idx_portfolio_published_featured on public.portfolio (is_published, is_featured_home, sort_order);

drop trigger if exists trg_portfolio_updated_at on public.portfolio;
create trigger trg_portfolio_updated_at
  before update on public.portfolio
  for each row execute function public.set_updated_at();

-- 5. Testimonials
create table if not exists public.testimonials (
  id text primary key,
  name text not null,
  role text,
  company text not null default '',
  rating integer default 5 check (rating >= 1 and rating <= 5),
  quote text not null,
  avatar_url text not null default '',
  is_published boolean not null default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz not null default now()
);

alter table public.testimonials enable row level security;

drop trigger if exists trg_testimonials_updated_at on public.testimonials;
create trigger trg_testimonials_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

-- 6. FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.faqs enable row level security;
create index if not exists idx_faqs_published_sort on public.faqs (is_published, sort_order);

drop trigger if exists trg_faqs_updated_at on public.faqs;
create trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at();

grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;

drop policy if exists "faqs_public_or_admin_read" on public.faqs;
create policy "faqs_public_or_admin_read"
  on public.faqs for select to anon, authenticated
  using (is_published = true or exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "faqs_admin_insert" on public.faqs;
create policy "faqs_admin_insert"
  on public.faqs for insert to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "faqs_admin_update" on public.faqs;
create policy "faqs_admin_update"
  on public.faqs for update to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "faqs_admin_delete" on public.faqs;
create policy "faqs_admin_delete"
  on public.faqs for delete to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 7. Orders (WhatsApp Checkout & Production Tracking)
create sequence if not exists public.order_code_seq start with 2410 increment by 1;
grant usage, select on sequence public.order_code_seq to anon, authenticated;

create table if not exists public.orders (
  id text primary key,
  order_code text unique,
  customer_name text not null,
  customer_phone text not null,
  brand_name text,
  deadline text,
  reference_link text,
  drive_link text not null default '',
  brief_notes text,
  service_summary text not null default '',
  whatsapp_message text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal bigint default 0 check (subtotal >= 0),
  discount bigint default 0 check (discount >= 0),
  total bigint default 0 check (total >= 0),
  dp_amount bigint not null default 0 check (dp_amount >= 0),
  status text default 'pending_wa' check (status in ('pending_wa', 'processing', 'done', 'cancelled')),
  status_label text default 'Menunggu DP',
  workflow_stage text not null default 'Menunggu DP' check (workflow_stage in ('Menunggu DP', 'Proses Produksi', 'Revisi', 'Selesai', 'Dibatalkan')),
  created_at timestamptz default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;
create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_workflow_stage on public.orders (workflow_stage);

create or replace function public.prepare_order_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_code is null or btrim(new.order_code) = '' then
    new.order_code := '#AND-' || nextval('public.order_code_seq');
  end if;
  if new.id is null or btrim(new.id) = '' then
    new.id := lower(replace(new.order_code, '#', ''));
  end if;
  if coalesce(new.dp_amount, 0) = 0 and coalesce(new.total, 0) > 0 then
    new.dp_amount := round(new.total * 0.5);
  end if;
  if coalesce(new.drive_link, '') = '' and coalesce(new.reference_link, '') <> '' then
    new.drive_link := new.reference_link;
  elsif coalesce(new.reference_link, '') = '' and coalesce(new.drive_link, '') <> '' then
    new.reference_link := new.drive_link;
  end if;
  if coalesce(new.workflow_stage, '') = '' then
    new.workflow_stage := coalesce(nullif(new.status_label, ''), 'Menunggu DP');
  end if;
  if coalesce(new.status_label, '') = '' then
    new.status_label := new.workflow_stage;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_prepare_defaults on public.orders;
create trigger trg_orders_prepare_defaults
  before insert on public.orders
  for each row execute function public.prepare_order_defaults();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 8. Collaboration Inquiries (Footer Form)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  email text not null,
  whatsapp text not null default '',
  brand_name text not null default '',
  service_needed text not null default 'edit-video',
  service_label text not null default 'Edit Video',
  project_details text not null default '',
  status text not null default 'new' check (status in ('new', 'replied', 'archived')),
  source_page text not null default '/',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.inquiries enable row level security;
create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);
create index if not exists idx_inquiries_status on public.inquiries (status);

drop trigger if exists trg_inquiries_updated_at on public.inquiries;
create trigger trg_inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

grant insert on public.inquiries to anon, authenticated;
grant select, update, delete on public.inquiries to authenticated;

drop policy if exists "inquiries_public_insert" on public.inquiries;
create policy "inquiries_public_insert"
  on public.inquiries for insert to anon, authenticated
  with check (char_length(btrim(first_name)) > 0 and char_length(btrim(email)) > 0);

drop policy if exists "inquiries_admin_select" on public.inquiries;
create policy "inquiries_admin_select"
  on public.inquiries for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "inquiries_admin_update" on public.inquiries;
create policy "inquiries_admin_update"
  on public.inquiries for update to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "inquiries_admin_delete" on public.inquiries;
create policy "inquiries_admin_delete"
  on public.inquiries for delete to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));
