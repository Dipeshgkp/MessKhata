-- ==============================================================================
-- MessKhata Migration: Rolling Expected Meal Entries & Member Approval Trigger
-- Generates rolling 14-day expected meal entries upon membership approval
-- and extends the rolling window nightly.
-- ==============================================================================

-- 1. FUNCTION: generate_membership_meal_entries
create or replace function public.generate_membership_meal_entries(
  target_membership_id uuid,
  days_ahead integer default 14
)
returns integer as $$
declare
  v_mess_id uuid;
  v_customer_id uuid;
  v_default_portions jsonb;
  v_entry_count integer := 0;
  v_current_date date;
  v_weekday integer;
  slot_rec record;
  holiday_rec record;
  is_holiday boolean;
  is_paused boolean;
  v_portion_id uuid;
  v_price_paise integer;
begin
  -- Fetch membership details
  select mess_id, customer_id, default_portions
  into v_mess_id, v_customer_id, v_default_portions
  from public.memberships
  where id = target_membership_id and status = 'approved';

  if v_mess_id is null then
    return 0;
  end if;

  -- Loop over next days_ahead days starting from today in Asia/Kolkata
  for i in 0..(days_ahead - 1) loop
    v_current_date := (timezone('Asia/Kolkata', now())::date) + i;
    v_weekday := extract(dow from v_current_date)::integer; -- 0=Sun..6=Sat

    -- Check if student has declared pause on this date
    select exists (
      select 1 from public.pauses
      where membership_id = target_membership_id
        and v_current_date between from_date and to_date
    ) into is_paused;

    -- Loop over active meal slots for this mess that are open on this weekday
    for slot_rec in (
      select s.id as slot_id, s.name, pt.id as default_portion_id, pt.price_paise as default_price
      from public.meal_slots s
      left join public.portion_types pt on pt.slot_id = s.id and pt.is_default = true
      where s.mess_id = v_mess_id
        and s.is_active = true
        and v_weekday = any(s.open_weekdays)
    ) loop
      -- Check if mess or slot has a holiday closure
      select exists (
        select 1 from public.holidays
        where mess_id = v_mess_id
          and date = v_current_date
          and (slot_id is null or slot_id = slot_rec.slot_id)
      ) into is_holiday;

      if not is_holiday then
        v_portion_id := slot_rec.default_portion_id;
        v_price_paise := coalesce(slot_rec.default_price, 8000);

        -- Insert or do nothing on conflict (mess_id, membership_id, date, slot_id)
        insert into public.meal_entries (
          mess_id,
          membership_id,
          date,
          slot_id,
          status,
          portion_type_id,
          price_paise_snapshot,
          source,
          override_note
        ) values (
          v_mess_id,
          target_membership_id,
          v_current_date,
          slot_rec.slot_id,
          case when is_paused then 'skipped' else 'expected' end,
          v_portion_id,
          v_price_paise,
          'system',
          case when is_paused then 'Member vacation pause' else null end
        )
        on conflict do nothing;

        v_entry_count := v_entry_count + 1;
      end if;
    end loop;
  end loop;

  -- Create in-app notification for the customer
  insert into public.notifications (
    user_id,
    mess_id,
    type,
    title,
    body,
    payload
  ) values (
    v_customer_id,
    v_mess_id,
    'membership_approved',
    'Membership Approved!',
    'Your mess membership has been approved. Your meals for the next 14 days are now active.',
    jsonb_build_object('membership_id', target_membership_id)
  );

  return v_entry_count;
end;
$$ language plpgsql security definer set search_path = public;

-- 2. TRIGGER: on_membership_status_change
create or replace function public.handle_membership_approval()
returns trigger as $$
begin
  if (old.status is distinct from 'approved' and new.status = 'approved') then
    new.approved_at := now();
    perform public.generate_membership_meal_entries(new.id, 14);
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create or replace trigger trg_membership_approval
  before update on public.memberships
  for each row execute function public.handle_membership_approval();

-- 3. NIGHTLY CRON EXTENSION PROCEDURE (extends day 14 for all active members)
create or replace function public.extend_rolling_meal_entries_nightly()
returns integer as $$
declare
  member_rec record;
  total_extended integer := 0;
begin
  for member_rec in (
    select id from public.memberships where status = 'approved'
  ) loop
    perform public.generate_membership_meal_entries(member_rec.id, 14);
    total_extended := total_extended + 1;
  end loop;
  return total_extended;
end;
$$ language plpgsql security definer set search_path = public;
