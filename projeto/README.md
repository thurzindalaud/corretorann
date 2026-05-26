# Ferox

Plataforma de trading premium para forex, cripto e commodities. Stack 100% client-side (HTML + React via CDN + Babel standalone) com backend Supabase (PostgreSQL + RLS + Realtime).

## Estrutura

- `index.html` — landing pública
- `play.html` — login/cadastro do trader
- `admin.html` — painel administrativo
- `Ferox.html` — app pós-login (versão legada, ainda em uso)
- `components/` — componentes React (sem build, usam Babel standalone)
- `services/` — clientes de domínio (market data, trades, afiliados, admin)
- `styles/` — CSS (tokens, landing, player, admin, affiliate)
- `supabase/` — schemas SQL (rodar em ordem: schema → affiliate → admin → support)

Detalhes completos em `ESTRUTURA.md`.

## Rodar local

```bash
python3 -m http.server 8000
# ou
npx serve .
```

Abrir `http://localhost:8000/`.

## Deploy na Vercel

O projeto já vem com `vercel.json` configurado. Steps:

1. Faça push deste repo (privado ou público) para o GitHub.
2. Em vercel.com → Add New → Project → Import Git Repository.
3. Aceite as configurações padrão (não precisa build command, é estático).
4. Deploy.

Depois, em **Settings → Domains**, adicione seu domínio comprado e siga as instruções de DNS do Vercel (geralmente um A record para `76.76.21.21` ou CNAME para `cname.vercel-dns.com`).

## Backend (Supabase)

Crie um projeto em supabase.com, abra o SQL Editor e rode os 4 arquivos em ordem:

1. `supabase/schema.sql`
2. `supabase/schema_affiliate.sql`
3. `supabase/schema_admin.sql`
4. `supabase/schema_support.sql`

Depois de criar sua primeira conta no app, promova-se a admin no SQL Editor:

```sql
update public.profiles set role = 'super_admin' where email = 'voce@email.com';
```

Realtime: ative no Dashboard → Database → Replication, marcando: `profiles`, `deposits`, `payouts`, `trades`, `notifications`, `support_tickets`, `kyc_submissions`.

A URL e a chave anon do Supabase estão hardcoded em `components/supabase-client.jsx` — se trocar de projeto, ajuste lá.
