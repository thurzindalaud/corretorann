# Ferox / Corretora OB — Estrutura do Projeto

## Páginas (HTML)
- `index.html` — Landing page (`/`)
- `Ferox.html` — App pós-login (auth, trader e admin numa página). Destino dos botões "Acessar painel" em landing/player-auth/player-onboarding.
- `play.html` — Sala de trading (versão modular). Hoje usada como alternativa; redireciona para Ferox.html em alguns fluxos.
- `admin.html` — Painel admin (versão modular).

## Componentes React (`components/`)

### Compartilhados
- `supabase-client.jsx` — cliente Supabase singleton + helpers de auth/profile/stats/tickets
- `icons.jsx`, `asset-icons.jsx`, `asset-data.jsx`
- `mock-data.jsx`
- `auth.jsx` — telas de login/cadastro (usado pelo Ferox.html)
- `support-widget.jsx`

### Trader / Player
- `player-auth.jsx`, `player-onboarding.jsx`
- `trader-room.jsx`, `trader-advanced.jsx`, `trader-extras.jsx`
- `chart-tools.jsx`

### Landing
- `landing.jsx`

### Afiliados
- `affiliate-shell.jsx`, `affiliate-sections.jsx`

### Admin (versão modular — usada por `admin.html`)
Em `components/admin/`:
- `admin-shell.jsx`
- `admin-icons.jsx`, `admin-utils.jsx`
- `admin-dashboard.jsx`
- `admin-users.jsx`
- `admin-financial.jsx`
- `admin-pages.jsx`

### Admin (versão legada — usada por `Ferox.html`)
No root de `components/`:
- `admin-panel.jsx`, `admin-sections.jsx`, `admin-shell.jsx`

> Mantido porque o Ferox.html ainda é a página pós-login para a qual a maioria dos botões do projeto redireciona. Quando quiser migrar de vez para a arquitetura modular: trocar os `window.location.href = "Ferox.html"` por `play.html`/`admin.html` conforme o caso, e remover Ferox.html + os 3 arquivos legados.

## Serviços (`services/`)
- `market-data.js` — provider mock/websocket de cotações
- `asset-manager.js` — catálogo de ativos (estado local em localStorage)
- `trades-service.js` — placement + resolução + persistência de trades
- `affiliate-service.js` — queries e RPCs do painel de afiliados
- `admin-service.js` — queries, RPCs e realtime do painel admin

## Estilos (`styles/`)
- `tokens.css` — design tokens
- `landing.css`, `player.css`, `affiliate.css`, `admin.css`

## Banco de dados (`supabase/`)

**Ordem de execução** (rodar no Supabase SQL Editor):
1. `schema.sql` — base (profiles, clicks, referrals, deposits, payouts, postbacks, notifications) + helper `is_admin()` + RLS completo
2. `schema_affiliate.sql` — trades, views (`affiliate_stats_v`, `affiliate_leaderboard_v`), trigger de comissão, RPCs (`request_payout`, `attach_referral`, `track_click`)
3. `schema_admin.sql` — audit_logs, kyc_submissions, broadcasts, platform_settings, views agregadas (`admin_today_v`, `admin_daily_v`) e RPCs administrativas
4. `schema_support.sql` — support_tickets, ticket_messages, campaigns + RPCs `admin_reply_ticket` / `admin_set_ticket_status`

Todos os arquivos são **idempotentes** (seguros para re-rodar).

**Depois** de criar sua conta no app, promova-se a super_admin:
```sql
update public.profiles set role = 'super_admin' where email = 'voce@email.com';
```

**Realtime**: ativar no Dashboard em Database → Replication, tabelas: `profiles`, `deposits`, `payouts`, `trades`, `notifications`, `support_tickets`, `kyc_submissions`.

## Como rodar local
Por usar Babel standalone (não bundler), basta um servidor estático:
```bash
python3 -m http.server 8000
# ou
npx serve .
```
Abrir `http://localhost:8000/`.

## Deploy na Vercel

Já tem `vercel.json` configurado. O Vercel detecta automaticamente como projeto estático e serve os HTMLs direto.

**Passos:**
1. Faça push do repo (privado é OK) para o GitHub.
2. Em vercel.com → Add New → Project → Import Git Repository.
3. Aceite as configurações padrão (nada de build command).
4. Deploy.
5. Settings → Domains → adicione seu domínio comprado, siga as instruções de DNS.

**URLs limpas configuradas** (via `vercel.json`):
- `/` → landing (index.html)
- `/admin` → painel admin
- `/play` → login do trader
- `/app` → app pós-login (Ferox.html, legado)

**Arquivos auxiliares incluídos:**
- `favicon.svg` + `favicon.ico` — ícone da aba
- `og-image.png` (1200x630) — preview ao compartilhar link em redes sociais
- `robots.txt` — permite indexar só a landing
- `vercel.json` — rewrites, Content-Type pra `.jsx`, cache, headers de segurança
- `.gitignore`

**Por que `vercel.json` é importante:**
Por padrão, alguns deploys servem arquivos `.jsx` como `application/octet-stream`, e o navegador recusa executar. O `vercel.json` força `Content-Type: application/javascript` em `.jsx` — sem isso, página em branco em produção.

---

## Histórico de mudanças (backend)

### Primeira rodada — correções estruturais
1. **Recursão infinita em RLS** corrigida. `is_admin()` movida para `schema.sql` base; todas as policies usam ela em vez de subselects em `profiles`.
2. **Conflito de schemas duplicados** resolvido. `schema_realtime.sql` foi removido (criava `support_tickets`/`campaigns` com colunas diferentes do `schema_support.sql`). Partes úteis (UTM em clicks, views agregadas) migradas para os schemas oficiais.
3. **View `affiliate_stats_v` reescrita** — o JOIN antigo cruzava `referrals` e `deposits` pela data de `clicks`, gerando contagens erradas. Agora cada tabela é agregada por sua própria data via CTEs.
4. **`fix_rls_recursion.sql` removido** — virou patch desnecessário porque a correção já vem no schema base.
5. **Constraint única adicionada** em `referrals (affiliate_id, referred_user_id)`, exigido pelo `on conflict` da função `attach_referral`.
6. **Código morto removido** em `trades-service.js`.

### Segunda rodada — segurança e robustez
7. **Admin não conseguia aprovar pagamentos**. `deposits` e `payouts` ganharam policies `*_admin_update`. Como precaução, criadas as RPCs auditadas `admin_set_deposit_status` e `admin_set_payout_status` (substituem os updates diretos do admin-service). A RPC de payout devolve o saldo ao afiliado se o saque for rejeitado.
8. **Vazamento via views**. `affiliate_stats_v`, `admin_today_v` e `admin_daily_v` agora têm `with (security_invoker = true)`, respeitando RLS das tabelas base. `affiliate_leaderboard_v` ficou propositalmente sem (é ranking público — documentado no SQL).
9. **`set search_path = ''`** adicionado nas 16 funções `security definer`. Bloqueia ataques de hijacking de schema (anti-padrão sinalizado pelo linter do Supabase).
10. **Sanitização em `fetchUsers`**. Caracteres especiais do PostgREST (`,`, `(`, `)`, `%`, `_`) são escapados antes de entrar no filtro `or`. Limita também o tamanho do termo a 80 chars.
11. **Erros de update não são mais silenciados**. `setDepositStatus`, `setPayoutStatus` e `adminApprovePayout` agora chamam RPCs auditadas e lançam erro de verdade quando falham.
12. **`index.html`** ganhou um bloco comentado para rastrear cliques de afiliado na landing pública (opt-in — define `window.NX_TRACK_LANDING_CLICKS = true` ou descomenta o bloco).

## Cobertura de RLS (atual)

| Tabela | Quem lê | Quem escreve |
|---|---|---|
| profiles | dono + admin | dono (próprio campo) + admin |
| clicks | dono + admin | só via RPC `track_click` |
| referrals | afiliado + indicado + admin | só via RPC `attach_referral` |
| deposits | dono + afiliado + admin | dono (insert), admin (update via RPC) |
| payouts | dono + admin | dono (insert via RPC), admin (update via RPC) |
| postbacks | dono + admin | dono (CRUD) + admin |
| notifications | dono | dono (read), trigger/RPC (insert) |
| trades | dono + admin | dono (insert) |
| audit_logs | admin | só via RPCs |
| kyc_submissions | dono + admin | dono (insert), admin (update via RPC) |
| broadcasts | todos (leitura) + admin (CRUD) | admin via RPC |
| platform_settings | todos (leitura) + admin (CRUD) | admin via RPC |
| campaigns | admin | admin |
| support_tickets | dono + admin | dono (insert), admin (update via RPC) |
| ticket_messages | participantes do ticket + admin | participantes (insert) + admin via RPC |

## RPCs disponíveis

**Públicas (anon + authenticated)**
- `track_click(p_code, p_source, p_geo) → text` — registra clique de afiliado

**Autenticadas**
- `request_payout(p_amount, p_method, p_destination) → uuid` — solicita saque (valida saldo, debita, cria payout)
- `attach_referral(p_code) → uuid` — vincula código de referral ao usuário recém-cadastrado

**Admin (qualquer admin/super_admin)**
- `admin_adjust_balance(p_user_id, p_delta, p_reason) → boolean`
- `admin_set_user_status(p_user_id, p_status, p_reason) → boolean`
- `admin_set_user_tags(p_user_id, p_tags) → boolean`
- `admin_send_broadcast(p_title, p_body, p_audience) → uuid`
- `admin_set_setting(p_key, p_value) → boolean`
- `admin_review_kyc(p_kyc_id, p_status, p_notes) → boolean`
- `admin_set_deposit_status(p_deposit_id, p_status) → boolean`
- `admin_set_payout_status(p_payout_id, p_status, p_notes) → boolean`
- `admin_reply_ticket(p_ticket_id, p_body) → bigint`
- `admin_set_ticket_status(p_ticket_id, p_status) → boolean`

Toda ação administrativa grava em `audit_logs`. Notifica o usuário afetado em `notifications` quando aplicável.
