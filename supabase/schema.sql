-- =====================================================================
-- UrbanShop — esquema de cuentas para Supabase
-- Ejecuta este archivo completo en Supabase → SQL Editor → New query → Run.
-- Crea: perfiles de cliente, pedidos y las reglas de seguridad (RLS) para que
-- cada cliente solo pueda ver y cambiar SUS datos.
-- =====================================================================

-- ---------- Perfiles de cliente ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  first_name    text,
  last_name     text,
  phone         text,
  birthday      date,
  region        text default 'Lima',
  district      text,
  address       text,
  reference     text,
  accepts_offers boolean not null default true,   -- correos con ofertas y promociones
  accepts_sms    boolean not null default false,  -- avisos por WhatsApp/SMS
  favorites     jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "perfil: ver el propio" on public.profiles;
create policy "perfil: ver el propio" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "perfil: editar el propio" on public.profiles;
create policy "perfil: editar el propio" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Crea el perfil automáticamente al registrarse (correo, Google o Facebook).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  full_name text := coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '');
begin
  insert into public.profiles (id, first_name, last_name, accepts_offers)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', split_part(full_name, ' ', 1)),
    coalesce(new.raw_user_meta_data ->> 'last_name', nullif(substr(full_name, length(split_part(full_name, ' ', 1)) + 2), '')),
    coalesce((new.raw_user_meta_data ->> 'accepts_offers')::boolean, true)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Pedidos ----------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  number          text not null,
  status          text not null default 'Confirmado',
  items           jsonb not null,           -- [{ name, size, qty, total }]
  subtotal        numeric(10,2) not null,
  discount        numeric(10,2) not null default 0,
  coupon          text,
  shipping_label  text,
  shipping        numeric(10,2) not null default 0,
  total           numeric(10,2) not null,
  payment_method  text,
  installments    int not null default 1,
  address         text,
  created_at      timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "pedidos: ver los propios" on public.orders;
create policy "pedidos: ver los propios" on public.orders
  for select using (auth.uid() = user_id);

drop policy if exists "pedidos: crear los propios" on public.orders;
create policy "pedidos: crear los propios" on public.orders
  for insert with check (auth.uid() = user_id);

-- ---------- Permisos ----------
-- Los proyectos nuevos de Supabase no dan acceso a las tablas por defecto.
-- Solo los clientes con sesión ("authenticated") pueden leer y editar SU perfil y
-- leer y crear SUS pedidos; las reglas RLS de arriba limitan cada fila a su dueño.
-- Los visitantes sin sesión ("anon") no tienen acceso.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert on public.orders to authenticated;
revoke all on public.profiles from anon;
revoke all on public.orders from anon;

-- Nota: en esta tienda demo el pago es simulado en el navegador, así que un cliente
-- podría registrar un pedido sin pagar. Con una pasarela real, los pedidos deben
-- crearse desde el servidor (Edge Function) después de confirmar el cobro.
