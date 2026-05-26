-- =============================================================
-- FEROX / Corretora OB — Schema base
-- Ordem de execução no Supabase SQL Editor:
--   1) schema.sql           (este arquivo)
--   2) schema_affiliate.sql
--   3) schema_admin.sql
--   4) schema_support.sql
-- Tudo é idempotente — seguro re-rodar.
-- =============================================================

-- =============================================================
-- 1. PROFILES — uma linha por usuário, ligada a auth.users
-- =============================================================
create table if not exists public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  email              text not null,
  full_name          text,
  country            text default 'BR',
  role               text default 'affiliate' check (role in ('affiliate','admin','super_admin','trader')),
  tier               text default 'standard' check (tier in ('standard','premium','vip')),
  status             text default 'active'   check (status in ('active','blocked','pending')),
  tags               text[] default '{}',
  notes              text,
  balance            numeric(12,2) default 0,
  lifetime_earnings  numeric(12,2) default 0,
  affiliate_code     text unique default ('aff_' || substr(md5(random()::text), 1, 8)),
  payout_method      text,
  payout_address     text,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

create index if not exists profiles_updated_at_idx on public.profiles(updated_at desc);
create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_status_idx on public.profiles(status);

-- Garante que colunas existam mesmo se a tabela já estava criada com versão antiga
alter table public.profiles add column if not exists status            text default 'active';
alter table public.profiles add column if not exists tags              text[] default '{}';
alter table public.profiles add column if not exists notes             text;
alter table public.profiles add column if not exists lifetime_earnings numeric(12,2) default 0;
alter table public.profiles add column if not exists payout_method     text;
alter table public.profiles add column if not exists payout_address    text;

-- =============================================================
-- 2. TRIGGER — cria profile automaticamente quando alguém faz signup
-- =============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, country)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'country', 'BR')
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================
-- 3. HELPER — is_admin() para evitar recursão infinita em RLS
--    Sem isso, as policies "exists(select 1 from profiles ...)"
--    disparam o RLS de novo no select interno → loop.
-- =============================================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists(
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','super_admin')
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- =============================================================
-- 4. CLICKS — rastreamento de links de afiliado
-- =============================================================
create table if not exists public.clicks (
  id            bigserial primary key,
  affiliate_id  uuid references public.profiles(id) on delete cascade,
  click_id      text unique default ('clk_' || substr(md5(random()::text), 1, 12)),
  source        text,
  campaign      text,
  geo           text,
  device        text,
  user_agent    text,
  ip_hash       text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  converted     boolean default false,
  created_at    timestamptz default now()
);
create index if not exists clicks_aff_idx on public.clicks(affiliate_id, created_at desc);

-- Colunas UTM podem não existir em bancos antigos
alter table public.clicks add column if not exists utm_source   text;
alter table public.clicks add column if not exists utm_medium   text;
alter table public.clicks add column if not exists utm_campaign text;

-- =============================================================
-- 5. REFERRALS — usuários cadastrados via link de afiliado
-- =============================================================
create table if not exists public.referrals (
  id                  uuid primary key default gen_random_uuid(),
  affiliate_id        uuid references public.profiles(id) on delete set null,
  referred_user_id    uuid references public.profiles(id) on delete cascade,
  click_id            text,
  first_deposit_at    timestamptz,
  total_deposits      numeric(12,2) default 0,
  lifetime_commission numeric(12,2) default 0,
  status              text default 'registered' check (status in ('registered','ftd','active','inactive','blocked')),
  created_at          timestamptz default now(),
  unique (affiliate_id, referred_user_id)
);
create index if not exists referrals_aff_idx on public.referrals(affiliate_id);

-- =============================================================
-- 6. DEPOSITS
-- =============================================================
create table if not exists public.deposits (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.profiles(id) on delete cascade,
  amount          numeric(12,2) not null,
  method          text,
  status          text default 'pending' check (status in ('pending','approved','rejected','refunded')),
  commission_paid numeric(12,2) default 0,
  affiliate_id    uuid references public.profiles(id) on delete set null,
  created_at      timestamptz default now(),
  approved_at     timestamptz
);
create index if not exists deposits_user_idx on public.deposits(user_id, created_at desc);
create index if not exists deposits_aff_idx  on public.deposits(affiliate_id, status);
create index if not exists deposits_status_idx on public.deposits(status, approved_at desc);

-- =============================================================
-- 7. PAYOUTS — solicitações de saque
-- =============================================================
create table if not exists public.payouts (
  id            uuid primary key default gen_random_uuid(),
  affiliate_id  uuid references public.profiles(id) on delete cascade,
  amount        numeric(12,2) not null,
  method        text,
  destination   text,
  status        text default 'pending' check (status in ('pending','approved','paid','rejected')),
  requested_at  timestamptz default now(),
  processed_at  timestamptz,
  notes         text
);
create index if not exists payouts_aff_idx on public.payouts(affiliate_id, requested_at desc);
create index if not exists payouts_status_idx on public.payouts(status, requested_at desc);

-- =============================================================
-- 8. POSTBACKS — webhooks de tracking
-- =============================================================
create table if not exists public.postbacks (
  id            uuid primary key default gen_random_uuid(),
  affiliate_id  uuid references public.profiles(id) on delete cascade,
  event         text not null check (event in ('registration','first_deposit','deposit','withdrawal')),
  url           text not null,
  method        text default 'GET',
  active        boolean default true,
  created_at    timestamptz default now()
);

-- =============================================================
-- 9. NOTIFICATIONS
-- =============================================================
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete cascade,
  type        text default 'info',
  title       text not null,
  message     text,
  read        boolean default false,
  created_at  timestamptz default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- =============================================================
-- ROW LEVEL SECURITY
-- =============================================================
alter table public.profiles      enable row level security;
alter table public.clicks        enable row level security;
alter table public.referrals     enable row level security;
alter table public.deposits      enable row level security;
alter table public.payouts       enable row level security;
alter table public.postbacks     enable row level security;
alter table public.notifications enable row level security;

-- PROFILES — usa is_admin() para evitar recursão
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin());

-- CLICKS
drop policy if exists "clicks_own" on public.clicks;
create policy "clicks_own" on public.clicks
  for select using (affiliate_id = auth.uid() or public.is_admin());

-- REFERRALS
drop policy if exists "referrals_own" on public.referrals;
create policy "referrals_own" on public.referrals
  for select using (
    affiliate_id = auth.uid()
    or referred_user_id = auth.uid()
    or public.is_admin()
  );

-- DEPOSITS
drop policy if exists "deposits_own" on public.deposits;
create policy "deposits_own" on public.deposits
  for select using (user_id = auth.uid() or affiliate_id = auth.uid() or public.is_admin());

drop policy if exists "deposits_insert_own" on public.deposits;
create policy "deposits_insert_own" on public.deposits
  for insert with check (user_id = auth.uid());

-- Admin pode atualizar (aprovar/rejeitar). O trigger handle_deposit_approval
-- credita o afiliado quando status transita para 'approved'.
drop policy if exists "deposits_admin_update" on public.deposits;
create policy "deposits_admin_update" on public.deposits
  for update using (public.is_admin());

-- PAYOUTS
drop policy if exists "payouts_own" on public.payouts;
create policy "payouts_own" on public.payouts
  for select using (affiliate_id = auth.uid() or public.is_admin());

drop policy if exists "payouts_insert_own" on public.payouts;
create policy "payouts_insert_own" on public.payouts
  for insert with check (affiliate_id = auth.uid());

-- Admin pode atualizar (aprovar/marcar como pago/rejeitar).
drop policy if exists "payouts_admin_update" on public.payouts;
create policy "payouts_admin_update" on public.payouts
  for update using (public.is_admin());

-- POSTBACKS
drop policy if exists "postbacks_own" on public.postbacks;
create policy "postbacks_own" on public.postbacks
  for all using (affiliate_id = auth.uid() or public.is_admin());

-- NOTIFICATIONS
drop policy if exists "notifs_own" on public.notifications;
create policy "notifs_own" on public.notifications
  for select using (user_id = auth.uid());

drop policy if exists "notifs_update_own" on public.notifications;
create policy "notifs_update_own" on public.notifications
  for update using (user_id = auth.uid());

-- =============================================================
-- PROMOVER PRIMEIRO USUÁRIO PARA SUPER ADMIN
-- Depois de criar sua conta, rode manualmente:
--
--   update public.profiles set role = 'super_admin' where email = 'voce@email.com';
--
-- =============================================================
