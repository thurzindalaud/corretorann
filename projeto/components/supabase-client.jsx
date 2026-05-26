// Supabase client — singleton wrapper
// Project: dozvuqjpbtprkfzkvslr.supabase.co
const SUPABASE_URL = "https://dozvuqjpbtprkfzkvslr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_6fxo7P1hg2Or2TAtV7t0eA_rb6T6tI7";

// Persist ?ref= / ?src= on any page that loads this client, so signup can attach
// the referral once the user reaches the platform (Ferox.html does the attach).
try {
  const _u = new URL(window.location.href);
  const _ref = _u.searchParams.get("ref");
  if (_ref) localStorage.setItem("nx_ref_code", _ref);
  const _src = _u.searchParams.get("src");
  if (_src) localStorage.setItem("nx_ref_src", _src);
} catch (e) {}

let _sb = null;
function getSupabase() {
  if (_sb) return _sb;
  if (typeof window === "undefined") return null;
  // Supabase v2 UMD exposes window.supabase with createClient
  const sb = window.supabase;
  if (!sb || !sb.createClient) {
    console.warn("Supabase library not loaded yet");
    return null;
  }
  _sb = sb.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storage: window.localStorage, storageKey: "nx_sb_auth" },
  });
  return _sb;
}

// Wait helper — retries up to 3s
async function ensureSupabase() {
  for (let i = 0; i < 30; i++) {
    const sb = getSupabase();
    if (sb) return sb;
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error("Não foi possível conectar ao Supabase. Verifique sua conexão.");
}

// ===== AUTH =====
async function signUpEmail({ email, password, fullName, country }) {
  const sb = await ensureSupabase();
  const { data, error } = await sb.auth.signUp({
    email, password,
    options: { data: { full_name: fullName, country: country || "BR" } },
  });
  if (error) throw error;
  return data;
}
async function signInEmail({ email, password }) {
  const sb = await ensureSupabase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
async function signOut() {
  const sb = await ensureSupabase().catch(()=>null); if (!sb) return;
  await sb.auth.signOut();
}
async function resetPassword(email) {
  const sb = await ensureSupabase();
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) throw error;
}
async function getSession() {
  const sb = await ensureSupabase().catch(()=>null); if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data?.session || null;
}
function onAuthChange(cb) {
  const sb = getSupabase(); if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data?.subscription?.unsubscribe?.();
}

// ===== PROFILE =====
async function fetchProfile(userId) {
  const sb = getSupabase(); if (!sb) return null;
  const { data, error } = await sb.from("profiles").select("*").eq("id", userId).single();
  if (error) { console.error("fetchProfile", error); return null; }
  return data;
}
async function updateProfile(userId, patch) {
  const sb = getSupabase(); if (!sb) throw new Error("Supabase not initialized");
  const { data, error } = await sb.from("profiles").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", userId).select().single();
  if (error) throw error;
  return data;
}

// ===== STATS (queries used by panel) =====
async function fetchAffiliateStats(affiliateId, dateFrom, dateTo) {
  const sb = getSupabase(); if (!sb) return null;
  const since = dateFrom || new Date(Date.now() - 60*24*3600*1000).toISOString();
  const until = dateTo   || new Date().toISOString();
  const [clicks, referrals, deposits] = await Promise.all([
    sb.from("clicks").select("id, created_at, converted").eq("affiliate_id", affiliateId).gte("created_at", since).lte("created_at", until),
    sb.from("referrals").select("id, status, first_deposit_at, total_deposits, lifetime_commission, created_at").eq("affiliate_id", affiliateId).gte("created_at", since).lte("created_at", until),
    sb.from("deposits").select("id, amount, commission_paid, status, created_at").eq("affiliate_id", affiliateId).eq("status","approved").gte("created_at", since).lte("created_at", until),
  ]);
  return {
    clicks: clicks.data || [],
    referrals: referrals.data || [],
    deposits: deposits.data || [],
  };
}
async function fetchPayouts(affiliateId) {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("payouts").select("*").eq("affiliate_id", affiliateId).order("requested_at", { ascending: false });
  return data || [];
}
async function fetchSubAffiliates(affiliateId) {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("referrals").select("*, profile:profiles!referrals_referred_user_id_fkey(email,country,created_at)").eq("affiliate_id", affiliateId).order("created_at", { ascending: false });
  return data || [];
}
async function fetchPostbacks(affiliateId) {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("postbacks").select("*").eq("affiliate_id", affiliateId).order("created_at", { ascending: false });
  return data || [];
}
async function fetchNotifications(userId) {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30);
  return data || [];
}

// ===== ADMIN =====
async function adminFetchAllAffiliates() {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("profiles").select("*").eq("role","affiliate").order("created_at", { ascending: false });
  return data || [];
}
async function adminFetchPendingPayouts() {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("payouts").select("*, affiliate:profiles(email,full_name)").eq("status","pending").order("requested_at");
  return data || [];
}
async function adminApprovePayout(id) {
  const sb = getSupabase(); if (!sb) throw new Error("no client");
  const { error } = await sb.rpc("admin_set_payout_status", { p_payout_id: id, p_status: "paid", p_notes: null });
  if (error) throw error;
}

// ===== SUPPORT TICKETS (user side) =====
async function createTicket({ subject, message, priority }) {
  const sb = getSupabase(); if (!sb) throw new Error("Sem conexão");
  const sess = window.NX_SESSION || (await getSession());
  const uid = sess?.user?.id;
  if (!uid) throw new Error("Faça login para abrir um ticket");
  const { data, error } = await sb.from("support_tickets")
    .insert({ user_id: uid, subject, message, priority: priority || "normal" })
    .select().single();
  if (error) throw error;
  return data;
}
async function fetchMyTickets() {
  const sb = getSupabase(); if (!sb) return [];
  const sess = window.NX_SESSION || (await getSession());
  const uid = sess?.user?.id; if (!uid) return [];
  const { data } = await sb.from("support_tickets").select("*")
    .eq("user_id", uid).order("created_at", { ascending: false }).limit(20);
  return data || [];
}
async function fetchMyTicketMessages(ticketId) {
  const sb = getSupabase(); if (!sb) return [];
  const { data } = await sb.from("ticket_messages").select("*")
    .eq("ticket_id", ticketId).order("created_at", { ascending: true });
  return data || [];
}
async function replyMyTicket(ticketId, body) {
  const sb = getSupabase(); if (!sb) throw new Error("Sem conexão");
  const sess = window.NX_SESSION || (await getSession());
  const uid = sess?.user?.id; if (!uid) throw new Error("Faça login");
  const { error } = await sb.from("ticket_messages")
    .insert({ ticket_id: ticketId, author_id: uid, author_role: "user", body });
  if (error) throw error;
}

// Revoke all OTHER sessions (keeps the current device signed in).
async function signOutOthers() {
  const sb = getSupabase(); if (!sb) throw new Error("Sem conexão");
  const { error } = await sb.auth.signOut({ scope: "others" });
  if (error) throw error;
}
// Mark all of the current user's notifications as read.
async function markAllNotificationsRead() {
  const sb = getSupabase(); if (!sb) return;
  const sess = window.NX_SESSION || (await getSession());
  const uid = sess?.user?.id; if (!uid) return;
  await sb.from("notifications").update({ read: true }).eq("user_id", uid).eq("read", false);
}

// Expose to global
window.NX = {
  getSupabase, signUpEmail, signInEmail, signOut, resetPassword,
  getSession, onAuthChange,
  fetchProfile, updateProfile,
  fetchAffiliateStats, fetchPayouts, fetchSubAffiliates, fetchPostbacks, fetchNotifications,
  adminFetchAllAffiliates, adminFetchPendingPayouts, adminApprovePayout,
  createTicket, fetchMyTickets, fetchMyTicketMessages, replyMyTicket,
  signOutOthers, markAllNotificationsRead,
};
