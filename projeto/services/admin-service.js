// services/admin-service.js
// REAL Admin service — connects to Supabase (PostgreSQL + RLS + Realtime + RPC).
// Zero mocks. When data isn't there, queries return zeros / empty arrays.

(function() {
  function sb() { return window.NX?.getSupabase?.(); }
  function role() { return window.NX_PROFILE?.role; }
  function isAdmin() { return ["admin","super_admin"].includes(role()); }

  // ────────────────────────────────────────────────────────────────────────────
  // DATE HELPERS
  // ────────────────────────────────────────────────────────────────────────────
  const startOfToday = () => { const d = new Date(); d.setHours(0,0,0,0); return d.toISOString(); };
  const startOfYesterday = () => { const d = new Date(); d.setDate(d.getDate()-1); d.setHours(0,0,0,0); return d.toISOString(); };
  const endOfYesterday = () => { const d = new Date(); d.setHours(0,0,0,0); return d.toISOString(); };
  const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d.toISOString(); };
  const minus = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const sum = (arr, k) => (arr || []).reduce((s, r) => s + (Number(r[k]) || 0), 0);

  function pctDelta(now, prev) {
    if (!prev || prev === 0) return now > 0 ? 100 : 0;
    return ((now - prev) / prev) * 100;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // DASHBOARD OVERVIEW — ALL REAL
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchOverview() {
    const c = sb(); if (!c) return emptyOverview();
    const today = startOfToday();
    const ystd = startOfYesterday();
    const monthStart = startOfMonth();
    const onlineCutoff = minus(1/24/12); // last 5 min

    try {
      const [
        usersTotal, usersOnline, newToday, newYstd,
        depToday, depYstd, depMonth, depPending,
        wdPending, wdToday, wdMonth,
        tradesToday, tradesYstd,
        ticketsOpen, kycPending,
        affilTotal,
      ] = await Promise.all([
        c.from("profiles").select("id", { count: "exact", head: true }),
        c.from("profiles").select("id", { count: "exact", head: true }).gte("updated_at", onlineCutoff),
        c.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", today),
        c.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", ystd).lt("created_at", today),
        c.from("deposits").select("amount, commission_paid").eq("status", "approved").gte("approved_at", today),
        c.from("deposits").select("amount, commission_paid").eq("status", "approved").gte("approved_at", ystd).lt("approved_at", today),
        c.from("deposits").select("amount, commission_paid").eq("status", "approved").gte("approved_at", monthStart),
        c.from("deposits").select("id, amount", { count: "exact" }).eq("status", "pending"),
        c.from("payouts").select("id, amount", { count: "exact" }).eq("status", "pending"),
        c.from("payouts").select("amount").eq("status", "paid").gte("processed_at", today),
        c.from("payouts").select("amount").eq("status", "paid").gte("processed_at", monthStart),
        c.from("trades").select("amount, profit, status").gte("closed_at", today),
        c.from("trades").select("amount, profit, status").gte("closed_at", ystd).lt("closed_at", today),
        safeQuery(c, "support_tickets", q => q.select("id", { count: "exact", head: true }).neq("status", "closed")),
        c.from("kyc_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
        c.from("profiles").select("id", { count: "exact", head: true }).eq("role", "affiliate"),
      ]);

      const dep_today_val = sum(depToday.data, "amount");
      const dep_ystd_val = sum(depYstd.data, "amount");
      const dep_month_val = sum(depMonth.data, "amount");
      const commission_today = sum(depToday.data, "commission_paid");
      const wd_today_val = sum(wdToday.data, "amount");
      const wd_month_val = sum(wdMonth.data, "amount");

      const volume_today = sum(tradesToday.data, "amount");
      const volume_ystd = sum(tradesYstd.data, "amount");
      const wonToday = (tradesToday.data || []).filter(t => t.status === "won");
      const lostToday = (tradesToday.data || []).filter(t => t.status === "lost");
      // House P&L = stake from losing trades − payout on winning trades
      const house_today = sum(lostToday, "amount") - sum(wonToday, "profit");
      const profit_today = house_today - commission_today; // net of affiliate commissions

      // New users: yesterday count + delta
      const new_today_n = newToday.count || 0;
      const new_ystd_n = newYstd.count || 0;

      return {
        users_total: usersTotal.count || 0,
        users_online: usersOnline.count || 0,
        new_today: new_today_n,
        new_delta_pct: pctDelta(new_today_n, new_ystd_n),

        deposits_today: dep_today_val,
        dep_delta_pct: pctDelta(dep_today_val, dep_ystd_val),
        deposits_month: dep_month_val,
        deposits_pending: depPending.count || 0,
        deposits_pending_val: sum(depPending.data, "amount"),

        withdrawals_today: wd_today_val,
        withdrawals_month: wd_month_val,
        withdrawals_pending: wdPending.count || 0,
        withdrawals_pending_val: sum(wdPending.data, "amount"),

        volume_today: volume_today,
        vol_delta_pct: pctDelta(volume_today, volume_ystd),
        trades_today: (tradesToday.data || []).length,
        win_rate_today: (tradesToday.data || []).length
          ? wonToday.length / (tradesToday.data.length) * 100
          : 0,

        house_today,
        profit_today,
        commission_today,

        // Lifetime / month aggregates
        net_balance_in_platform: dep_month_val - wd_month_val,

        tickets_open: ticketsOpen?.count || 0,
        kyc_pending: kycPending.count || 0,
        affiliates_total: affilTotal.count || 0,
      };
    } catch (e) {
      console.warn("fetchOverview", e);
      return emptyOverview();
    }
  }

  function emptyOverview() {
    return {
      users_total: 0, users_online: 0, new_today: 0, new_delta_pct: 0,
      deposits_today: 0, dep_delta_pct: 0, deposits_month: 0, deposits_pending: 0, deposits_pending_val: 0,
      withdrawals_today: 0, withdrawals_month: 0, withdrawals_pending: 0, withdrawals_pending_val: 0,
      volume_today: 0, vol_delta_pct: 0, trades_today: 0, win_rate_today: 0,
      house_today: 0, profit_today: 0, commission_today: 0, net_balance_in_platform: 0,
      tickets_open: 0, kyc_pending: 0, affiliates_total: 0,
    };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // TIME SERIES — for charts
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchGrowthSeries(days = 30) {
    const c = sb(); if (!c) return { labels: [], deposits: [], profit: [] };
    const from = minus(days);
    const [{ data: dep }, { data: trades }] = await Promise.all([
      c.from("deposits").select("amount, commission_paid, approved_at").eq("status", "approved").gte("approved_at", from),
      c.from("trades").select("amount, profit, status, closed_at").gte("closed_at", from),
    ]);
    const buckets = {}; // date -> {dep, profit}
    for (let i = days; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const k = d.toISOString().slice(0, 10);
      buckets[k] = { dep: 0, profit: 0 };
    }
    (dep || []).forEach(d => {
      const k = (d.approved_at || "").slice(0, 10);
      if (buckets[k]) {
        buckets[k].dep += Number(d.amount) || 0;
        buckets[k].profit -= Number(d.commission_paid) || 0;
      }
    });
    (trades || []).forEach(t => {
      const k = (t.closed_at || "").slice(0, 10);
      if (buckets[k]) {
        if (t.status === "lost") buckets[k].profit += Number(t.amount) || 0;
        else if (t.status === "won") buckets[k].profit -= Number(t.profit) || 0;
      }
    });
    const entries = Object.entries(buckets);
    return {
      labels: entries.map(([k]) => k.slice(8, 10) + "/" + k.slice(5, 7)),
      deposits: entries.map(([, v]) => v.dep),
      profit: entries.map(([, v]) => v.profit),
    };
  }

  async function fetchAssetBreakdown(days = 30) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("trades").select("asset, amount").gte("closed_at", minus(days));
    const map = {};
    (data || []).forEach(t => {
      const k = classOfAsset(t.asset || "");
      map[k] = (map[k] || 0) + (Number(t.amount) || 0);
    });
    const total = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    const colors = {
      Forex: "#00d68f", Cripto: "#41d4ff", Commodities: "#8b5cf6",
      "Índices": "#f5b94a", Ações: "#ff4d6d", OTC: "#5b8aff", Outros: "#5a6275",
    };
    return Object.entries(map).map(([label, value]) => ({
      label, value: Math.round((value / total) * 100), amount: value,
      color: colors[label] || "#5a6275",
    })).sort((a, b) => b.value - a.value);
  }

  function classOfAsset(a) {
    const s = a.toUpperCase();
    if (/\bOTC\b/.test(s)) return "OTC";
    if (/(BTC|ETH|SOL|XRP|ADA|DOGE|USDT|USDC|MATIC|LTC)/.test(s)) return "Cripto";
    if (/(XAU|XAG|OIL|GAS|GOLD|SILVER)/.test(s)) return "Commodities";
    if (/(SPX|NDX|DJI|DAX|UK100|NDQ|IBOV)/.test(s)) return "Índices";
    if (/(USD|EUR|GBP|JPY|BRL|CHF|AUD|NZD|CAD)/.test(s)) return "Forex";
    if (/(AAPL|TSLA|MSFT|GOOG|AMZN|META|NFLX)/.test(s)) return "Ações";
    return "Outros";
  }

  async function fetchHourlyHeatmap() {
    const c = sb(); if (!c) return new Array(24 * 7).fill(0);
    const { data } = await c.from("trades").select("closed_at").gte("closed_at", minus(7));
    const grid = new Array(24 * 7).fill(0);
    (data || []).forEach(t => {
      const d = new Date(t.closed_at);
      const dow = (d.getDay() + 6) % 7; // mon=0..sun=6
      const hr = d.getHours();
      grid[hr * 7 + dow] += 1;
    });
    const max = Math.max(...grid, 1);
    return grid.map(v => v / max);
  }

  async function fetchLiveOps(limit = 15) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("trades")
      .select("id, amount, profit, status, asset, payout_pct, closed_at, user:profiles!trades_user_id_fkey(full_name, email)")
      .order("closed_at", { ascending: false }).limit(limit);
    return (data || []).map(t => ({
      id: t.id,
      user: t.user?.full_name || t.user?.email?.split("@")[0] || "Trader",
      email: t.user?.email,
      asset: t.asset,
      amount: t.amount,
      win: t.status === "won",
      payout: t.payout_pct,
      profit: t.profit,
      time: t.closed_at,
    }));
  }

  // ────────────────────────────────────────────────────────────────────────────
  // USERS
  // ────────────────────────────────────────────────────────────────────────────
  // Escapa caracteres especiais do PostgREST em valores de filtro `or`.
  // PostgREST trata `,` e `()` como sintaxe, e `%`/`_` como wildcards em `ilike`.
  function escapeForOr(s) {
    return String(s).replace(/[\\%_,()]/g, ch => "\\" + ch);
  }

  async function fetchUsers({ q, status, role: roleFilter, tier, limit = 200 } = {}) {
    const c = sb(); if (!c) return [];
    let query = c.from("profiles").select("*").order("created_at", { ascending: false }).limit(limit);
    if (status) query = query.eq("status", status);
    if (roleFilter) query = query.eq("role", roleFilter);
    if (tier) query = query.eq("tier", tier);
    if (q) {
      const safe = escapeForOr(q.trim()).slice(0, 80);
      if (safe) query = query.or(`email.ilike.%${safe}%,full_name.ilike.%${safe}%`);
    }
    const { data, error } = await query;
    if (error) console.warn(error);
    return data || [];
  }

  async function fetchUserDetails(userId) {
    const c = sb(); if (!c) return null;
    const [{ data: profile }, { data: trades }, { data: deposits }, { data: payouts }, { data: referrals }] = await Promise.all([
      c.from("profiles").select("*").eq("id", userId).single(),
      c.from("trades").select("*").eq("user_id", userId).order("closed_at", { ascending: false }).limit(30),
      c.from("deposits").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
      c.from("payouts").select("*").eq("affiliate_id", userId).order("requested_at", { ascending: false }).limit(30),
      c.from("referrals").select("*, referred:profiles!referrals_referred_user_id_fkey(email,full_name)").eq("affiliate_id", userId).limit(50),
    ]);
    return { profile, trades: trades || [], deposits: deposits || [], payouts: payouts || [], referrals: referrals || [] };
  }

  async function adjustBalance(userId, delta, reason) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("admin_adjust_balance", { p_user_id: userId, p_delta: delta, p_reason: reason });
    if (error) throw new Error(translate(error)); return data;
  }
  async function setUserStatus(userId, status, reason) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("admin_set_user_status", { p_user_id: userId, p_status: status, p_reason: reason });
    if (error) throw new Error(translate(error)); return data;
  }
  async function setUserTags(userId, tags) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("admin_set_user_tags", { p_user_id: userId, p_tags: tags });
    if (error) throw new Error(translate(error)); return data;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // FINANCIAL
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchDeposits({ status, limit = 100 } = {}) {
    const c = sb(); if (!c) return [];
    let q = c.from("deposits").select("*, user:profiles!deposits_user_id_fkey(email,full_name)")
              .order("created_at", { ascending: false }).limit(limit);
    if (status) q = q.eq("status", status);
    const { data } = await q; return data || [];
  }
  async function setDepositStatus(id, status) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.rpc("admin_set_deposit_status", { p_deposit_id: id, p_status: status });
    if (error) throw new Error(translate(error));
  }
  async function fetchPayouts({ status, limit = 100 } = {}) {
    const c = sb(); if (!c) return [];
    let q = c.from("payouts").select("*, affiliate:profiles(email,full_name)")
              .order("requested_at", { ascending: false }).limit(limit);
    if (status) q = q.eq("status", status);
    const { data } = await q; return data || [];
  }
  async function setPayoutStatus(id, status, notes) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.rpc("admin_set_payout_status", { p_payout_id: id, p_status: status, p_notes: notes || null });
    if (error) throw new Error(translate(error));
  }

  async function fetchGatewayBreakdown(days = 30) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("deposits").select("method, amount").eq("status", "approved").gte("approved_at", minus(days));
    const map = {};
    (data || []).forEach(d => {
      const k = d.method || "outros";
      map[k] = (map[k] || 0) + (Number(d.amount) || 0);
    });
    const total = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    const colors = { pix: "#32bcad", card: "#1a1f71", crypto: "#f7931a", usdt: "#26a17b", boleto: "#1e88e5" };
    return Object.entries(map).map(([k, v]) => ({
      label: k.charAt(0).toUpperCase() + k.slice(1),
      key: k, amount: v, pct: Math.round((v / total) * 100),
      color: colors[k.toLowerCase()] || "#5a6275",
    })).sort((a, b) => b.amount - a.amount);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // AFFILIATES
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchLeaderboard(limit = 100) {
    const c = sb(); if (!c) return [];
    const { data, error } = await c.from("affiliate_leaderboard_v").select("*").limit(limit);
    if (error) console.warn("leaderboard", error);
    return data || [];
  }
  async function fetchAffiliateKPIs() {
    const c = sb(); if (!c) return { affiliates: 0, paid_month: 0, conversions: 0, cpa: 0 };
    const monthStart = startOfMonth();
    const [{ count: affiliates }, { data: paid }, { count: conversions }] = await Promise.all([
      c.from("profiles").select("id", { count: "exact", head: true }).eq("role", "affiliate"),
      c.from("deposits").select("commission_paid").eq("status", "approved").gte("approved_at", monthStart),
      c.from("referrals").select("id", { count: "exact", head: true }).gte("created_at", monthStart),
    ]);
    const paidSum = sum(paid, "commission_paid");
    return { affiliates: affiliates || 0, paid_month: paidSum, conversions: conversions || 0,
             cpa: conversions ? paidSum / conversions : 0 };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // TRADES (operations table)
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchTrades({ limit = 200, asset, outcome } = {}) {
    const c = sb(); if (!c) return [];
    let q = c.from("trades")
      .select("*, user:profiles!trades_user_id_fkey(email,full_name)")
      .order("closed_at", { ascending: false }).limit(limit);
    if (asset) q = q.ilike("asset", `%${asset}%`);
    if (outcome) q = q.eq("status", outcome);
    const { data } = await q;
    return data || [];
  }

  // ────────────────────────────────────────────────────────────────────────────
  // BROADCASTS / NOTIFICATIONS
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchBroadcasts(limit = 50) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("broadcasts").select("*").order("sent_at", { ascending: false }).limit(limit);
    return data || [];
  }
  async function sendBroadcast({ title, body, audience }) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("admin_send_broadcast", { p_title: title, p_body: body, p_audience: audience || "all" });
    if (error) throw new Error(translate(error)); return data;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // SETTINGS
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchSettings() {
    const c = sb(); if (!c) return {};
    const { data } = await c.from("platform_settings").select("*");
    return Object.fromEntries((data || []).map(s => [s.key, s]));
  }
  async function setSetting(key, value) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.rpc("admin_set_setting", { p_key: key, p_value: value });
    if (error) throw new Error(translate(error));
  }

  // ────────────────────────────────────────────────────────────────────────────
  // KYC
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchKyc({ status = "pending", limit = 100 } = {}) {
    const c = sb(); if (!c) return [];
    let q = c.from("kyc_submissions")
      .select("*, user:profiles!kyc_submissions_user_id_fkey(email,full_name)")
      .order("created_at", { ascending: false }).limit(limit);
    if (status) q = q.eq("status", status);
    const { data } = await q; return data || [];
  }
  async function reviewKyc(id, status, notes) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.rpc("admin_review_kyc", { p_kyc_id: id, p_status: status, p_notes: notes });
    if (error) throw new Error(translate(error));
  }

  // ────────────────────────────────────────────────────────────────────────────
  // LOGS / AUDIT
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchLogs({ action, limit = 200 } = {}) {
    const c = sb(); if (!c) return [];
    let q = c.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(limit);
    if (action) q = q.eq("action", action);
    const { data } = await q; return data || [];
  }

  // ────────────────────────────────────────────────────────────────────────────
  // TICKETS (support)
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchTickets({ status, limit = 100 } = {}) {
    const c = sb(); if (!c) return [];
    const result = await safeQuery(c, "support_tickets", q => {
      let qq = q.select("*, user:profiles!support_tickets_user_id_fkey(email,full_name)")
                .order("created_at", { ascending: false }).limit(limit);
      if (status) qq = qq.eq("status", status);
      return qq;
    });
    return result?.data || [];
  }

  async function fetchTicketMessages(ticketId) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("ticket_messages")
      .select("*, author:profiles!ticket_messages_author_id_fkey(full_name,email)")
      .eq("ticket_id", ticketId).order("created_at", { ascending: true });
    return data || [];
  }
  async function replyTicket(ticketId, body) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("admin_reply_ticket", { p_ticket_id: ticketId, p_body: body });
    if (error) throw new Error(translate(error)); return data;
  }
  async function setTicketStatus(ticketId, status) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.rpc("admin_set_ticket_status", { p_ticket_id: ticketId, p_status: status });
    if (error) throw new Error(translate(error));
  }

  // ────────────────────────────────────────────────────────────────────────────
  // CAMPAIGNS / MARKETING
  // ────────────────────────────────────────────────────────────────────────────
  async function fetchCampaigns() {
    const c = sb(); if (!c) return [];
    const result = await safeQuery(c, "campaigns", q => q.select("*").order("created_at", { ascending: false }));
    return result?.data || [];
  }

  // ────────────────────────────────────────────────────────────────────────────
  // REALTIME — subscribe to table changes
  // ────────────────────────────────────────────────────────────────────────────
  function subscribe(table, cb) {
    const c = sb(); if (!c) return () => {};
    const ch = c.channel("adm_" + table + "_" + Math.random().toString(36).slice(2,6))
      .on("postgres_changes", { event: "*", schema: "public", table }, cb)
      .subscribe();
    return () => c.removeChannel(ch);
  }

  // Subscribe to multiple at once with single callback (debounced)
  function subscribeMany(tables, cb, debounceMs = 1500) {
    const c = sb(); if (!c) return () => {};
    let timer = null;
    const fire = () => { clearTimeout(timer); timer = setTimeout(cb, debounceMs); };
    const channels = tables.map(t =>
      c.channel("adm_multi_" + t + "_" + Math.random().toString(36).slice(2,6))
        .on("postgres_changes", { event: "*", schema: "public", table: t }, fire)
        .subscribe()
    );
    return () => { clearTimeout(timer); channels.forEach(ch => c.removeChannel(ch)); };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ────────────────────────────────────────────────────────────────────────────
  // Run a query, swallow missing-table errors gracefully
  async function safeQuery(c, tableName, build) {
    try {
      const q = build(c.from(tableName));
      const r = await q;
      if (r.error && /relation .* does not exist|schema cache/i.test(r.error.message || "")) return null;
      return r;
    } catch (e) { return null; }
  }

  function translate(err) {
    const m = (err && err.message) || "";
    if (m.includes("not_admin")) return "Sem permissão";
    if (m.includes("invalid_status")) return "Status inválido";
    if (m.includes("insufficient_balance")) return "Saldo insuficiente";
    return m || "Erro desconhecido";
  }

  // Touch profile.updated_at to track presence (call once per minute on admin)
  function heartbeat() {
    const c = sb(); const me = window.NX_PROFILE; if (!c || !me) return;
    c.from("profiles").update({ updated_at: new Date().toISOString() }).eq("id", me.id).then(()=>{});
  }

  window.AdminService = {
    isAdmin,
    fetchOverview,
    fetchGrowthSeries, fetchAssetBreakdown, fetchHourlyHeatmap, fetchLiveOps,
    fetchUsers, fetchUserDetails, adjustBalance, setUserStatus, setUserTags,
    fetchDeposits, setDepositStatus, fetchPayouts, setPayoutStatus, fetchGatewayBreakdown,
    fetchLeaderboard, fetchAffiliateKPIs,
    fetchTrades,
    fetchBroadcasts, sendBroadcast,
    fetchSettings, setSetting,
    fetchKyc, reviewKyc,
    fetchLogs,
    fetchTickets, fetchTicketMessages, replyTicket, setTicketStatus, fetchCampaigns,
    subscribe, subscribeMany,
    heartbeat,
  };
})();
