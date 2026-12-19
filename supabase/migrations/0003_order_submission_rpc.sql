-- ============================================================================
-- AD HOUSE (African Designs House) — Phase 3 Secure Website Order Submission
-- Run in Supabase Dashboard → SQL Editor AFTER 0001 and 0002 migrations.
--
-- Security guarantees:
--   1. Public (anon) callers NEVER receive direct INSERT/SELECT privileges on
--      customers, orders, order_items, or inventory tables.
--   2. Runs as SECURITY DEFINER with fixed search_path = public inside one
--      atomic PostgreSQL transaction.
--   3. Re-reads authoritative product names, variant options, pricing_type,
--      unit_price, currency, and availability directly from the database.
--      Client-supplied prices, names, statuses, or totals are never accepted.
--   4. Supports idempotency keys so retries/double-clicks return the existing
--      order confirmation instead of creating duplicate orders.
--   5. Returns ONLY a minimal confirmation payload for the newly created order.
-- ============================================================================

-- Add optional idempotency key for duplicate-submission protection
alter table public.orders
  add column if not exists idempotency_key text;

create unique index if not exists idx_orders_idempotency_key
  on public.orders (idempotency_key)
  where idempotency_key is not null;

-- Drop old signature if re-running during development
drop function if exists public.submit_website_order(text, text, text, text, text, jsonb, text);

create or replace function public.submit_website_order(
  p_customer_name text,
  p_customer_phone text,
  p_fulfillment_method text,
  p_delivery_address text,
  p_customer_notes text,
  p_items jsonb,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_method text := lower(btrim(coalesce(p_fulfillment_method, '')));
  v_address text := nullif(btrim(coalesce(p_delivery_address, '')), '');
  v_notes text := nullif(btrim(coalesce(p_customer_notes, '')), '');
  v_idem_key text := nullif(btrim(coalesce(p_idempotency_key, '')), '');

  v_existing public.orders%rowtype;
  v_existing_count integer := 0;

  v_customer_id uuid;
  v_order_id uuid;
  v_order_ref text;
  v_currency text := null;
  v_subtotal numeric(12, 2) := 0;
  v_has_fixed_item boolean := false;
  v_requires_quotation boolean := false;
  v_item_count integer := 0;
  v_item_rows jsonb := '[]'::jsonb;
  v_seen_lines text[] := array[]::text[];
  v_line_key text;

  v_item jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_inv public.inventory%rowtype;
  v_available_qty integer;
  v_unit_price numeric(12, 2);
  v_line_total numeric(12, 2);
  v_selected_size text;
  v_selected_color text;
  v_ref_suffix text;
  v_created_at timestamptz;
  v_phone_digits text;
begin
  -- --------------------------------------------------------------------------
  -- 1. Idempotency check (must run early so retries succeed cleanly)
  -- --------------------------------------------------------------------------
  if v_idem_key is not null then
    if length(v_idem_key) < 12 or length(v_idem_key) > 128 then
      raise exception 'Invalid idempotency key.' using errcode = '22023';
    end if;

    select * into v_existing
    from public.orders
    where idempotency_key = v_idem_key
    limit 1;

    if found then
      select coalesce(sum(quantity), 0) into v_existing_count
      from public.order_items
      where order_id = v_existing.id;

      return jsonb_build_object(
        'order_reference', v_existing.order_reference,
        'status', v_existing.status,
        'channel', v_existing.channel,
        'fulfillment_method', v_existing.fulfillment_method,
        'currency', v_existing.currency,
        'subtotal_amount', v_existing.subtotal_amount,
        'requires_quotation', v_existing.requires_quotation,
        'item_count', v_existing_count,
        'created_at', v_existing.created_at,
        'duplicate', true
      );
    end if;
  end if;

  -- --------------------------------------------------------------------------
  -- 2. Input validation
  -- --------------------------------------------------------------------------
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Please provide a full name between 2 and 120 characters.' using errcode = '22023';
  end if;

  v_phone_digits := regexp_replace(v_phone, '[^0-9]', '', 'g');
  if length(v_phone_digits) < 7 or length(v_phone_digits) > 18 or length(v_phone) > 32 then
    raise exception 'Please provide a valid phone or WhatsApp number.' using errcode = '22023';
  end if;

  if v_method not in ('delivery', 'collection') then
    raise exception 'Fulfillment method must be delivery or collection.' using errcode = '22023';
  end if;

  if v_method = 'delivery' and (v_address is null or length(v_address) < 5) then
    raise exception 'Please provide a delivery address or landmark for delivery orders.' using errcode = '22023';
  end if;

  if v_address is not null and length(v_address) > 400 then
    raise exception 'Delivery address is too long (maximum 400 characters).' using errcode = '22023';
  end if;

  if v_notes is not null and length(v_notes) > 1000 then
    raise exception 'Order notes are too long (maximum 1000 characters).' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be provided as a list.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Your order bag is empty.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) > 40 then
    raise exception 'A single website order cannot exceed 40 line items.' using errcode = '22023';
  end if;

  -- --------------------------------------------------------------------------
  -- 3. Authoritative line-item validation & server-side price calculation
  -- --------------------------------------------------------------------------
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Invalid line item format.' using errcode = '22023';
    end if;

    begin
      v_product_id := (v_item ->> 'product_id')::uuid;
    exception when others then
      raise exception 'Invalid product identifier in bag.' using errcode = '22023';
    end;

    if v_product_id is null then
      raise exception 'Each bag item must include a valid product identifier.' using errcode = '22023';
    end if;

    if nullif(btrim(coalesce(v_item ->> 'variant_id', '')), '') is not null then
      begin
        v_variant_id := (v_item ->> 'variant_id')::uuid;
      exception when others then
        raise exception 'Invalid variant identifier in bag.' using errcode = '22023';
      end;
    else
      v_variant_id := null;
    end if;

    begin
      v_quantity := (v_item ->> 'quantity')::integer;
    exception when others then
      raise exception 'Item quantity must be a whole number.' using errcode = '22023';
    end;

    if v_quantity is null or v_quantity < 1 or v_quantity > 99 then
      raise exception 'Each item quantity must be between 1 and 99.' using errcode = '22023';
    end if;

    v_line_key := v_product_id::text || '::' || coalesce(v_variant_id::text, 'base');
    if v_line_key = any(v_seen_lines) then
      raise exception 'Duplicate item detected in bag. Please combine quantities into one line item.' using errcode = '22023';
    end if;
    v_seen_lines := array_append(v_seen_lines, v_line_key);

    -- Fetch published product
    select * into v_product
    from public.products
    where id = v_product_id
      and is_published = true;

    if not found then
      raise exception 'One or more items in your bag are no longer published.' using errcode = 'P0002';
    end if;

    -- Enforce single currency per order
    if v_currency is null then
      v_currency := v_product.currency;
    elsif v_currency <> v_product.currency then
      raise exception 'Mixed currencies in one order are not supported. Please order separately.' using errcode = '22023';
    end if;

    -- Verify variant if provided
    v_selected_size := null;
    v_selected_color := null;
    v_unit_price := null;
    v_line_total := null;

    if v_variant_id is not null then
      select * into v_variant
      from public.product_variants
      where id = v_variant_id
        and product_id = v_product.id;

      if not found then
        raise exception 'A selected option for "%" is no longer available.', v_product.name using errcode = 'P0002';
      end if;

      if not v_variant.is_available then
        raise exception 'The selected option for "%" is currently unavailable.', v_product.name using errcode = 'P0001';
      end if;

      v_selected_size := v_variant.size;
      v_selected_color := v_variant.color;
    else
      -- If product has active variants, require selecting one unless owner intentionally omits variants
      if exists (
        select 1 from public.product_variants
        where product_id = v_product.id
      ) then
        raise exception 'Please select an available size or colour for "%".', v_product.name using errcode = '22023';
      end if;
    end if;

    -- Verify availability & inventory mode
    if v_product.inventory_mode = 'manual' then
      if not v_product.manual_available then
        raise exception '"%" is currently unavailable.', v_product.name using errcode = 'P0001';
      end if;
    else
      -- Quantity mode: lock matching inventory row if present to prevent race oversells
      select * into v_inv
      from public.inventory
      where product_id = v_product.id
        and (
          (v_variant_id is not null and variant_id = v_variant_id)
          or (v_variant_id is null and variant_id is null)
        )
      for update;

      if found then
        v_available_qty := v_inv.quantity_on_hand - v_inv.quantity_reserved;
        if v_available_qty < v_quantity then
          raise exception 'Insufficient stock available for "%". Please lower the quantity or message us on WhatsApp.', v_product.name using errcode = 'P0001';
        end if;
      elsif not v_product.manual_available then
        raise exception '"%" is currently unavailable.', v_product.name using errcode = 'P0001';
      end if;
    end if;

    -- Server-authoritative pricing
    if v_product.pricing_type = 'fixed' then
      if v_variant_id is not null and v_variant.price_override is not null then
        v_unit_price := v_variant.price_override;
      else
        v_unit_price := v_product.base_price;
      end if;

      if v_unit_price is null or v_unit_price < 0 then
        v_requires_quotation := true;
        v_unit_price := null;
        v_line_total := null;
      else
        v_has_fixed_item := true;
        v_line_total := round(v_unit_price * v_quantity, 2);
        v_subtotal := v_subtotal + v_line_total;
      end if;
    else
      v_requires_quotation := true;
      v_unit_price := null;
      v_line_total := null;
    end if;

    v_item_count := v_item_count + v_quantity;

    v_item_rows := v_item_rows || jsonb_build_object(
      'product_id', v_product.id,
      'variant_id', v_variant_id,
      'product_name', v_product.name,
      'selected_size', v_selected_size,
      'selected_color', v_selected_color,
      'quantity', v_quantity,
      'pricing_type', v_product.pricing_type,
      'unit_price', v_unit_price,
      'line_total', v_line_total
    );
  end loop;

  -- --------------------------------------------------------------------------
  -- 4. Upsert customer record (privacy-safe: internal to transaction only)
  -- --------------------------------------------------------------------------
  select id into v_customer_id
  from public.customers
  where phone_whatsapp = v_phone
  order by created_at desc
  limit 1;

  if v_customer_id is null then
    insert into public.customers (full_name, phone_whatsapp, delivery_address)
    values (v_name, v_phone, v_address)
    returning id into v_customer_id;
  else
    update public.customers
    set
      full_name = v_name,
      delivery_address = coalesce(v_address, delivery_address)
    where id = v_customer_id;
  end if;

  -- --------------------------------------------------------------------------
  -- 5. Generate unique readable order reference (e.g. ADH-20261218-8F2K9Q)
  -- --------------------------------------------------------------------------
  loop
    v_ref_suffix := upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
    v_order_ref := 'ADH-' || to_char(now(), 'YYYYMMDD') || '-' || v_ref_suffix;
    exit when not exists (select 1 from public.orders where order_reference = v_order_ref);
  end loop;

  -- --------------------------------------------------------------------------
  -- 6. Insert order & authoritative order_items atomically
  -- --------------------------------------------------------------------------
  insert into public.orders (
    order_reference,
    customer_id,
    customer_name,
    customer_phone,
    delivery_address,
    fulfillment_method,
    customer_notes,
    channel,
    status,
    currency,
    subtotal_amount,
    requires_quotation,
    stock_deducted,
    idempotency_key
  )
  values (
    v_order_ref,
    v_customer_id,
    v_name,
    v_phone,
    case when v_method = 'delivery' then v_address else null end,
    v_method,
    v_notes,
    'website',
    'new',
    coalesce(v_currency, 'GMD'),
    case when v_has_fixed_item then round(v_subtotal, 2) else null end,
    v_requires_quotation,
    false,
    v_idem_key
  )
  returning id, created_at into v_order_id, v_created_at;

  insert into public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name,
    selected_size,
    selected_color,
    quantity,
    pricing_type,
    unit_price,
    line_total
  )
  select
    v_order_id,
    (elem ->> 'product_id')::uuid,
    nullif(elem ->> 'variant_id', '')::uuid,
    elem ->> 'product_name',
    nullif(elem ->> 'selected_size', ''),
    nullif(elem ->> 'selected_color', ''),
    (elem ->> 'quantity')::integer,
    elem ->> 'pricing_type',
    case when elem ->> 'unit_price' is not null then (elem ->> 'unit_price')::numeric(12, 2) else null end,
    case when elem ->> 'line_total' is not null then (elem ->> 'line_total')::numeric(12, 2) else null end
  from jsonb_array_elements(v_item_rows) as elem;

  return jsonb_build_object(
    'order_reference', v_order_ref,
    'status', 'new',
    'channel', 'website',
    'fulfillment_method', v_method,
    'currency', coalesce(v_currency, 'GMD'),
    'subtotal_amount', case when v_has_fixed_item then round(v_subtotal, 2) else null end,
    'requires_quotation', v_requires_quotation,
    'item_count', v_item_count,
    'created_at', v_created_at,
    'duplicate', false
  );
end;
$$;

-- Least-privilege execution grant: public shoppers may submit orders ONLY
-- through this validated function without gaining table access.
revoke all on function public.submit_website_order(text, text, text, text, text, jsonb, text) from public;
grant execute on function public.submit_website_order(text, text, text, text, text, jsonb, text) to anon, authenticated;
