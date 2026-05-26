-- =============================================================
-- FEROX — Extensões do painel admin
--   * audit_logs, kyc_submissions, broadcasts, platform_settings
--   * RPCs administrativas
--   * Views agregadas (admin_today_v, admin_daily_v)
--
-- Rodar DEPOIS de schema.sql e schema_affiliate.sql.
-- Idempotente.
-- =============================================================

-- =============================================================
-- 1. AUDIT LOGS
-- =============================================================
create table if not exists public.audit_logs (
  id          bigserial primary key,
  actor_id    uuid references public.profiles(id) on delete set null,
  actor_email text,
  action      text not null,
  target_type text,
  target_id   text,
  diff        jsonb,
  ip          text,
  created_at  timestamptz default now()
);
create index if not exists audit_actor_idx  on public.audit_logs(actor_id, created_at desc);
create index if not exists audit_action_idx on public.audit_logs(action, created_at desc);

alter table public.audit_logs enable row level security;
drop policy if exists "audit_admin_select" on public.audit_logs;
create policy "audit_admin_select" on public.audit_logs
  for select using (public.is_admin());

-- =============================================================
-- 2. KYC SUBMISSIONS
-- =============================================================
create table if not exists public.kyc_submissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles(id) on delete cascade,
  document_type text check (document_type in ('id_card','passport','drivers_license','address_proof','selfie')),
  document_url  text,
  status        text default 'pending' check (status in ('pending','approved','rejected')),
  notes         text,
  reviewed_by   uuid references public.profiles(id),
  reviewed_at   timestamptz,
  created_at    timestamptz default now()
);
create index if not exists kyc_user_idx on public.kyc_submissions(user_id);

alter table public.kyc_submissions enable row level security;

drop policy if exists "kyc_own_select" on public.kyc_submissions;
create policy "kyc_own_select" on public.kyc_submissions
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "kyc_own_insert" on public.kyc_submissions;
create policy "kyc_own_insert" on public.kyc_submissions
  for insert with check (user_id = auth.uid());

drop policy if exists "kyc_admin_update" on public.kyc_submissions;
create policy "kyc_admin_update" on public.kyc_submissions
  for update using (public.is_admin());

-- =============================================================
-- 3. BROADCASTS — anúncios em massa
-- =============================================================
create table if not exists public.broadcasts (
  id        uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id),
  title     text not null,
  body      text not null,
  audience  text default 'all' check (audience in ('all','affiliates','vip','active_traders')),
  sent_at   timestamptz default now()
);

alter table public.broadcasts enable row level security;

drop policy if exists "broadcasts_admin_all" on public.broadcasts;
create policy "broadcasts_admin_all" on public.broadcasts
  for all using (public.is_admin());

drop policy if exists "broadcasts_all_read" on public.broadcasts;
create policy "broadcasts_all_read" on public.broadcasts
  for select using (true);

-- =============================================================
-- 4. PLATFORM SETTINGS (key/value)
-- =============================================================
create table if not exists public.platform_settings (
  key         text primary key,
  value       jsonb not null,
  description text,
  updated_at  timestamptz default now()
);

alter table public.platform_settings enable row level security;

drop policy if exists "settings_admin_all" on public.platform_settings;
create policy "settings_admin_all" on public.platform_settings
  for all using (public.is_admin());

drop policy if exists "settings_public_read" on public.platform_settings;
create policy "settings_public_read" on public.platform_settings
  for select using (true);

-- Seeds (não sobrescreve valores existentes)
insert into public.platform_settings (key, value, description) values
  ('min_deposit',    '10'::jsonb,    'Valor mínimo de depósito ($)'),
  ('min_withdrawal', '20'::jsonb,    'Valor mínimo de saque ($)'),
  ('max_trade',      '1000'::jsonb,  'Valor máximo por trade ($)'),
  ('default_payout', '85'::jsonb,    'Payout padrão dos ativos (%)'),
  ('platform_open',  'true'::jsonb,  'Plataforma aberta para novos cadastros')
on conflict (key) do nothing;

-- =============================================================
-- 5. VIEWS AGREGADAS — KPIs do dashboard sem varrer tabela inteira
-- =============================================================
create or replace view public.admin_today_v
  with (security_invoker = true) as
select
  (select count(*) from public.profiles where created_at >= current_date) as new_users_today,
  (select coalesce(sum(amount), 0) from public.deposits
     where status = 'approved' and approved_at >= current_date)            as deposits_today,
  (select coalesce(sum(commission_paid), 0) from public.deposits
     where status = 'approved' and approved_at >= current_date)            as commissions_today,
  (select coalesce(sum(amount), 0) from public.trades
     where closed_at >= current_date)                                      as volume_today,
  (select count(*) from public.trades
     where closed_at >= current_date and status = 'won')                   as trades_won_today,
  (select count(*) from public.trades
     where closed_at >= current_date and status = 'lost')                  as trades_lost_today,
  (select count(*) from public.profiles
     where updated_at >= now() - interval '5 min')                         as users_online;

grant select on public.admin_today_v to authenticated;

create or replace view public.admin_daily_v
  with (security_invoker = true) as
with days as (
  select generate_series(current_date - interval '30 days', current_date, interval '1 day')::date as d
)
select
  d as day,
  (select coalesce(sum(amount), 0)          from public.deposits
     where status = 'approved' and approved_at::date = d)                         as deposits,
  (select coalesce(sum(commission_paid), 0) from public.deposits
     where status = 'approved' and approved_at::date = d)                         as commissions,
  (select coalesce(sum(amount), 0)          from public.trades
     where closed_at::date = d and status = 'lost')                                as house_revenue,
  (select coalesce(sum(profit), 0)          from public.trades
     where closed_at::date = d and status = 'won')                                 as house_payouts,
  (select count(*)                          from public.profiles
     where created_at::date = d)                                                   as new_users
from days;

grant select on public.admin_daily_v to authenticated;

-- =============================================================
-- 6. RPCs administrativas
-- =============================================================

-- Ajustar saldo de usuário (admin only) com auditoria + notificação
create or replace function public.admin_adjust_balance(p_user_id uuid, p_delta numeric, p_reason text)
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;

  update public.profiles
    set balance = balance + p_delta, updated_at = now()
    where id = p_user_id;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'adjust_balance', 'user', p_user_id::text,
          jsonb_build_object('delta', p_delta, 'reason', p_reason));

  insert into public.notifications (user_id, type, title, message)
  values (p_user_id, 'info', 'Saldo ajustado',
          'Seu saldo foi ' ||
          (case when p_delta >= 0 then 'creditado em $' else 'debitado em $' end) ||
          abs(p_delta)::text || '. Motivo: ' || coalesce(p_reason, '—'));

  return true;
end; $$;

-- Bloquear / desbloquear usuário
create or replace function public.admin_set_user_status(p_user_id uuid, p_status text, p_reason text)
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if p_status not in ('active','blocked','pending') then raise exception 'invalid_status'; end if;

  update public.profiles set status = p_status, updated_at = now() where id = p_user_id;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'set_user_status', 'user', p_user_id::text,
          jsonb_build_object('status', p_status, 'reason', p_reason));

  return true;
end; $$;

-- Setar tags do usuário
create or replace function public.admin_set_user_tags(p_user_id uuid, p_tags text[])
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;

  update public.profiles set tags = p_tags, updated_at = now() where id = p_user_id;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'set_user_tags', 'user', p_user_id::text,
          jsonb_build_object('tags', p_tags));
  return true;
end; $$;

-- Enviar broadcast (cria registro + notifica usuários da audiência)
create or replace function public.admin_send_broadcast(p_title text, p_body text, p_audience text)
returns uuid language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; bid uuid;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;

  insert into public.broadcasts (author_id, title, body, audience)
  values (auth.uid(), p_title, p_body, coalesce(p_audience, 'all'))
  returning id into bid;

  insert into public.notifications (user_id, type, title, message)
  select id, 'info', p_title, p_body from public.profiles
  where status = 'active'
    and (p_audience = 'all'
         or (p_audience = 'affiliates' and role = 'affiliate')
         or (p_audience = 'vip' and tier = 'vip'));

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'broadcast', 'broadcast', bid::text,
          jsonb_build_object('audience', p_audience, 'title', p_title));

  return bid;
end; $$;

-- Atualizar uma configuração
create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; old_value jsonb;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;

  select value into old_value from public.platform_settings where key = p_key;

  insert into public.platform_settings (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'set_setting', 'setting', p_key,
          jsonb_build_object('old', old_value, 'new', p_value));
  return true;
end; $$;

-- Aprovar/rejeitar KYC
create or replace function public.admin_review_kyc(p_kyc_id uuid, p_status text, p_notes text)
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; uid uuid;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if p_status not in ('approved','rejected') then raise exception 'invalid_status'; end if;

  update public.kyc_submissions
    set status = p_status, notes = p_notes, reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_kyc_id
    returning user_id into uid;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'review_kyc', 'kyc', p_kyc_id::text,
          jsonb_build_object('status', p_status, 'notes', p_notes));

  insert into public.notifications (user_id, type, title, message)
  values (uid,
          case when p_status = 'approved' then 'ok' else 'info' end,
          'Verificação ' || (case when p_status = 'approved' then 'aprovada' else 'rejeitada' end),
          coalesce(p_notes, ''));

  return true;
end; $$;

-- Aprovar/rejeitar depósito (audita + dispara trigger handle_deposit_approval)
create or replace function public.admin_set_deposit_status(p_deposit_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; dep_user uuid; dep_amount numeric;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if p_status not in ('approved','rejected','refunded') then raise exception 'invalid_status'; end if;

  update public.deposits
    set status      = p_status,
        approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else approved_at end
    where id = p_deposit_id
    returning user_id, amount into dep_user, dep_amount;

  if dep_user is null then raise exception 'deposit_not_found'; end if;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'set_deposit_status', 'deposit', p_deposit_id::text,
          jsonb_build_object('status', p_status, 'amount', dep_amount));

  insert into public.notifications (user_id, type, title, message)
  values (dep_user, 'money',
          'Depósito ' || (case when p_status = 'approved' then 'aprovado'
                              when p_status = 'rejected' then 'rejeitado'
                              else 'estornado' end),
          'Seu depósito de $' || dep_amount::text || ' foi ' ||
          (case when p_status = 'approved' then 'aprovado'
                when p_status = 'rejected' then 'rejeitado'
                else 'estornado' end) || '.');

  return true;
end; $$;

-- Aprovar/marcar como pago/rejeitar saque (audita; estorna se rejeitar)
create or replace function public.admin_set_payout_status(p_payout_id uuid, p_status text, p_notes text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; pay_aff uuid; pay_amount numeric; pay_cur_status text;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if p_status not in ('approved','paid','rejected') then raise exception 'invalid_status'; end if;

  select affiliate_id, amount, status into pay_aff, pay_amount, pay_cur_status
    from public.payouts where id = p_payout_id for update;
  if pay_aff is null then raise exception 'payout_not_found'; end if;

  update public.payouts
    set status       = p_status,
        notes        = coalesce(p_notes, notes),
        processed_at = case when p_status in ('paid','rejected') then now() else processed_at end
    where id = p_payout_id;

  -- Se rejeitar um saque que estava pending/approved, devolve o valor ao saldo do afiliado
  if p_status = 'rejected' and pay_cur_status in ('pending','approved') then
    update public.profiles set balance = balance + pay_amount, updated_at = now()
      where id = pay_aff;
  end if;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'set_payout_status', 'payout', p_payout_id::text,
          jsonb_build_object('status', p_status, 'amount', pay_amount, 'notes', p_notes));

  insert into public.notifications (user_id, type, title, message)
  values (pay_aff,
          case when p_status = 'paid' then 'money' else 'info' end,
          'Saque ' || (case when p_status = 'paid'      then 'pago'
                            when p_status = 'approved'  then 'aprovado'
                            else                             'rejeitado' end),
          'Seu saque de $' || pay_amount::text || ' foi ' ||
          (case when p_status = 'paid'     then 'pago'
                when p_status = 'approved' then 'aprovado'
                else                            'rejeitado e estornado para seu saldo' end) || '.');

  return true;
end; $$;

grant execute on function public.admin_adjust_balance(uuid, numeric, text) to authenticated;
grant execute on function public.admin_set_user_status(uuid, text, text)   to authenticated;
grant execute on function public.admin_set_user_tags(uuid, text[])         to authenticated;
grant execute on function public.admin_send_broadcast(text, text, text)    to authenticated;
grant execute on function public.admin_set_setting(text, jsonb)            to authenticated;
grant execute on function public.admin_review_kyc(uuid, text, text)        to authenticated;
grant execute on function public.admin_set_deposit_status(uuid, text)      to authenticated;
grant execute on function public.admin_set_payout_status(uuid, text, text) to authenticated;
