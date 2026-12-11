-- SwapDesk tables. Run this once in the Supabase SQL editor.
-- The app talks to these tables only from the server with the service role
-- key, so row level security is on with no public policies.

create table if not exists shops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  whatsapp text not null,          -- international format, digits only, e.g. 2348012345678
  address text not null default '',
  city text not null default '',
  hours text not null default '',
  map_url text,
  quote_valid_hours integer not null default 48,
  pin_hash text not null,
  rules jsonb not null default '{}'::jsonb, -- clean prices, deductions, floor, rounding
  created_at timestamptz not null default now()
);

create table if not exists stock (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  model_id text not null,
  storage_gb integer not null,
  colour text not null default '',
  grade text not null check (grade in ('new', 'uk_used', 'ng_used')),
  battery_health integer,
  price integer not null check (price > 0),
  photo_url text,
  note text not null default '',
  status text not null default 'available' check (status in ('available', 'sold')),
  created_at timestamptz not null default now()
);
create index if not exists stock_shop_idx on stock (shop_id, status);

create table if not exists quotes (
  id text primary key,             -- short code used in the link, e.g. 7KD2XP
  shop_id uuid not null references shops(id) on delete cascade,
  stock_id uuid references stock(id) on delete set null,
  top_up integer not null,
  customer_name text not null default '',
  status text not null default 'sent' check (status in ('sent', 'came_in', 'done', 'cancelled')),
  snapshot jsonb not null,         -- both phones, the rules used and the result, frozen at quote time
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists quotes_shop_idx on quotes (shop_id, created_at desc);

alter table shops enable row level security;
alter table stock enable row level security;
alter table quotes enable row level security;
