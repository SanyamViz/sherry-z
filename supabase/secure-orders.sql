-- Run once in the SQL Editor of the LIVE cafe project. Safe to run again.
-- It changes who can access the tables. It does not change or delete any data.

begin;

-- Only the app's server (service role key) may use orders and settings.
-- Guests can read the menu but not change it.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array['orders', 'settings', 'menu_items'] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

grant select on public.menu_items to anon, authenticated;
create policy "menu_items_select_all" on public.menu_items for select using (true);

commit;

-- Check: every row below should say false.
select t as table_name, r as public_role,
  has_table_privilege(r, 'public.' || t, 'select') as can_read,
  has_table_privilege(r, 'public.' || t, 'update') as can_change
from unnest(array['orders', 'settings']) t, unnest(array['anon', 'authenticated']) r
where to_regclass('public.' || t) is not null;
