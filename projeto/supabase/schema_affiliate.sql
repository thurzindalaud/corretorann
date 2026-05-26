-- =============================================================
-- FEROX — Sistema de afiliados (trades, views, RPCs, triggers)
-- Rodar DEPOIS de schema.sql.
-- Idempotente.
-- =============================================================

-- =============================================================
-- 1. TRADES — operações resolvidas vindas da sala de trading
-- =============================================================
create table if not exists public.trades (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles(id) on delete cascade,
  asset         text not null,
  direction     text check (direction in ('up','down')),
  amount        numeric(12,2) not null,
  payout_pct    numeric(5,2),
  duration_sec  int,
  entry_price   numeric(18,8),
  close_price   numeric(18,8),
  status        text check (status in ('won','lost')),
  profit        numeric(12,2),
  opened_at     timestamptz,
  closed_at     timestamptz default now()
);
create index if not exists trades_user_idx   on public.trades(user_id, closed_at desc);
create index if not exists trades_closed_idx on public.trades(closed_at desc);
create index if not exists trades_status_idx on public.trades(status, closed_at desc);

alter table public.trades enable row level security;

drop policy if exists "trades_own_select" on public.trades;
create policy "trades_own_select" on public.trades
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "trades_own_insert" on public.trades;
create policy "trades_own_insert" on public.trades
  for insert with check (auth.uid() = user_id);

-- =============================================================
-- 2. VIEW — estatísticas diárias por afiliado
--    Agora cada tabela é agregada por sua PRÓPRIA data, não
--    pela data de clicks (que era o bug anterior).
-- =============================================================
create or replace view public.affiliate_stats_v
  with (security_invoker = true) as
with days as (
  select distinct affiliate_id, date_trunc('day', created_at)::date as day
  from (
    select affiliate_id, created_at from public.clicks    where affiliate_id is not null
    union all
    select affiliate_id, created_at from public.referrals where affiliate_id is not null
    union all
    select affiliate_id, created_at from public.deposits  where affiliate_id is not null
  ) s
),
clicks_d as (
  select affiliate_id, date_trunc('day', created_at)::date as day, count(*)::int as clicks
  from public.clicks group by 1,2
),
refs_d as (
  select affiliate_id, date_trunc('day', created_at)::date as day,
         count(*)::int as registrations,
         count(*) filter (where first_deposit_at is not null)::int as first_deposits
  from public.referrals group by 1,2
),
dep_d as (
  select affiliate_id, date_trunc('day', approved_at)::date as day,
         coalesce(sum(amount), 0) as deposits_volume,
         coalesce(sum(commission_paid), 0) as commission_total
  from public.deposits
  where status = 'approved' and approved_at is not null
  group by 1,2
)
select
  d.affiliate_id,
  d.day,
  coalesce(c.clicks, 0)            as clicks,
  coalesce(r.registrations, 0)     as registrations,
  coalesce(r.first_deposits, 0)    as first_deposits,
  coalesce(dep.deposits_volume, 0) as deposits_volume,
  coalesce(dep.commission_total,0) as commission_total
from days d
left join clicks_d c   on c.affiliate_id   = d.affiliate_id and c.day   = d.day
left join refs_d   r   on r.affiliate_id   = d.affiliate_id and r.day   = d.day
left join dep_d    dep on dep.affiliate_id = d.affiliate_id and dep.day = d.day;

-- =============================================================
-- 3. VIEW — leaderboard de afiliados (RANKING PÚBLICO)
-- =============================================================
-- Esta view é intencionalmente acessível a todos os autenticados,
-- pois o ranking é parte do produto (gamificação).
-- NÃO usa security_invoker: roda com privilégio do owner (postgres) e
-- ignora RLS de profiles. Expõe: id, affiliate_code, full_name, tier,
-- country, e métricas agregadas — TODAS as colunas listadas são tratadas
-- como públicas para fins de leaderboard.
-- Se quiser anonimizar no futuro, troque p.full_name pelo affiliate_code.
create or replace view public.affiliate_leaderboard_v as
select
  p.id, p.affiliate_code, p.full_name, p.tier, p.country,
  p.lifetime_earnings,
  coalesce(rs.total_referrals,  0) as total_referrals,
  coalesce(rs.active_referrals, 0) as active_referrals,
  coalesce(ds.commission_paid_total, 0) as commission_paid_total
from public.profiles p
left join (
  select affiliate_id,
         count(*)::int as total_referrals,
         count(*) filter (where status in ('ftd','active'))::int as active_referrals
  from public.referrals
  group by affiliate_id
) rs on rs.affiliate_id = p.id
left join (
  select affiliate_id, sum(commission_paid) as commission_paid_total
  from public.deposits where status = 'approved'
  group by affiliate_id
) ds on ds.affiliate_id = p.id
where p.role = 'affiliate'
order by commission_paid_total desc, p.lifetime_earnings desc
limit 100;

grant select on public.affiliate_stats_v       to authenticated;
grant select on public.affiliate_leaderboard_v to authenticated;

-- =============================================================
-- 4. AUTO-COMISSÃO quando depósito é aprovado
-- =============================================================
create or replace function public.tier_commission_pct(p_tier text) returns numeric
language sql immutable as $$
  select case p_tier
    when 'vip'     then 0.50
    when 'premium' then 0.40
    else                0.30
  end;
$$;

create or replace function public.handle_deposit_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  aff_tier   text;
  pct        numeric;
  commission numeric;
begin
  -- Dispara só na transição para 'approved'
  if (new.status = 'approved' and (old.status is null or old.status <> 'approved')) then
    if new.affiliate_id is not null then
      select tier into aff_tier from public.profiles where id = new.affiliate_id;
      pct := public.tier_commission_pct(coalesce(aff_tier, 'standard'));
      commission := round(new.amount * pct, 2);

      new.commission_paid := commission;
      new.approved_at := coalesce(new.approved_at, now());

      -- Credita afiliado
      update public.profiles
        set balance = balance + commission,
            lifetime_earnings = lifetime_earnings + commission,
            updated_at = now()
        where id = new.affiliate_id;

      -- Atualiza referral
      update public.referrals
        set total_deposits = total_deposits + new.amount,
            lifetime_commission = lifetime_commission + commission,
            first_deposit_at = coalesce(first_deposit_at, now()),
            status = case when status = 'registered' then 'ftd' else 'active' end
        where referred_user_id = new.user_id and affiliate_id = new.affiliate_id;

      -- Notifica
      insert into public.notifications (user_id, type, title, message)
      values (new.affiliate_id, 'money', 'Nova comissão',
              'Você ganhou $' || commission::text ||
              ' de comissão por um depósito de $' || new.amount::text);
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists trg_deposit_approval on public.deposits;
create trigger trg_deposit_approval
  before update on public.deposits
  for each row execute function public.handle_deposit_approval();

-- =============================================================
-- 5. RPC — solicitar saque (valida saldo, debita, cria payout)
-- =============================================================
create or replace function public.request_payout(p_amount numeric, p_method text, p_destination text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur_balance numeric;
  payout_id uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_amount <= 0 then raise exception 'invalid_amount'; end if;

  select balance into cur_balance from public.profiles where id = uid for update;
  if cur_balance is null then raise exception 'no_profile'; end if;
  if cur_balance < p_amount then raise exception 'insufficient_balance'; end if;

  update public.profiles set balance = balance - p_amount, updated_at = now() where id = uid;

  insert into public.payouts (affiliate_id, amount, method, destination, status)
  values (uid, p_amount, p_method, p_destination, 'pending')
  returning id into payout_id;

  insert into public.notifications (user_id, type, title, message)
  values (uid, 'info', 'Saque solicitado',
          'Seu saque de $' || p_amount::text || ' está em análise.');

  return payout_id;
end; $$;

grant execute on function public.request_payout(numeric, text, text) to authenticated;

-- =============================================================
-- 6. RPC — vincular código de referral no signup
-- =============================================================
create or replace function public.attach_referral(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid    uuid := auth.uid();
  aff_id uuid;
  ref_id uuid;
begin
  if uid is null or p_code is null or p_code = '' then return null; end if;
  select id into aff_id from public.profiles where affiliate_code = p_code limit 1;
  if aff_id is null or aff_id = uid then return null; end if;

  insert into public.referrals (affiliate_id, referred_user_id, status)
  values (aff_id, uid, 'registered')
  on conflict (affiliate_id, referred_user_id) do nothing
  returning id into ref_id;

  if ref_id is not null then
    insert into public.notifications (user_id, type, title, message)
    values (aff_id, 'user', 'Nova indicação',
            'Um novo usuário se cadastrou com o seu link.');
  end if;

  return ref_id;
end; $$;

grant execute on function public.attach_referral(text) to authenticated;

-- =============================================================
-- 7. RPC — registrar clique (público, sem auth)
-- =============================================================
create or replace function public.track_click(p_code text, p_source text, p_geo text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  aff_id uuid;
  click_token text;
begin
  if p_code is null then return null; end if;
  select id into aff_id from public.profiles where affiliate_code = p_code;
  if aff_id is null then return null; end if;

  insert into public.clicks (affiliate_id, source, geo)
  values (aff_id, p_source, p_geo)
  returning click_id into click_token;

  return click_token;
end; $$;

grant execute on function public.track_click(text, text, text) to anon, authenticated;
