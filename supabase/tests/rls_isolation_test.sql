-- ==============================================================================
-- MessKhata Automated RLS Isolation & Security Test Suite
-- Can be executed via `psql` or `supabase test db`
-- ==============================================================================

begin;

-- Helper assertion procedure
create or replace procedure assert_equals(expected anyelement, actual anyelement, message text) as $$
begin
  if expected is distinct from actual then
    raise exception 'TEST FAILED: % (Expected: %, Got: %)', message, expected, actual;
  else
    raise notice 'PASS: %', message;
  end if;
end;
$$ language plpgsql;

-- ------------------------------------------------------------------------------
-- TEST 1: Unauthenticated Public Lookup
-- ------------------------------------------------------------------------------
-- Set role to anonymous
set local role anon;
set local request.jwt.claim.sub = '';

do $$
declare
  public_messes_count int;
  secret_ledger_count int;
begin
  -- Public can see published mess by code
  select count(*) into public_messes_count
  from public.messes
  where join_code = 'ANNAP1' and is_published = true;
  
  call assert_equals(1, public_messes_count, 'Unauthenticated user can find published mess by join code');

  -- Public cannot see private financial ledger entries
  select count(*) into secret_ledger_count from public.ledger_entries;
  call assert_equals(0, secret_ledger_count, 'Unauthenticated user cannot read any financial ledger entries');
end $$;

-- ------------------------------------------------------------------------------
-- TEST 2: Owner Isolation (Owner A vs Mess B)
-- ------------------------------------------------------------------------------
-- Impersonate Owner A (Ramesh Patil)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  owner_a_messes int;
  owner_a_see_mess_b int;
  owner_a_ledger_count int;
begin
  -- Owner A sees his own mess
  select count(*) into owner_a_messes
  from public.messes
  where owner_id = '11111111-1111-1111-1111-111111111111';
  call assert_equals(1, owner_a_messes, 'Owner A can access own mess');

  -- Owner A cannot manage Mess B ledger entries
  select count(*) into owner_a_ledger_count
  from public.ledger_entries
  where mess_id = 'b1111111-1111-1111-1111-111111111111';
  call assert_equals(0, owner_a_ledger_count, 'Owner A cannot read financial ledger of Mess B');
end $$;

-- ------------------------------------------------------------------------------
-- TEST 3: Approved Customer Isolation (Rahul vs Priya's data)
-- ------------------------------------------------------------------------------
-- Impersonate Rahul (Approved Customer of Mess A)
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

do $$
declare
  my_membership_count int;
  other_membership_count int;
  my_ledger_count int;
begin
  -- Rahul can see his own membership in Mess A
  select count(*) into my_membership_count
  from public.memberships
  where customer_id = '22222222-2222-2222-2222-222222222222';
  call assert_equals(1, my_membership_count, 'Customer can read own membership');

  -- Rahul CANNOT see Priya's membership in Mess B or Amit's membership in Mess A
  select count(*) into other_membership_count
  from public.memberships
  where customer_id = '55555555-5555-5555-5555-555555555555';
  call assert_equals(0, other_membership_count, 'Customer cannot see other customers memberships');

  -- Rahul can see his own ledger entry
  select count(*) into my_ledger_count
  from public.ledger_entries
  where membership_id = 'a4000000-0000-0000-0000-000000000001';
  call assert_equals(1, my_ledger_count, 'Customer can see own ledger entries');
end $$;

-- ------------------------------------------------------------------------------
-- TEST 4: Pending Customer Restrictions (Amit)
-- ------------------------------------------------------------------------------
-- Impersonate Amit (Pending Customer of Mess A)
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

do $$
declare
  pending_membership_status text;
  pending_kitchen_meals_count int;
begin
  -- Amit can see his own pending status
  select status into pending_membership_status
  from public.memberships
  where customer_id = '33333333-3333-3333-3333-333333333333';
  call assert_equals('pending', pending_membership_status, 'Pending customer sees pending status');

  -- Amit CANNOT see kitchen meal entries of other students
  select count(*) into pending_kitchen_meals_count
  from public.meal_entries;
  call assert_equals(0, pending_kitchen_meals_count, 'Pending customer cannot see kitchen meal entries');
end $$;

rollback; -- Clean rollback so test leaves no side-effects
