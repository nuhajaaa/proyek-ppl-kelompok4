-- ============================================================================
-- ANINDITA Creative Studio (Rev) - Reproducible Initial Seed Data
-- ============================================================================
-- Already applied to Supabase project xcnhaxqlfxvmtbirmxvj via migration
-- `anindita_rev_seed_initial_data`. Included here for local reference & portability.

insert into public.admin_users (user_id, email, display_name, role_title)
select id, email, 'Nadia Putri', 'Studio Manager'
from auth.users
where email = 'aninditaspace05@gmail.com'
on conflict (user_id) do nothing;
