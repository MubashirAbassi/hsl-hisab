-- ============================================================
-- HSL Hisab - database setup
-- Paste this WHOLE file into Supabase > SQL Editor > Run.
-- It is safe to run more than once.
-- ============================================================

-- 1. Tables ---------------------------------------------------
create table if not exists public.expense_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_records (
  id                uuid primary key default gen_random_uuid(),
  date              date not null unique,
  total_sale        numeric not null default 0 check (total_sale >= 0),
  expense_amount    numeric not null default 0 check (expense_amount >= 0),
  mubusher_transfer numeric not null default 0 check (mubusher_transfer >= 0),
  transfer_method   text,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists public.expense_items (
  id            uuid primary key default gen_random_uuid(),
  month         text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  category_id   uuid references public.expense_categories(id) on delete set null,
  category_name text not null,
  amount        numeric not null default 0 check (amount >= 0),
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists expense_items_month_idx on public.expense_items (month);

-- Merged days: one record can cover several days (e.g. 15-16 Dec).
-- "date" is the first day, "end_date" the last day (empty for a normal single day).
alter table public.daily_records add column if not exists end_date date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'daily_records_end_after_start') then
    alter table public.daily_records
      add constraint daily_records_end_after_start check (end_date is null or end_date >= date);
  end if;
  -- two records may never cover the same day
  if not exists (select 1 from pg_constraint where conname = 'daily_records_no_overlap') then
    alter table public.daily_records
      add constraint daily_records_no_overlap
      exclude using gist (daterange(date, coalesce(end_date, date), '[]') with &&);
  end if;
end $$;

-- Month closing: one row per closed month, holding its final figures.
create table if not exists public.month_closings (
  month            text primary key check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  closed_at        timestamptz not null default now(),
  total_sales      numeric not null default 0,
  daily_expenses   numeric not null default 0,
  monthly_expenses numeric not null default 0,
  net_remaining    numeric not null default 0,
  each_share       numeric not null default 0,
  mubusher_sent    numeric not null default 0,
  hassan_due       numeric not null default 0,
  mubusher_due     numeric not null default 0,
  days_count       integer not null default 0,
  bank_opening     numeric not null default 0,
  bank_closing     numeric not null default 0,
  breakdown        jsonb not null default '[]'::jsonb
);

-- 2. Permissions (required - without these you get "permission denied") --
alter table public.month_closings add column if not exists bank_opening numeric not null default 0;
alter table public.month_closings add column if not exists bank_closing numeric not null default 0;

alter table public.daily_records add column if not exists transfer_proof text;
alter table public.expense_items  add column if not exists receipt text;

-- Club renovation expenditure
create table if not exists public.renovation_items (
  id         uuid primary key default gen_random_uuid(),
  date       date not null default current_date,
  title      text not null,
  cost       numeric not null check (cost >= 0),
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Phones that receive change notifications
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid default auth.uid(),
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  name       text,
  created_at timestamptz not null default now()
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.expense_categories to authenticated;
grant select, insert, update, delete on public.daily_records      to authenticated;
grant select, insert, update, delete on public.expense_items      to authenticated;
grant select, insert, update, delete on public.month_closings     to authenticated;
grant select, insert, update, delete on public.renovation_items   to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- 3. Row Level Security: only logged-in users can read or write ---
alter table public.expense_categories enable row level security;
alter table public.daily_records      enable row level security;
alter table public.expense_items      enable row level security;
alter table public.month_closings     enable row level security;
alter table public.renovation_items   enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "auth_only" on public.expense_categories;
drop policy if exists "auth_only" on public.daily_records;
drop policy if exists "auth_only" on public.expense_items;
drop policy if exists "auth_only" on public.month_closings;
drop policy if exists "auth_only" on public.renovation_items;
drop policy if exists "auth_only" on public.push_subscriptions;

create policy "auth_only" on public.expense_categories
  for all to authenticated using (true) with check (true);
create policy "auth_only" on public.daily_records
  for all to authenticated using (true) with check (true);
create policy "auth_only" on public.expense_items
  for all to authenticated using (true) with check (true);
create policy "auth_only" on public.month_closings
  for all to authenticated using (true) with check (true);
create policy "auth_only" on public.renovation_items
  for all to authenticated using (true) with check (true);
create policy "auth_only" on public.push_subscriptions
  for all to authenticated using (true) with check (true);

-- Private storage for optional screenshots / receipts ---------------
do $$
begin
  if to_regclass('storage.objects') is not null then
    insert into storage.buckets (id, name, public)
    values ('proofs', 'proofs', false)
    on conflict (id) do nothing;
    execute 'drop policy if exists "proofs_auth_all" on storage.objects';
    execute 'create policy "proofs_auth_all" on storage.objects for all to authenticated
             using (bucket_id = ''proofs'') with check (bucket_id = ''proofs'')';
  end if;
end $$;

-- 4. Starter categories (only if the table is empty) ---------------
insert into public.expense_categories (name)
select n from (values
  ('Club Rent'), ('Electricity Bill'), ('Internet'),
  ('Waleed Salary'), ('Ibrahim Salary')
) as v(n)
where not exists (select 1 from public.expense_categories);
