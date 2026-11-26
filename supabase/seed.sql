-- ==============================================================================
-- MessKhata Phase 1 Seed Data
-- 2 Realistic Indian Messes:
-- 1. Annapurna Tiffin & Mess (Pune) - Pay-per-meal (Half ₹60, Full ₹80, Chicken ₹120)
-- 2. Shiv Shakti Bhojanalay (Kota) - Monthly flat ₹2,800 with Sunday Closed
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- SEED PROFILES & MOCK AUTH USERS
-- ------------------------------------------------------------------------------
-- Note: In Supabase, auth.users entries trigger profile creation.
-- We ensure dummy auth users exist or insert directly into public.profiles for local testing.

insert into public.profiles (id, full_name, phone, active_role)
values
  ('11111111-1111-1111-1111-111111111111', 'Ramesh Patil', '+919822012345', 'owner'),
  ('22222222-2222-2222-2222-222222222222', 'Rahul Sharma', '+919876543210', 'customer'),
  ('33333333-3333-3333-3333-333333333333', 'Amit Verma', '+919765432109', 'customer'),
  ('44444444-4444-4444-4444-444444444444', 'Mahendra Singh Gehlot', '+919414054321', 'owner'),
  ('55555555-5555-5555-5555-555555555555', 'Priya Sen', '+919123456789', 'customer')
on conflict (id) do update set
  full_name = excluded.full_name,
  phone = excluded.phone,
  active_role = excluded.active_role;

-- ------------------------------------------------------------------------------
-- MESS A: Annapurna Tiffin & Mess (Pune)
-- ------------------------------------------------------------------------------
insert into public.messes (
  id, owner_id, name, slug, join_code, address, phone, upi_id, timezone, walk_in_mode, allow_pause, is_published
) values (
  'a1111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'Annapurna Tiffin & Mess',
  'annapurna-tiffin',
  'ANNAP1',
  'Lane 4, Near MIT World Peace University, Kothrud, Pune, Maharashtra 411038',
  '+919822012345',
  'ramesh.patil@okaxis',
  'Asia/Kolkata',
  true,
  true,
  true
) on conflict (id) do nothing;

-- Open all 7 days for Annapurna
insert into public.mess_open_days (mess_id, weekday, is_open)
values
  ('a1111111-1111-1111-1111-111111111111', 0, true),
  ('a1111111-1111-1111-1111-111111111111', 1, true),
  ('a1111111-1111-1111-1111-111111111111', 2, true),
  ('a1111111-1111-1111-1111-111111111111', 3, true),
  ('a1111111-1111-1111-1111-111111111111', 4, true),
  ('a1111111-1111-1111-1111-111111111111', 5, true),
  ('a1111111-1111-1111-1111-111111111111', 6, true)
on conflict (mess_id, weekday) do nothing;

-- Meal Slots for Annapurna (Lunch & Dinner)
insert into public.meal_slots (
  id, mess_id, name, start_time, end_time, cutoff_type, cutoff_time, cutoff_hours, open_weekdays, sort_order, is_active
) values
  ('a1000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', 'Lunch', '12:30:00', '14:30:00', 'hours_before', null, 2, '{0,1,2,3,4,5,6}', 1, true),
  ('a1000000-0000-0000-0000-000000000002', 'a1111111-1111-1111-1111-111111111111', 'Dinner', '19:30:00', '21:30:00', 'hours_before', '17:30:00', 2, '{0,1,2,3,4,5,6}', 2, true)
on conflict (id) do nothing;

-- Portion Types for Annapurna (Half ₹60 = 6000 paise, Full ₹80 = 8000 paise, Chicken ₹120, Paneer ₹110)
insert into public.portion_types (
  id, mess_id, slot_id, name, price_paise, is_default, is_custom
) values
  ('a2000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Half Diet', 6000, false, false),
  ('a2000000-0000-0000-0000-000000000002', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Full Diet', 8000, true, false),
  ('a2000000-0000-0000-0000-000000000003', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000002', 'Half Diet', 6000, false, false),
  ('a2000000-0000-0000-0000-000000000004', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000002', 'Full Diet', 8000, true, false),
  ('a2000000-0000-0000-0000-000000000005', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Chicken Thali', 12000, false, true),
  ('a2000000-0000-0000-0000-000000000006', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000001', 'Paneer Special Thali', 11000, false, true),
  ('a2000000-0000-0000-0000-000000000007', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000002', 'Chicken Thali', 12000, false, true),
  ('a2000000-0000-0000-0000-000000000008', 'a1111111-1111-1111-1111-111111111111', 'a1000000-0000-0000-0000-000000000002', 'Paneer Special Thali', 11000, false, true)
on conflict (id) do nothing;

-- Plans for Annapurna (Pay-Per-Meal)
insert into public.plans (
  id, mess_id, type, name, price_paise, billing_rule, skip_credit_enabled, skip_credit_rule, is_active
) values (
  'a3000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111',
  'pay_per_meal',
  'Pay As You Eat (Per Meal)',
  null,
  '{"basis": "actual_consumed", "invoice_frequency": "monthly"}'::jsonb,
  true,
  '{"credit_on_skip": true, "refund_pct": 100}'::jsonb,
  true
) on conflict (id) do nothing;

-- Memberships for Annapurna: Rahul (Approved), Amit (Pending)
insert into public.memberships (
  id, mess_id, customer_id, status, plan_id, default_portions, join_note, joined_at, approved_at
) values
  (
    'a4000000-0000-0000-0000-000000000001',
    'a1111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'approved',
    'a3000000-0000-0000-0000-000000000001',
    '{"lunch": "FULL", "dinner": "FULL"}'::jsonb,
    'Hostel Room 304, MIT campus',
    now() - interval '30 days',
    now() - interval '29 days'
  ),
  (
    'a4000000-0000-0000-0000-000000000002',
    'a1111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    'pending',
    'a3000000-0000-0000-0000-000000000001',
    '{"lunch": "HALF", "dinner": "FULL"}'::jsonb,
    'New admission at MIT-WPU Mech Dept',
    now() - interval '1 hour',
    null
  )
on conflict (id) do nothing;

-- Menu for Annapurna: Chicken Special Dinner (₹120 = 12000 paise)
insert into public.menus (
  id, mess_id, date, slot_id, items, is_special, special_label, special_price_paise, note, is_published
) values (
  'a5000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111',
  current_date,
  'a1000000-0000-0000-0000-000000000002',
  array['Kolhapuri Chicken Curry', 'Paneer Butter Masala (Veg option)', '3 Butter Rotis', 'Jeera Rice', 'Gulab Jamun'],
  true,
  'Wednesday Non-Veg Feast: Kolhapuri Chicken Thali',
  12000,
  'Unlimited steamed rice and hot tawa rotis',
  true
) on conflict (id) do nothing;

-- Meal Entry for Rahul: Eaten & Skipped entries
insert into public.meal_entries (
  id, mess_id, membership_id, date, slot_id, status, portion_type_id, is_special_opt_in, price_paise_snapshot, source, created_at
) values
  (
    'a6000000-0000-0000-0000-000000000001',
    'a1111111-1111-1111-1111-111111111111',
    'a4000000-0000-0000-0000-000000000001',
    current_date,
    'a1000000-0000-0000-0000-000000000002',
    'expected',
    'a2000000-0000-0000-0000-000000000004',
    true,
    12000,
    'customer',
    now()
  )
on conflict (id) do nothing;

-- Ledger entry for Rahul
insert into public.ledger_entries (
  id, mess_id, membership_id, type, amount_paise, date, note, method, created_by
) values (
  'a7000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111',
  'a4000000-0000-0000-0000-000000000001',
  'payment',
  200000, -- ₹2,000 advance
  current_date - 15,
  'Advance paid via PhonePe UPI',
  'upi',
  '11111111-1111-1111-1111-111111111111'
) on conflict (id) do nothing;


-- ------------------------------------------------------------------------------
-- MESS B: Shiv Shakti Bhojanalay (Kota) - Sunday Closed, Monthly ₹2,800
-- ------------------------------------------------------------------------------
insert into public.messes (
  id, owner_id, name, slug, join_code, address, phone, upi_id, timezone, walk_in_mode, allow_pause, is_published
) values (
  'b1111111-1111-1111-1111-111111111111',
  '44444444-4444-4444-4444-444444444444',
  'Shiv Shakti Bhojanalay',
  'shiv-shakti-bhojanalay',
  'SHIV09',
  'Plot 42, Opposite Allen Samyak, Landmark City, Kunhari, Kota, Rajasthan 324008',
  '+919414054321',
  'shivshakti.kota@paytm',
  'Asia/Kolkata',
  false,
  true,
  true
) on conflict (id) do nothing;

-- Shiv Shakti Open Days: Sunday (0) CLOSED, Monday to Saturday (1..6) OPEN
insert into public.mess_open_days (mess_id, weekday, is_open)
values
  ('b1111111-1111-1111-1111-111111111111', 0, false), -- Sunday CLOSED
  ('b1111111-1111-1111-1111-111111111111', 1, true),
  ('b1111111-1111-1111-1111-111111111111', 2, true),
  ('b1111111-1111-1111-1111-111111111111', 3, true),
  ('b1111111-1111-1111-1111-111111111111', 4, true),
  ('b1111111-1111-1111-1111-111111111111', 5, true),
  ('b1111111-1111-1111-1111-111111111111', 6, true)
on conflict (mess_id, weekday) do nothing;

-- Slots for Shiv Shakti (Lunch & Dinner)
insert into public.meal_slots (
  id, mess_id, name, start_time, end_time, cutoff_type, cutoff_time, cutoff_hours, open_weekdays, sort_order, is_active
) values
  ('b1000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'Lunch', '11:30:00', '14:00:00', 'hours_before', '10:00:00', 2, '{1,2,3,4,5,6}', 1, true),
  ('b1000000-0000-0000-0000-000000000002', 'b1111111-1111-1111-1111-111111111111', 'Dinner', '19:00:00', '21:30:00', 'hours_before', '17:30:00', 2, '{1,2,3,4,5,6}', 2, true)
on conflict (id) do nothing;

-- Portion Types for Shiv Shakti (Standard Thali ₹70 = 7000 paise)
insert into public.portion_types (
  id, mess_id, slot_id, name, price_paise, is_default
) values
  ('b2000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000001', 'Standard Thali', 7000, true),
  ('b2000000-0000-0000-0000-000000000002', 'b1111111-1111-1111-1111-111111111111', 'b1000000-0000-0000-0000-000000000002', 'Standard Thali', 7000, true)
on conflict (id) do nothing;

-- Plan for Shiv Shakti (Monthly Flat ₹2,800 = 280000 paise)
insert into public.plans (
  id, mess_id, type, name, price_paise, billing_rule, skip_credit_enabled, skip_credit_rule, is_active
) values (
  'b3000000-0000-0000-0000-000000000001',
  'b1111111-1111-1111-1111-111111111111',
  'monthly',
  'Monthly Flat Package (Sunday Holiday)',
  280000, -- ₹2,800
  '{"basis": "flat_monthly", "advance_required": true}'::jsonb,
  true,
  '{"credit_per_skip_paise": 4000, "max_skips_credited_per_month": 6}'::jsonb,
  true
) on conflict (id) do nothing;

-- Membership for Shiv Shakti: Priya Sen (Approved)
insert into public.memberships (
  id, mess_id, customer_id, status, plan_id, default_portions, join_note, joined_at, approved_at
) values (
  'b4000000-0000-0000-0000-000000000001',
  'b1111111-1111-1111-1111-111111111111',
  '55555555-5555-5555-5555-555555555555',
  'approved',
  'b3000000-0000-0000-0000-000000000001',
  '{"lunch": "FULL", "dinner": "FULL"}'::jsonb,
  'Hostel: Allen Landmark Tower 2',
  now() - interval '45 days',
  now() - interval '44 days'
) on conflict (id) do nothing;

-- Sunday Holiday entry for Shiv Shakti
insert into public.holidays (
  id, mess_id, date, slot_id, reason
) values (
  'b5000000-0000-0000-0000-000000000001',
  'b1111111-1111-1111-1111-111111111111',
  current_date + (7 - extract(dow from current_date)::int),
  null,
  'Weekly Sunday Kitchen Cleaning & Holiday'
) on conflict (id) do nothing;
