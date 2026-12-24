-- Run this SQL in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  price integer not null check (price > 0),
  image_url text,
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  city text not null,
  state text not null,
  pincode text not null,
  total_amount integer not null check (total_amount > 0),
  status text not null default 'pending_payment',
  razorpay_order_id text unique,
  razorpay_payment_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  book_id uuid references public.books(id),
  title_snapshot text not null,
  unit_price integer not null,
  quantity integer not null check (quantity > 0)
);

alter table public.books enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Public can see active books only.
create policy "Anyone can view active books" on public.books
for select using (active = true);

-- Authenticated admins can manage the catalogue and read orders.
-- Create your own admin user in Supabase Authentication. Do not expose admin credentials.
create policy "Authenticated users manage books" on public.books
for all to authenticated using (true) with check (true);
create policy "Authenticated users read orders" on public.orders
for select to authenticated using (true);
create policy "Authenticated users read order items" on public.order_items
for select to authenticated using (true);

-- No public client inserts/updates on orders. Edge Functions use service role securely.
