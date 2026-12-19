# AD HOUSE — Supabase Setup Guide (Phase 1)

This project prepares a real Supabase PostgreSQL integration without hardcoding credentials or simulating database connections.

## 1. Required Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `VITE_SUPABASE_URL` — Project URL from **Supabase Dashboard → Project Settings → API**
- `VITE_SUPABASE_ANON_KEY` — Public anon / publishable key from the same screen

Never commit `.env.local` and never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or with a `VITE_` prefix.

## 2. Database Migrations

Execute these SQL migrations in order via **Supabase Dashboard → SQL Editor** or Supabase CLI (`supabase db push`):

1. `supabase/migrations/0001_initial_schema.sql` — tables, indexes, triggers, RLS policies
2. `supabase/migrations/0002_grants_and_permissions.sql` — least-privilege table grants
3. `supabase/migrations/0003_order_submission_rpc.sql` — atomic server-validated website order RPC (`submit_website_order`) with idempotency protection
4. `supabase/migrations/0004_storage_and_admin_policies.sql` — `product-media` Storage bucket with MIME/size limits and owner-only write policies
5. `supabase/migrations/0005_realtime_and_inventory_transactions.sql` — atomic order status & stock deduction RPC (`transition_order_status`), Realtime publication on `public.orders`, and idempotent official `store_settings` / `NDAM` collection seed

## 3. Owner Account Provisioning (No Public Admin Signup)

1. In **Supabase Dashboard → Authentication → Settings**, disable public sign-ups if not needed.
2. Manually create the business owner user in **Authentication → Users**.
3. Promote that specific user UID to `owner` in the SQL Editor:

```sql
insert into public.profiles (id, email, full_name, role)
values ('YOUR_OWNER_AUTH_UID', 'owner@yourdomain.com', 'Store Owner', 'owner')
on conflict (id) do update set role = 'owner';
```

All admin mutations (`products`, `categories`, `collections`, `inventory`, `orders`, `store_settings`) verify `public.is_store_owner()` through PostgreSQL Row Level Security.

## 4. Storage Bucket

Migration `0004_storage_and_admin_policies.sql` provisions `product-media` (JPEG/PNG/WebP, 5 MB limit) with public read access and owner-only insert/update/delete policies.

## 5. Realtime & Transaction-Safe Inventory

Migration `0005_realtime_and_inventory_transactions.sql` enables:
- Atomic inventory deduction once on order confirmation and automatic restoration once if a deducted order is cancelled (`public.transition_order_status`).
- Supabase Realtime publication on `public.orders` restricted by RLS to authenticated `owner` sessions.

## 6. Deployment (Vercel)

`vercel.json` is pre-configured for SPA client-side routing. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Vercel Project Settings → Environment Variables**.
