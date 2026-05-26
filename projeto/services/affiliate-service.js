// services/affiliate-service.js
// High-level queries + realtime subscriptions for the affiliate panel.
// Loading/error states are explicit so UI can render skeletons cleanly.

(function() {
  function sb() { return window.NX?.getSupabase?.(); }
  function uid() { return window.NX_SESSION?.user?.id; }

  // ===== STATS =====
  async function fetchOverview({ days = 30 } = {}) {
    const c = sb(); if (!c) return null;
    const me = uid(); if (!me) return null;
    const since = new Date(Date.now() - days * 86400000).toISOString();

    const [clicks, refs, deps, pays] = await Promise.all([
      c.from("clicks").select("id, created_at", { count: "exact" }).eq("affiliate_id", me).gte("created_at", since),
      c.from("referrals").select("id, status, first_deposit_at, lifetime_commission", { count: "exact" }).eq("affiliate_id", me),
      c.from("deposits").select("amount, commission_paid, status, created_at").eq("affiliate_id", me).gte("created_at", since),
      c.from("payouts").select("amount, status, requested_at").eq("affiliate_id", me).order("requested_at", { ascending: false }).limit(20),
    ]);

    const approvedDeps = (deps.data || []).filter(d => d.status === "approved");
    const ftdCount = (refs.data || []).filter(r => r.first_deposit_at).length;

    return {
      clicks: clicks.count || 0,
      referrals: refs.count || 0,
      ftds: ftdCount,
      deposits_count: approvedDeps.length,
      deposits_volume: approvedDeps.reduce((s, d) => s + +d.amount, 0),
      commission_total: approvedDeps.reduce((s, d) => s + +(d.commission_paid || 0), 0),
      pending_payouts: (pays.data || []).filter(p => p.status === "pending").reduce((s,p) => s+ +p.amount, 0),
      lifetime_payouts: (pays.data || []).filter(p => p.status === "paid").reduce((s,p) => s+ +p.amount, 0),
    };
  }

  async function fetchDailySeries({ days = 30 } = {}) {
    const c = sb(); if (!c) return [];
    const me = uid(); if (!me) return [];
    const { data, error } = await c.from("affiliate_stats_v")
      .select("*").eq("affiliate_id", me)
      .gte("day", new Date(Date.now() - days * 86400000).toISOString().slice(0, 10))
      .order("day");
    if (error) { console.warn("daily series", error); return []; }
    return data || [];
  }

  async function fetchReferrals({ limit = 50 } = {}) {
    const c = sb(); if (!c) return [];
    const me = uid(); if (!me) return [];
    const { data } = await c.from("referrals")
      .select("id, status, first_deposit_at, total_deposits, lifetime_commission, created_at, referred_user_id, profile:profiles!referrals_referred_user_id_fkey(email,full_name,country)")
      .eq("affiliate_id", me)
      .order("created_at", { ascending: false })
      .limit(limit);
    return data || [];
  }

  async function fetchPayouts() {
    const c = sb(); if (!c) return [];
    const me = uid(); if (!me) return [];
    const { data } = await c.from("payouts").select("*").eq("affiliate_id", me).order("requested_at", { ascending: false });
    return data || [];
  }

  async function fetchLeaderboard({ limit = 50 } = {}) {
    const c = sb(); if (!c) return [];
    const { data } = await c.from("affiliate_leaderboard_v").select("*").limit(limit);
    return data || [];
  }

  async function fetchNotifications({ limit = 30 } = {}) {
    const c = sb(); if (!c) return [];
    const me = uid(); if (!me) return [];
    const { data } = await c.from("notifications")
      .select("id, type, title, message, read, created_at")
      .eq("user_id", me).order("created_at", { ascending: false }).limit(limit);
    return data || [];
  }

  async function markNotificationsRead() {
    const c = sb(); if (!c) return;
    const me = uid(); if (!me) return;
    await c.from("notifications").update({ read: true }).eq("user_id", me).eq("read", false);
  }

  async function fetchPostbacks() {
    const c = sb(); if (!c) return [];
    const me = uid(); if (!me) return [];
    const { data } = await c.from("postbacks")
      .select("id, event, url, method, active, created_at")
      .eq("affiliate_id", me).order("created_at", { ascending: false });
    return data || [];
  }

  async function myRank() {
    const me = uid(); if (!me) return null;
    const board = await fetchLeaderboard({ limit: 100 });
    const idx = board.findIndex(r => r.id === me);
    return { position: idx >= 0 ? idx + 1 : null, total: board.length, board };
  }

  // ===== ACTIONS =====
  async function createPostback({ event, url, method = "GET" }) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const me = uid(); if (!me) throw new Error("Não autenticado");
    const { data, error } = await c.from("postbacks")
      .insert({ affiliate_id: me, event, url, method, active: true })
      .select().single();
    if (error) throw new Error(translateError(error));
    return data;
  }

  async function setPostbackActive(id, active) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.from("postbacks").update({ active }).eq("id", id);
    if (error) throw new Error(translateError(error));
  }

  async function deletePostback(id) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.from("postbacks").delete().eq("id", id);
    if (error) throw new Error(translateError(error));
  }

  async function updateProfile(patch) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const me = uid(); if (!me) throw new Error("Não autenticado");
    const allowed = {};
    ["full_name", "country", "payout_method", "payout_address"].forEach(k => {
      if (patch[k] !== undefined) allowed[k] = patch[k];
    });
    const { data, error } = await c.from("profiles")
      .update(allowed).eq("id", me).select().single();
    if (error) throw new Error(translateError(error));
    return data;
  }

  async function changePassword(newPassword) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { error } = await c.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message || "Erro ao alterar senha");
  }

  async function requestPayout({ amount, method, destination }) {
    const c = sb(); if (!c) throw new Error("Não autenticado");
    const { data, error } = await c.rpc("request_payout", { p_amount: amount, p_method: method, p_destination: destination });
    if (error) throw new Error(translateError(error));
    return data;
  }

  async function attachReferralCode(code) {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.rpc("attach_referral", { p_code: code });
    if (error) console.warn("attach_referral", error);
    return data;
  }

  async function trackClick(code, source = "direct") {
    const c = sb(); if (!c) return null;
    const { data } = await c.rpc("track_click", { p_code: code, p_source: source, p_geo: null });
    return data;
  }

  // ===== REALTIME =====
  /** Subscribe to changes in the user's own tables. Returns unsubscribe(). */
  function subscribe(onChange) {
    const c = sb(); if (!c) return () => {};
    const me = uid(); if (!me) return () => {};
    const channel = c
      .channel("aff_" + me)
      .on("postgres_changes", { event: "*", schema: "public", table: "deposits", filter: `affiliate_id=eq.${me}` }, () => onChange("deposits"))
      .on("postgres_changes", { event: "*", schema: "public", table: "referrals", filter: `affiliate_id=eq.${me}` }, () => onChange("referrals"))
      .on("postgres_changes", { event: "*", schema: "public", table: "payouts", filter: `affiliate_id=eq.${me}` }, () => onChange("payouts"))
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${me}` }, () => onChange("profile"))
      .subscribe();
    return () => c.removeChannel(channel);
  }

  function translateError(err) {
    const m = (err && err.message) || "";
    if (m.includes("insufficient_balance")) return "Saldo insuficiente";
    if (m.includes("invalid_amount")) return "Valor inválido";
    if (m.includes("not_authenticated")) return "Sessão expirada";
    return m || "Erro desconhecido";
  }

  window.AffiliateService = {
    fetchOverview, fetchDailySeries, fetchReferrals, fetchPayouts, fetchLeaderboard,
    fetchNotifications, markNotificationsRead, fetchPostbacks, myRank,
    createPostback, setPostbackActive, deletePostback, updateProfile, changePassword,
    requestPayout, attachReferralCode, trackClick, subscribe,
  };
})();
