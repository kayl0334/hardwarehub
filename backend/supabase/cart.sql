begin;

create table if not exists public.customer_carts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  items jsonb not null default '{}'::jsonb check (jsonb_typeof(items) = 'object'),
  revision uuid not null default gen_random_uuid()
);

alter table public.customer_carts enable row level security;
revoke all on public.customer_carts from public, anon, authenticated;
grant select, insert, update on public.customer_carts to service_role;

commit;
