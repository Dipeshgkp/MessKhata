-- ==============================================================================
-- MessKhata Phase 1 Schema Migration: Tables & Core Relations
-- ==============================================================================

-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 1. PROFILES (Extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  active_role text not null default 'customer' check (active_role in ('owner', 'customer')),
  created_at timestamptz not null default now()
);

-- Trigger to create profile record when a new user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone, active_role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'active_role', 'customer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. MESSES (Multi-tenant isolation root)
create table if not exists public.messes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text unique not null,
  join_code text unique not null,
  address text not null,
  phone text not null,
  upi_id text,
  upi_qr_url text,
  timezone text not null default 'Asia/Kolkata',
  walk_in_mode boolean not null default false,
  allow_pause boolean not null default true,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. MESS_OPEN_DAYS (0=Sunday ... 6=Saturday)
create table if not exists public.mess_open_days (
  mess_id uuid not null references public.messes(id) on delete cascade,
  weekday integer not null check (weekday >= 0 and weekday <= 6),
  is_open boolean not null default true,
  primary key (mess_id, weekday)
);

-- 4. MEAL_SLOTS (Morning, Lunch, Dinner, Custom)
create table if not exists public.meal_slots (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  name text not null,
  start_time time not null,
  end_time time not null,
  cutoff_type text not null check (cutoff_type in ('previous_day_time', 'hours_before')),
  cutoff_time time,
  cutoff_hours integer,
  open_weekdays integer[] not null default '{0,1,2,3,4,5,6}',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- 5. PORTION_TYPES (Half ₹60, Full ₹80, etc. stored as integer paise)
create table if not exists public.portion_types (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  slot_id uuid not null references public.meal_slots(id) on delete cascade,
  name text not null,
  price_paise integer not null check (price_paise > 0),
  is_default boolean not null default false
);

-- 6. PLANS (Pay-per-meal, Weekly, Monthly)
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  type text not null check (type in ('pay_per_meal', 'weekly', 'monthly')),
  name text not null,
  price_paise integer,
  billing_rule jsonb not null default '{}'::jsonb,
  skip_credit_enabled boolean not null default false,
  skip_credit_rule jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

-- 7. MEMBERSHIPS (Customer joins a mess)
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'paused', 'left')),
  plan_id uuid references public.plans(id) on delete set null,
  default_portions jsonb not null default '{}'::jsonb,
  join_note text,
  reject_reason text,
  joined_at timestamptz not null default now(),
  approved_at timestamptz,
  unique (mess_id, customer_id)
);

-- 8. MENUS (Daily dish menu per slot)
create table if not exists public.menus (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  date date not null,
  slot_id uuid not null references public.meal_slots(id) on delete cascade,
  items text[] not null default '{}',
  is_special boolean not null default false,
  special_label text,
  special_price_paise integer,
  note text,
  is_published boolean not null default false,
  unique (mess_id, date, slot_id)
);

-- 9. MEAL_ENTRIES (Individual meal attendance/order logs)
create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  membership_id uuid references public.memberships(id) on delete cascade,
  guest_name text,
  date date not null,
  slot_id uuid not null references public.meal_slots(id) on delete cascade,
  status text not null default 'expected' check (status in ('expected', 'skipped', 'eaten', 'no_show')),
  portion_type_id uuid references public.portion_types(id) on delete set null,
  is_special_opt_in boolean not null default false,
  price_paise_snapshot integer not null default 0,
  source text not null default 'system' check (source in ('customer', 'owner', 'system')),
  override_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. HOLIDAYS (Mess or slot closure dates)
create table if not exists public.holidays (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  date date not null,
  slot_id uuid references public.meal_slots(id) on delete cascade,
  reason text not null
);

-- 11. PAUSES (Customer leaves for holidays / semester break)
create table if not exists public.pauses (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships(id) on delete cascade,
  from_date date not null,
  to_date date not null,
  created_at timestamptz not null default now(),
  check (from_date <= to_date)
);

-- 12. LEDGER_ENTRIES (Double-entry / audit financial khata)
create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete cascade,
  membership_id uuid not null references public.memberships(id) on delete cascade,
  type text not null check (type in ('charge', 'payment', 'credit', 'adjustment')),
  amount_paise integer not null,
  date date not null,
  note text,
  method text not null default 'system' check (method in ('cash', 'upi', 'system', 'other')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 13. NOTIFICATIONS (In-app updates and WhatsApp/SMS delivery logs)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mess_id uuid references public.messes(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
