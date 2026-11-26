-- Migration: Add custom portion support to portion_types and menus
alter table public.portion_types 
  add column if not exists is_custom boolean not null default false;

alter table public.menus 
  add column if not exists enabled_custom_portion_ids uuid[] not null default '{}';

comment on column public.portion_types.is_custom is 'Whether this is an owner-added custom portion (e.g. Chicken/Paneer Thali) vs primary diet (Half/Full Diet)';
comment on column public.menus.enabled_custom_portion_ids is 'List of portion_types.id custom options active for this meal slot on this date';
