-- ==============================================================================
-- MessKhata Phase 1 Migration: Performance Indexes & Helper Functions
-- ==============================================================================

-- 1. COMPOSITE & PERFORMANCE INDEXES
-- Critical composite index for kitchen headcount queries: (mess_id, date, slot_id)
create index if not exists idx_meal_entries_mess_date_slot 
  on public.meal_entries (mess_id, date, slot_id);

create index if not exists idx_menus_mess_date_slot 
  on public.menus (mess_id, date, slot_id);

-- Critical composite index for student passbook/ledger: (membership_id, date)
create index if not exists idx_meal_entries_membership_date 
  on public.meal_entries (membership_id, date);

create index if not exists idx_ledger_entries_membership_date 
  on public.ledger_entries (membership_id, date);

create index if not exists idx_pauses_membership_dates 
  on public.pauses (membership_id, from_date, to_date);

-- Fast lookup indexes
create index if not exists idx_messes_join_code on public.messes (join_code);
create index if not exists idx_messes_slug on public.messes (slug);
create index if not exists idx_messes_owner on public.messes (owner_id);
create index if not exists idx_memberships_customer on public.memberships (customer_id);
create index if not exists idx_memberships_mess_status on public.memberships (mess_id, status);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, read_at);

-- 2. HELPER FUNCTIONS FOR ROW LEVEL SECURITY (RLS)
-- Check if current authenticated user is the owner of a mess
create or replace function public.is_mess_owner(target_mess_id uuid)
returns boolean as $$
begin
  return exists (
    select 1
    from public.messes
    where id = target_mess_id
      and owner_id = auth.uid()
  );
end;
$$ language plpgsql security definer set search_path = public;

-- Check if current authenticated user is an approved customer of a mess
create or replace function public.is_approved_member(target_mess_id uuid)
returns boolean as $$
begin
  return exists (
    select 1
    from public.memberships
    where mess_id = target_mess_id
      and customer_id = auth.uid()
      and status = 'approved'
  );
end;
$$ language plpgsql security definer set search_path = public;

-- Check if current authenticated user owns a specific membership record
create or replace function public.is_membership_owner(target_membership_id uuid)
returns boolean as $$
begin
  return exists (
    select 1
    from public.memberships
    where id = target_membership_id
      and customer_id = auth.uid()
  );
end;
$$ language plpgsql security definer set search_path = public;

-- Get mess_id from a membership_id
create or replace function public.get_membership_mess_id(target_membership_id uuid)
returns uuid as $$
declare
  found_mess_id uuid;
begin
  select mess_id into found_mess_id
  from public.memberships
  where id = target_membership_id;
  return found_mess_id;
end;
$$ language plpgsql security definer set search_path = public;
