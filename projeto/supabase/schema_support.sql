-- =============================================================
-- FEROX — Suporte (tickets + mensagens) + Marketing (campaigns)
-- Rodar DEPOIS de schema.sql, schema_affiliate.sql, schema_admin.sql.
-- Idempotente.
-- =============================================================

-- =============================================================
-- 1. SUPPORT TICKETS
-- =============================================================
create table if not exists public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete cascade,
  subject     text not null,
  message     text,
  priority    text default 'normal' check (priority in ('low','normal','high','urgent')),
  status      text default 'open'   check (status in ('open','in_progress','closed')),
  category    text default 'general',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  closed_at   timestamptz
);
create index if not exists tickets_status_idx on public.support_tickets(status, created_at desc);
create index if not exists tickets_user_idx   on public.support_tickets(user_id, created_at desc);

alter table public.support_tickets enable row level security;

drop policy if exists "tickets_select" on public.support_tickets;
create policy "tickets_select" on public.support_tickets
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "tickets_insert_own" on public.support_tickets;
create policy "tickets_insert_own" on public.support_tickets
  for insert with check (user_id = auth.uid());

drop policy if exists "tickets_admin_update" on public.support_tickets;
create policy "tickets_admin_update" on public.support_tickets
  for update using (public.is_admin());

-- =============================================================
-- 2. TICKET MESSAGES (thread de respostas)
-- =============================================================
create table if not exists public.ticket_messages (
  id          bigserial primary key,
  ticket_id   uuid references public.support_tickets(id) on delete cascade,
  author_id   uuid references public.profiles(id) on delete set null,
  author_role text default 'user' check (author_role in ('user','admin')),
  body        text not null,
  internal    boolean default false,
  created_at  timestamptz default now()
);
create index if not exists ticket_msgs_idx on public.ticket_messages(ticket_id, created_at);

alter table public.ticket_messages enable row level security;

drop policy if exists "ticket_msgs_select" on public.ticket_messages;
create policy "ticket_msgs_select" on public.ticket_messages
  for select using (
    (not internal or public.is_admin())
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and (t.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "ticket_msgs_insert" on public.ticket_messages;
create policy "ticket_msgs_insert" on public.ticket_messages
  for insert with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and (t.user_id = auth.uid() or public.is_admin())
    )
  );

-- =============================================================
-- 3. CAMPAIGNS — UTM tracking & attribution
-- =============================================================
create table if not exists public.campaigns (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  source        text,
  medium        text,
  campaign_code text unique,
  budget        numeric(12,2) default 0,
  starts_at     timestamptz,
  ends_at       timestamptz,
  status        text default 'active' check (status in ('active','paused','ended')),
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz default now()
);
create index if not exists campaigns_status_idx on public.campaigns(status, created_at desc);

alter table public.campaigns enable row level security;

drop policy if exists "campaigns_admin_all" on public.campaigns;
create policy "campaigns_admin_all" on public.campaigns
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================
-- 4. RPCs de admin para tickets
-- =============================================================

-- Admin responde um ticket: insere mensagem, marca como in_progress,
-- notifica o usuário e registra no audit_log.
create or replace function public.admin_reply_ticket(p_ticket_id uuid, p_body text)
returns bigint language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text; owner_id uuid; msg_id bigint;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if coalesce(trim(p_body), '') = '' then raise exception 'empty_body'; end if;

  select user_id into owner_id from public.support_tickets where id = p_ticket_id;
  if owner_id is null then raise exception 'ticket_not_found'; end if;

  insert into public.ticket_messages (ticket_id, author_id, author_role, body)
  values (p_ticket_id, auth.uid(), 'admin', p_body)
  returning id into msg_id;

  update public.support_tickets
    set status = case when status = 'open' then 'in_progress' else status end,
        assigned_to = coalesce(assigned_to, auth.uid()),
        updated_at = now()
    where id = p_ticket_id;

  insert into public.notifications (user_id, type, title, message)
  values (owner_id, 'info', 'Resposta do suporte', p_body);

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'ticket_reply', 'ticket', p_ticket_id::text,
          jsonb_build_object('body', p_body));

  return msg_id;
end; $$;

-- Admin muda status do ticket
create or replace function public.admin_set_ticket_status(p_ticket_id uuid, p_status text)
returns boolean language plpgsql
security definer
set search_path = ''
as $$
declare me_role text; me_email text;
begin
  select role, email into me_role, me_email from public.profiles where id = auth.uid();
  if me_role not in ('admin','super_admin') then raise exception 'not_admin'; end if;
  if p_status not in ('open','in_progress','closed') then raise exception 'invalid_status'; end if;

  update public.support_tickets
    set status = p_status,
        updated_at = now(),
        closed_at  = case when p_status = 'closed' then now() else null end
    where id = p_ticket_id;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, diff)
  values (auth.uid(), me_email, 'ticket_status', 'ticket', p_ticket_id::text,
          jsonb_build_object('status', p_status));
  return true;
end; $$;

grant execute on function public.admin_reply_ticket(uuid, text)      to authenticated;
grant execute on function public.admin_set_ticket_status(uuid, text) to authenticated;

-- =============================================================
-- 5. NOTAS
-- =============================================================
-- Realtime: ative as tabelas no Supabase Dashboard em
--   Database → Replication → toggle: profiles, deposits, payouts, trades,
--   notifications, support_tickets, kyc_submissions
