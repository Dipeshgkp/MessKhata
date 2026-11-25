-- ==============================================================================
-- MessKhata Phase 1 Migration: Row Level Security (RLS) Policies
-- Strict Multi-Tenant Isolation
-- ==============================================================================

-- Enable RLS on all 13 tables
alter table public.profiles enable row level security;
alter table public.messes enable row level security;
alter table public.mess_open_days enable row level security;
alter table public.meal_slots enable row level security;
alter table public.portion_types enable row level security;
alter table public.plans enable row level security;
alter table public.memberships enable row level security;
alter table public.menus enable row level security;
alter table public.meal_entries enable row level security;
alter table public.holidays enable row level security;
alter table public.pauses enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.notifications enable row level security;

-- ------------------------------------------------------------------------------
-- 1. PROFILES POLICIES
-- ------------------------------------------------------------------------------
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Mess owners can view profiles of their members"
  on public.profiles for select
  using (
    exists (
      select 1
      from public.memberships m
      join public.messes mess on mess.id = m.mess_id
      where m.customer_id = profiles.id
        and mess.owner_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------------------
-- 2. MESSES POLICIES
-- ------------------------------------------------------------------------------
-- Anyone (even unauthenticated) can read published messes or find by code/slug
create policy "Public and students can lookup published messes by code or slug"
  on public.messes for select
  using (is_published = true or join_code is not null);

-- Owners have full CRUD access to their messes
create policy "Owners can manage own messes"
  on public.messes for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 3. MESS OPEN DAYS POLICIES
-- ------------------------------------------------------------------------------
create policy "Public and members can view open days for published mess"
  on public.mess_open_days for select
  using (
    exists (
      select 1 from public.messes
      where id = mess_open_days.mess_id and is_published = true
    )
    or is_mess_owner(mess_id)
    or is_approved_member(mess_id)
  );

create policy "Owners can manage open days"
  on public.mess_open_days for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

-- ------------------------------------------------------------------------------
-- 4. MEAL SLOTS POLICIES
-- ------------------------------------------------------------------------------
create policy "Members and public can view meal slots of published mess"
  on public.meal_slots for select
  using (
    is_mess_owner(mess_id)
    or is_approved_member(mess_id)
    or exists (
      select 1 from public.messes
      where id = meal_slots.mess_id and is_published = true
    )
  );

create policy "Owners can manage meal slots"
  on public.meal_slots for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

-- ------------------------------------------------------------------------------
-- 5. PORTION TYPES POLICIES
-- ------------------------------------------------------------------------------
create policy "Members and public can view portion types"
  on public.portion_types for select
  using (
    is_mess_owner(mess_id)
    or is_approved_member(mess_id)
    or exists (
      select 1 from public.messes
      where id = portion_types.mess_id and is_published = true
    )
  );

create policy "Owners can manage portion types"
  on public.portion_types for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

-- ------------------------------------------------------------------------------
-- 6. PLANS POLICIES
-- ------------------------------------------------------------------------------
create policy "Members and public can view active plans"
  on public.plans for select
  using (
    is_mess_owner(mess_id)
    or is_approved_member(mess_id)
    or (
      is_active = true and exists (
        select 1 from public.messes
        where id = plans.mess_id and is_published = true
      )
    )
  );

create policy "Owners can manage plans"
  on public.plans for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

-- ------------------------------------------------------------------------------
-- 7. MEMBERSHIPS POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can view and manage memberships for their mess"
  on public.memberships for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

create policy "Customers can view their own memberships"
  on public.memberships for select
  using (customer_id = auth.uid());

create policy "Customers can request to join a mess"
  on public.memberships for insert
  with check (
    customer_id = auth.uid()
    and status = 'pending'
  );

create policy "Customers can update their own membership (e.g. leave)"
  on public.memberships for update
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 8. MENUS POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can manage menus"
  on public.menus for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

create policy "Approved members and public can view published menus"
  on public.menus for select
  using (
    is_published = true and (
      is_approved_member(mess_id)
      or exists (
        select 1 from public.messes
        where id = menus.mess_id and is_published = true
      )
    )
  );

-- ------------------------------------------------------------------------------
-- 9. MEAL ENTRIES POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can view and manage all meal entries in their mess"
  on public.meal_entries for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

create policy "Approved customers can view their own meal entries"
  on public.meal_entries for select
  using (
    membership_id in (
      select id from public.memberships
      where customer_id = auth.uid()
    )
  );

create policy "Approved customers can log or update their own meal entry"
  on public.meal_entries for insert
  with check (
    membership_id in (
      select id from public.memberships
      where customer_id = auth.uid() and status = 'approved'
    )
  );

create policy "Approved customers can change their meal status (eat/skip)"
  on public.meal_entries for update
  using (
    membership_id in (
      select id from public.memberships
      where customer_id = auth.uid() and status = 'approved'
    )
  )
  with check (
    membership_id in (
      select id from public.memberships
      where customer_id = auth.uid() and status = 'approved'
    )
  );

-- ------------------------------------------------------------------------------
-- 10. HOLIDAYS POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can manage holidays"
  on public.holidays for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

create policy "Members and public can view mess holidays"
  on public.holidays for select
  using (
    is_mess_owner(mess_id)
    or is_approved_member(mess_id)
    or exists (
      select 1 from public.messes
      where id = holidays.mess_id and is_published = true
    )
  );

-- ------------------------------------------------------------------------------
-- 11. PAUSES POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can view pauses in their mess"
  on public.pauses for select
  using (is_mess_owner(get_membership_mess_id(membership_id)));

create policy "Customers can view and manage their own pauses"
  on public.pauses for all
  using (is_membership_owner(membership_id))
  with check (is_membership_owner(membership_id));

-- ------------------------------------------------------------------------------
-- 12. LEDGER ENTRIES POLICIES
-- ------------------------------------------------------------------------------
create policy "Owners can view and record ledger entries in their mess"
  on public.ledger_entries for all
  using (is_mess_owner(mess_id))
  with check (is_mess_owner(mess_id));

create policy "Customers can view their own ledger entries"
  on public.ledger_entries for select
  using (
    membership_id in (
      select id from public.memberships
      where customer_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------------------
-- 13. NOTIFICATIONS POLICIES
-- ------------------------------------------------------------------------------
create policy "Users can view and update their own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

create policy "Users can mark own notifications as read"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Owners can send notifications to users in their mess"
  on public.notifications for insert
  with check (
    mess_id is not null and is_mess_owner(mess_id)
  );
