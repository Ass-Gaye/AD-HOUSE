-- ============================================================================
-- AD HOUSE — Least-Privilege PostgreSQL Grants for anon & authenticated Roles
-- Pair with RLS policies defined in 0001_initial_schema.sql
-- ============================================================================

-- Schema usage
grant usage on schema public to anon, authenticated;

-- Revoke broad defaults on private tables from anon (defense-in-depth)
revoke all on table public.profiles from anon;
revoke all on table public.inventory from anon;
revoke all on table public.customers from anon;
revoke all on table public.orders from anon;
revoke all on table public.order_items from anon;

-- Public catalogue: read-only for anon (RLS further restricts to published/active rows)
grant select on table public.categories to anon;
grant select on table public.collections to anon;
grant select on table public.products to anon;
grant select on table public.product_images to anon;
grant select on table public.product_variants to anon;
grant select on table public.store_settings to anon;

-- Authenticated users: RLS enforces owner-only writes via public.is_store_owner()
grant select on table public.profiles to authenticated;
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.collections to authenticated;
grant select, insert, update, delete on table public.products to authenticated;
grant select, insert, update, delete on table public.product_images to authenticated;
grant select, insert, update, delete on table public.product_variants to authenticated;
grant select, insert, update, delete on table public.inventory to authenticated;
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.orders to authenticated;
grant select, insert, update, delete on table public.order_items to authenticated;
grant select, insert, update, delete on table public.store_settings to authenticated;

-- Allow RLS helper function execution
grant execute on function public.is_store_owner() to anon, authenticated;
