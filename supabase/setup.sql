create table if not exists menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text,
  price numeric not null,
  is_veg boolean not null default false,
  photo_url text,
  allergens text[] not null default '{}',
  sizes jsonb,
  addons jsonb,
  onion_optional boolean not null default false,
  available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_no serial,
  table_no integer not null,
  customer_name text,
  customer_phone text,
  items jsonb not null default '[]'::jsonb,
  total numeric not null,
  status text not null default 'pending' check (status in ('pending','paid','ready','served','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  ready_at timestamptz,
  served_at timestamptz
);

alter table orders add column if not exists served_at timestamptz;
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check check (status in ('pending','paid','ready','served','cancelled'));

alter table menu_items enable row level security;
alter table orders enable row level security;

create policy "menu_items_select_all" on menu_items for select using (true);
create policy "orders_insert_all" on orders for insert with check (true);
create policy "orders_select_all" on orders for select using (true);
create policy "orders_update_all" on orders for update using (true);

-- Prototype only: tighten these policies before real use.

alter publication supabase_realtime add table orders;

insert into menu_items (name, category, description, price, is_veg, photo_url, allergens, sizes, addons, onion_optional, available, sort_order) values
('Chicken Burger', 'Burgers', 'Grilled chicken patty, lettuce, and house sauce on a toasted bun.', 249, false, null, array['gluten','dairy'], '[{"name":"Regular","price":249},{"name":"Large","price":299}]'::jsonb, '[{"name":"Cheese slice","price":20},{"name":"Extra tikki","price":25},{"name":"Extra paneer tikki","price":60}]'::jsonb, false, true, 1),
('Paneer Wrap', 'Wraps', 'Spiced paneer, peppers, and mint chutney in a grilled wrap.', 219, true, null, array['gluten','dairy'], null, '[{"name":"Extra paneer","price":50},{"name":"Cheese","price":40}]'::jsonb, true, true, 2),
('Cold Coffee', 'Drinks', 'Blended coffee with milk, served over ice.', 149, true, null, array['dairy'], '[{"name":"Regular","price":149},{"name":"Large","price":179}]'::jsonb, null, false, true, 3);