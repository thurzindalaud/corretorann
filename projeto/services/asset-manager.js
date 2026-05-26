// services/asset-manager.js
// Catalog + favorites + active tabs. Persists across reloads.

(function() {
  const STORAGE_KEY = "nx_asset_state_v1";
  const DEFAULT_ACTIVE = ["EUR/USD", "BTC/USD", "EUR/USD OTC"];

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { activeSymbols: [...DEFAULT_ACTIVE], favorites: [], selectedSymbol: DEFAULT_ACTIVE[0] };
  }
  function save(s) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {} }

  const listeners = new Set();
  let state = load();
  const emit = () => listeners.forEach(cb => { try { cb(state); } catch (e) {} });

  function setState(patch) {
    state = { ...state, ...patch };
    save(state);
    emit();
  }

  const API = {
    /** All available assets — sourced from window.ASSETS_FULL (asset-data.jsx) */
    getCatalog() { return window.ASSETS_FULL || []; },
    findBySymbol(sym) { return (window.ASSETS_FULL || []).find(a => a.sym === sym); },

    getState() { return state; },
    getActiveSymbols() { return state.activeSymbols; },
    getActive() {
      return state.activeSymbols
        .map(sym => API.findBySymbol(sym))
        .filter(Boolean);
    },
    getSelectedSymbol() { return state.selectedSymbol; },
    getSelected() { return API.findBySymbol(state.selectedSymbol) || API.getActive()[0] || API.getCatalog()[0]; },

    select(sym) {
      if (!API.findBySymbol(sym)) return;
      setState({ selectedSymbol: sym });
    },

    addActive(sym) {
      if (!API.findBySymbol(sym)) return;
      if (state.activeSymbols.includes(sym)) return;
      setState({ activeSymbols: [...state.activeSymbols, sym] });
    },
    removeActive(sym) {
      const next = state.activeSymbols.filter(s => s !== sym);
      const sel = state.selectedSymbol === sym ? (next[0] || null) : state.selectedSymbol;
      setState({ activeSymbols: next, selectedSymbol: sel });
    },

    toggleFavorite(sym) {
      const has = state.favorites.includes(sym);
      const fav = has ? state.favorites.filter(s => s !== sym) : [...state.favorites, sym];
      setState({ favorites: fav });
    },
    isFavorite(sym) { return state.favorites.includes(sym); },

    /** React hook helper — subscribe with auto-cleanup */
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };

  window.AssetManager = API;
})();
