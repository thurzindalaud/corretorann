// services/market-data.js
// Market data abstraction. Swap providers without touching UI.
//
// Usage:
//   const stream = MarketData.subscribe("EUR/USD", (tick) => { ... });
//   stream.unsubscribe();
//
// Providers:
//   - "mock" (default) — local price walk, no network
//   - "websocket" — connects to a real WS feed when configured
//
// To wire a real backend:
//   MarketData.configure({ provider: "websocket", url: "wss://your-data-provider/feed" });

(function() {
  const STATE = {
    provider: "mock",
    url: null,
    ws: null,
    subs: new Map(),    // symbol -> Set<cb>
    prices: new Map(),  // symbol -> last price
    timer: null,
  };

  // --- Mock provider ---------------------------------------------------------
  function startMockLoop() {
    if (STATE.timer) return;
    STATE.timer = setInterval(() => {
      STATE.subs.forEach((cbs, sym) => {
        const last = STATE.prices.get(sym);
        if (last == null) return;
        const drift = (Math.random() - 0.5) * last * 0.00045;
        const next = Math.max(0.00001, last + drift);
        STATE.prices.set(sym, next);
        cbs.forEach(cb => { try { cb({ symbol: sym, price: next, ts: Date.now() }); } catch (e) {} });
      });
    }, 400);
  }
  function stopMockLoop() {
    if (STATE.timer) { clearInterval(STATE.timer); STATE.timer = null; }
  }

  // --- WebSocket provider ----------------------------------------------------
  function ensureWs() {
    if (STATE.ws && STATE.ws.readyState === 1) return STATE.ws;
    if (!STATE.url) return null;
    const ws = new WebSocket(STATE.url);
    ws.onmessage = (e) => {
      try {
        const tick = JSON.parse(e.data); // expects { symbol, price, ts }
        if (tick && tick.symbol && typeof tick.price === "number") {
          STATE.prices.set(tick.symbol, tick.price);
          const cbs = STATE.subs.get(tick.symbol);
          if (cbs) cbs.forEach(cb => { try { cb(tick); } catch (e) {} });
        }
      } catch (e) {}
    };
    ws.onopen = () => {
      // Resubscribe to all
      STATE.subs.forEach((_, sym) => ws.send(JSON.stringify({ type: "subscribe", symbol: sym })));
    };
    ws.onclose = () => { STATE.ws = null; setTimeout(ensureWs, 2000); };
    STATE.ws = ws;
    return ws;
  }

  // --- Public API ------------------------------------------------------------
  const API = {
    configure({ provider, url, seedPrices } = {}) {
      if (provider) STATE.provider = provider;
      if (url) STATE.url = url;
      if (seedPrices) Object.entries(seedPrices).forEach(([k, v]) => STATE.prices.set(k, v));
      if (STATE.provider === "mock") startMockLoop();
      else stopMockLoop();
    },
    /** Subscribe to a symbol. Returns { unsubscribe(), getLast() } */
    subscribe(symbol, cb, opts = {}) {
      if (opts.seedPrice && !STATE.prices.has(symbol)) STATE.prices.set(symbol, opts.seedPrice);
      let set = STATE.subs.get(symbol);
      if (!set) { set = new Set(); STATE.subs.set(symbol, set); }
      set.add(cb);
      if (STATE.provider === "mock") startMockLoop();
      else { const ws = ensureWs(); if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: "subscribe", symbol })); }
      return {
        unsubscribe() {
          const s = STATE.subs.get(symbol);
          if (!s) return;
          s.delete(cb);
          if (s.size === 0) {
            STATE.subs.delete(symbol);
            if (STATE.provider === "websocket" && STATE.ws && STATE.ws.readyState === 1) {
              STATE.ws.send(JSON.stringify({ type: "unsubscribe", symbol }));
            }
            if (STATE.subs.size === 0) stopMockLoop();
          }
        },
        getLast: () => STATE.prices.get(symbol),
      };
    },
    getLast(symbol) { return STATE.prices.get(symbol); },
    /**
     * Generate historical candles for a symbol.
     * In production: replace with REST call to your market-data provider's history endpoint.
     */
    async fetchCandles(symbol, opts = {}) {
      const count = opts.count || 400;
      const tfSec = opts.tfSec || 60;
      const base = STATE.prices.get(symbol) || opts.basePrice || 1;
      let p = base;
      const out = [];
      const now = Date.now();
      for (let i = 0; i < count; i++) {
        const o = p;
        const trend = Math.sin(i * 0.05) * base * 0.0008;
        const wave = Math.sin(i * 0.3 + symbol.length) * base * 0.0006;
        const noise = (Math.random() - 0.5) * base * 0.0018;
        p = Math.max(base * 0.5, o + trend + wave + noise);
        const high = Math.max(o, p) + Math.random() * base * 0.0007;
        const low = Math.min(o, p) - Math.random() * base * 0.0007;
        out.push({
          o, c: p, h: high, l: low,
          t: now - (count - i) * tfSec * 1000,
          v: Math.random() * 1000 + 100,
        });
      }
      return out;
    },
    /** Aggregate ticks into the latest candle. Returns the mutated candles array. */
    applyTick(candles, price, opts = {}) {
      if (!candles || !candles.length) return candles;
      const last = candles[candles.length - 1];
      const updated = { ...last, c: price, h: Math.max(last.h, price), l: Math.min(last.l, price) };
      const next = candles.slice(0, -1);
      next.push(updated);
      const newCandleAfter = opts.newCandleMs || 60000;
      if (Date.now() - last.t > newCandleAfter) {
        next.push({ o: price, c: price, h: price, l: price, t: Date.now(), v: 0 });
        if (next.length > (opts.maxCandles || 800)) next.shift();
      }
      return next;
    },
  };

  window.MarketData = API;
})();
