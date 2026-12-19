-- ============================================================================
-- AD HOUSE (African Designs House) — Phase 5 Backend Security & Realtime
-- Run in Supabase Dashboard → SQL Editor AFTER 0001, 0002, 0003, and 0004.
--
-- Includes:
--   1. Atomic owner-only RPC `public.transition_order_status()` with row locks
--      to deduct quantity-tracked inventory ONCE on order confirmation and
--      restore it ONCE if a deducted order is later cancelled.
--   2. Supabase Realtime publication on `public.orders` (strictly gated by
--      the existing owner-only RLS policy `orders_owner_all`).
--   3. Idempotent official brand identity seed for `store_settings` and the
--      official `NDAM` collection (zero invented products, prices, or stock).
-- ============================================================================

drop function if exists public.transition_order_status(uuid, text);

create or replace function public.transition_order_status(
  p_order_id uuid,
  p_new_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := lower(btrim(coalesce(p_new_status, '')));
  v_order public.orders%rowtype;
  v_item record;
  v_inv public.inventory%rowtype;
  v_available integer;
  v_stock_adjusted boolean := false;
  v_should_deduct boolean := false;
  v_should_restore boolean := false;
begin
  -- Strict owner verification (defense-in-depth alongside EXECUTE grant)
  if not public.is_store_owner() then
    raise exception 'Owner permissions are required to update order status.'
      using errcode = '42501';
  end if;

  if v_status not in (
    'new',
    'contacted',
    'confirmed',
    'processing',
    'ready_for_collection',
    'delivered',
    'cancelled'
  ) then
    raise exception 'Invalid order status: %', p_new_status
      using errcode = '22023';
  end if;

  -- Lock the order row so concurrent updates cannot double-deduct stock
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.'
      using errcode = 'P0002';
  end if;

  v_should_deduct := (
    v_status in ('confirmed', 'processing', 'ready_for_collection', 'delivered')
    and v_order.stock_deducted = false
  );

  v_should_restore := (
    v_status = 'cancelled'
    and v_order.stock_deducted = true
  );

  -- Deduct quantity-tracked stock atomically on confirmation
  if v_should_deduct then
    for v_item in
      select
        oi.product_id,
        oi.variant_id,
        oi.product_name,
        oi.quantity,
        p.inventory_mode
      from public.order_items oi
      left join public.products p on p.id = oi.product_id
      where oi.order_id = v_order.id
        and oi.product_id is not null
        and p.inventory_mode = 'quantity'
    loop
      select * into v_inv
      from public.inventory
      where product_id = v_item.product_id
        and (
          (v_item.variant_id is not null and variant_id = v_item.variant_id)
          or (v_item.variant_id is null and variant_id is null)
        )
      for update;

      if found then
        v_available := v_inv.quantity_on_hand - v_inv.quantity_reserved;
        if v_available < v_item.quantity then
          raise exception 'Insufficient stock to confirm "%" (available: %, needed: %).',
            v_item.product_name, v_available, v_item.quantity
            using errcode = 'P0001';
        end if;

        update public.inventory
        set quantity_on_hand = quantity_on_hand - v_item.quantity
        where id = v_inv.id;

        v_stock_adjusted := true;
      end if;
    end loop;

    update public.orders
    set
      status = v_status,
      stock_deducted = case when v_stock_adjusted then true else v_order.stock_deducted end
    where id = v_order.id
    returning * into v_order;

  -- Restore quantity-tracked stock atomically when a deducted order is cancelled
  elsif v_should_restore then
    for v_item in
      select
        oi.product_id,
        oi.variant_id,
        oi.quantity,
        p.inventory_mode
      from public.order_items oi
      left join public.products p on p.id = oi.product_id
      where oi.order_id = v_order.id
        and oi.product_id is not null
        and p.inventory_mode = 'quantity'
    loop
      select * into v_inv
      from public.inventory
      where product_id = v_item.product_id
        and (
          (v_item.variant_id is not null and variant_id = v_item.variant_id)
          or (v_item.variant_id is null and variant_id is null)
        )
      for update;

      if found then
        update public.inventory
        set quantity_on_hand = quantity_on_hand + v_item.quantity
        where id = v_inv.id;

        v_stock_adjusted := true;
      end if;
    end loop;

    update public.orders
    set
      status = v_status,
      stock_deducted = false
    where id = v_order.id
    returning * into v_order;

  else
    update public.orders
    set status = v_status
    where id = v_order.id
    returning * into v_order;
  end if;

  return jsonb_build_object(
    'order_id', v_order.id,
    'order_reference', v_order.order_reference,
    'status', v_order.status,
    'stock_deducted', v_order.stock_deducted,
    'stock_adjusted', v_stock_adjusted
  );
end;
$$;

revoke all on function public.transition_order_status(uuid, text) from public;
revoke all on function public.transition_order_status(uuid, text) from anon;
grant execute on function public.transition_order_status(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Enable Supabase Realtime on public.orders (safe if re-run)
-- Note: RLS policies still filter broadcast delivery to authenticated owners.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Idempotent official brand identity seeds (NO invented products/prices/stock)
-- ----------------------------------------------------------------------------
insert into public.store_settings (
  id,
  business_name,
  short_name,
  main_slogan,
  whatsapp_number,
  instagram_handle,
  tiktok_handle,
  primary_market,
  brand_story
)
values (
  1,
  'African Designs House',
  'AD HOUSE',
  'Wear the Vibe.',
  '+220 835000182',
  '@african_designs_house',
  '@african_designs_house',
  'The Gambia',
  E'AD HOUSE is a Gambian-owned fashion and creative production company specialising in garment manufacturing, premium apparel, custom clothing, and professional printing solutions.\n\nWe combine contemporary fashion, African cultural inspiration, and creative innovation to produce quality clothing and customised apparel for individuals, businesses, organisations, and institutions.\n\nFrom concept development and graphic design to garment production and DTF printing, AD HOUSE delivers creative solutions to all.'
)
on conflict (id) do nothing;

insert into public.collections (
  name,
  slug,
  slogan,
  description,
  is_featured,
  is_active
)
values (
  'NDAM',
  'ndam',
  'Wear Your Victory.',
  'AD HOUSE''s own debut fashion collection photographed in The Gambia.',
  true,
  true
)
on conflict (slug) do nothing;
