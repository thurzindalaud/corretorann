// services/trades-service.js
// Trade placement, resolution timer, and Supabase persistence (when available).
//
// Lifecycle:
//   placeTrade({...}) -> trade goes to "open"
//   internal timer resolves expired trades vs livePrice -> "won" | "lost"
//   onResolve callbacks fire with profit/loss
//
// When Supabase + a `trades` table is configured, every placement is mirrored.
// (Schema suggestion at bottom of file.)

(function() {
  const listeners = { resolved: new Set(), changed: new Set() };
  let trades = [];
  let timer = null;
  let priceProvider = () => null; // injected externally

  function emit(evt, payload) { (listeners[evt] || []).forEach(cb => { try { cb(payload); } catch (e) {} }); }

  function ensureTimer() {
    if (timer) return;
    timer = setInterval(tick, 250);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  function tick() {
    if (!trades.some(t => t.status === "open")) return;
    let changed = false;
    trades = trades.map(t => {
      if (t.status !== "open") return t;
      const elapsed = (Date.now() - t.startedAt) / 1000;
      const price = priceProvider(t.asset) ?? t.entry;
      if (elapsed < t.duration) {
        return { ...t, currentPrice: price, elapsed };
      }
      const won = (t.dir === "up" && price > t.entry) || (t.dir === "down" && price < t.entry);
      const payoutAmt = won ? t.amount * (1 + t.payout / 100) : 0;
      const resolved = { ...t, status: won ? "won" : "lost", currentPrice: price, elapsed: t.duration, payoutAmt, resolvedAt: Date.now() };
      changed = true;
      emit("resolved", resolved);
      return resolved;
    });
    if (changed) emit("changed", trades);
  }

  // Persist resolved trade in Supabase (best-effort, never blocks UI)
  async function persistResolved(t) {
    const sb = window.NX?.getSupabase?.();
    const session = window.NX_SESSION;
    if (!sb || !session) return;
    try {
      await sb.from("trades").insert({
        user_id: session.user.id,
        asset: t.asset,
        direction: t.dir,
        amount: t.amount,
        payout_pct: t.payout,
        duration_sec: t.duration,
        entry_price: t.entry,
        close_price: t.currentPrice,
        status: t.status,
        profit: t.status === "won" ? (t.payoutAmt - t.amount) : -t.amount,
        opened_at: new Date(t.startedAt).toISOString(),
        closed_at: new Date(t.resolvedAt || Date.now()).toISOString(),
      });
    } catch (e) { /* table may not exist yet — silent */ }
  }

  const API = {
    /** Inject a function (symbol) -> current price. Called by trader-room. */
    setPriceProvider(fn) { priceProvider = fn; },

    place({ asset, dir, amount, payout, duration, entry, decimals }) {
      if (!asset || amount <= 0) return null;
      const trade = {
        id: "T-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        asset, dir, amount, payout, duration,
        entry, currentPrice: entry,
        startedAt: Date.now(), status: "open", elapsed: 0,
        decimals: decimals || 4,
      };
      trades = [trade, ...trades].slice(0, 100);
      ensureTimer();
      emit("changed", trades);
      return trade;
    },

    getAll() { return trades; },
    getOpen() { return trades.filter(t => t.status === "open"); },
    getClosed() { return trades.filter(t => t.status !== "open"); },

    on(event, cb) {
      const s = listeners[event]; if (!s) return () => {};
      s.add(cb);
      return () => s.delete(cb);
    },

    clear() { trades = []; stopTimer(); emit("changed", trades); },
  };

  // Auto-persist any resolved trade
  listeners.resolved.add(persistResolved);

  window.TradesService = API;
})();
