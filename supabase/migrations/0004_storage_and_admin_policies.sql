-- ============================================================================
-- AD HOUSE (African Designs House) — Phase 4 Storage Bucket & Media Policies
-- Run in Supabase Dashboard → SQL Editor AFTER 0001, 0002, and 0003.
--
-- Security guarantees:
--   1. Creates the `product-media` bucket restricted to JPEG, PNG, and WebP
--      images up to 5 MB each.
--   2. Public read access allows published product photos to load on the store.
--   3. Insert, update, and delete are strictly restricted to authenticated
--      store owners verified by public.is_store_owner().
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-media',
  'product-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_media_public_select" on storage.objects;
drop policy if exists "product_media_owner_insert" on storage.objects;
drop policy if exists "product_media_owner_update" on storage.objects;
drop policy if exists "product_media_owner_delete" on storage.objects;

create policy "product_media_public_select"
  on storage.objects for select
  using (bucket_id = 'product-media');

create policy "product_media_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-media'
    and public.is_store_owner()
  );

create policy "product_media_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-media'
    and public.is_store_owner()
  )
  with check (
    bucket_id = 'product-media'
    and public.is_store_owner()
  );

create policy "product_media_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-media'
    and public.is_store_owner()
  );
