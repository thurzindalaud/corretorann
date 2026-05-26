// Trader Room — full-featured rewrite
const tS = React.useState;
const tE = React.useEffect;
const tM = React.useMemo;
const tR = React.useRef;

const ASSETS = window.ASSETS_FULL;

const TIMEFRAMES = [
  { label: "5s", sec: 5 }, { label: "15s", sec: 15 }, { label: "30s", sec: 30 },
  { label: "1m", sec: 60 }, { label: "5m", sec: 300 }, { label: "15m", sec: 900 },
  { label: "1h", sec: 3600 }, { label: "4h", sec: 14400 }, { label: "1d", sec: 86400 },
];

function fmtPrice(p, d) { return p.toFixed(d); }

// Clamp a trade amount to [1, balance], integer, never NaN/negative.
function clampAmt(v, max) {
  const n = Math.round(Number(v) || 0);
  const hi = Math.max(1, Math.floor(Number(max) || 1));
  return Math.max(1, Math.min(n, hi));
}

// Responsive: true on phones/small tablets. Updates on resize/orientation.
function useIsMobile(bp = 820) {
  const [m, setM] = tS(typeof window !== "undefined" && window.innerWidth <= bp);
  tE(() => {
    const mq = window.matchMedia("(max-width: " + bp + "px)");
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", on) : mq.removeListener(on); };
  }, [bp]);
  return m;
}

function genCandlesFor(asset, count) {
  let p = asset.price;
  const out = [];
  for (let i = 0; i < count; i++) {
    const o = p;
    const trend = Math.sin(i * 0.05) * asset.price * 0.0008;
    const wave = Math.sin(i * 0.3 + asset.sym.length) * asset.price * 0.0006;
    const noise = (Math.random() - 0.5) * asset.price * 0.0018;
    p = Math.max(asset.price * 0.5, o + trend + wave + noise);
    const high = Math.max(o, p) + Math.random() * asset.price * 0.0007;
    const low = Math.min(o, p) - Math.random() * asset.price * 0.0007;
    out.push({ o, c: p, h: high, l: low, t: Date.now() - (count - i) * 60000, v: Math.random()*1000+100 });
  }
  return out;
}

// =================== MAIN ===================
function TraderRoom({ onExitToAffiliate }) {
  const [selected, setSelected] = tS(ASSETS[0]);
  const [activeAssets, setActiveAssets] = tS([ASSETS[0], ASSETS[6], ASSETS[9]]);
  const [amount, setAmount] = tS(50);
  const [duration, setDuration] = tS({ label: "1m", sec: 60 });
  const [trades, setTrades] = tS([]);
  const [showOnboarding, setShowOnboarding] = tS(window.innerHeight > 720);
  const [demoBalance, setDemoBalance] = tS(10000);
  const [realBalance, setRealBalance] = tS(0);
  const [accountType, setAccountType] = tS("DEMO");
  const balance = accountType === "DEMO" ? demoBalance : realBalance;
  const setBalance = (updater) => {
    if (accountType === "DEMO") setDemoBalance(updater);
    else setRealBalance(updater);
  };
  const [lang, setLang] = tS(localStorage.getItem("nx_lang") || "pt");
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.pt[k] || k;
  const isMobile = useIsMobile();
  const [showRealZero, setShowRealZero] = tS(false);
  tE(() => {
    if (accountType === "REAL" && realBalance < 1) setShowRealZero(true);
  }, [accountType]);

  // Modals/panels
  const [showAddAsset, setShowAddAsset] = tS(false);
  const [chatOpen, setChatOpen] = tS(false);
  const [showDeposit, setShowDeposit] = tS(false);
  const [showSettings, setShowSettings] = tS(false);
  const [showNotifs, setShowNotifs] = tS(false);
  const [extraPanel, setExtraPanel] = tS(null);
  const [advPanel, setAdvPanel] = tS(null); // alerts | risk | hotkeys
  const [tradeFx, setTradeFx] = tS(null);
  const [chartPanel, setChartPanel] = tS(null); // 'indicators' | 'tools' | null

  // Chart settings
  const [chartType, setChartType] = tS("candle"); // candle, line, area, bar
  const [timeframe, setTimeframe] = tS("1m");
  const [indicators, setIndicators] = tS({ ma: false, ema: false, bb: false, rsi: false, sma50: false, sma200: false, macd: false, stoch: false, atr: false, vol: false, ichimoku: false, parabolic: false });
  const [showIndicatorMenu, setShowIndicatorMenu] = tS(false);
  const [drawTool, setDrawTool] = tS(null);
  const [drawings, setDrawings] = tS([]);
  const [isFullscreen, setIsFullscreen] = tS(false);
  const chartShellRef = tR(null);
  tE(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  const toggleFullscreen = () => {
    const el = chartShellRef.current; if (!el) return;
    // Native fullscreen API (works on top-level pages)
    const canNative = !!(el.requestFullscreen || el.webkitRequestFullscreen);
    if (canNative && !document.fullscreenElement) {
      const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      if (p && p.catch) p.catch(() => { /* fall back to pseudo */ pseudoFs(true); });
      return;
    }
    if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
    // Pseudo fullscreen (iframes without allow="fullscreen")
    pseudoFs(!isFullscreen);
  };
  const pseudoFs = (on) => {
    const el = chartShellRef.current; if (!el) return;
    if (on) {
      el.classList.add("nx-pseudo-fs");
      setIsFullscreen(true);
    } else {
      el.classList.remove("nx-pseudo-fs");
      setIsFullscreen(false);
    }
  };
  tE(() => {
    const onKey = (e) => { if (e.key === "Escape" && isFullscreen && !document.fullscreenElement) pseudoFs(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  // Trade click sound (Web Audio — no external assets)
  const audioCtxRef = tR(null);
  const playClick = (type) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      const baseFreq = type === "up" ? 880 : 660;
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch (e) { /* silent fail */ }
  };

  // Live data
  const [candles, setCandles] = tS(() => genCandlesFor(ASSETS[0], 400));
  const [livePrice, setLivePrice] = tS(ASSETS[0].price);

  // Reset on asset/timeframe change
  tE(() => {
    const c = genCandlesFor(selected, 400);
    setCandles(c);
    setLivePrice(c[c.length-1].c);
  }, [selected.sym, timeframe]);

  // Live tick — smooth, Avalon-like pacing
  tE(() => {
    let raf, lastTick = performance.now(), lastNewCandle = performance.now();
    const tfSec = ({ "5s":5,"15s":15,"30s":30,"1m":60,"5m":300,"15m":900,"1h":3600,"4h":14400,"1d":86400 }[timeframe] || 60);
    const newCandleMs = Math.max(3000, Math.min(15000, tfSec * 60));
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - lastTick < 350) return;
      lastTick = now;
      setCandles(prev => {
        if (!prev.length) return prev;
        const last = prev[prev.length - 1];
        const drift = (Math.random() - 0.5) * selected.price * 0.0006;
        const newPrice = Math.max(0.00001, last.c + drift);
        const updatedLast = { ...last, c: newPrice, h: Math.max(last.h, newPrice), l: Math.min(last.l, newPrice) };
        const arr = prev.slice(0, -1);
        arr.push(updatedLast);
        if (now - lastNewCandle > newCandleMs) {
          lastNewCandle = now;
          arr.push({ o: newPrice, c: newPrice, h: newPrice, l: newPrice, t: Date.now(), v: Math.random()*1000+100 });
          if (arr.length > 800) arr.shift();
        }
        setLivePrice(newPrice);
        return arr;
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [selected.sym, timeframe]);

  // Keep latest price/symbol in refs so the price provider stays fresh WITHOUT
  // re-subscribing the trade listeners on every 350ms tick (perf + stability).
  const livePriceRef = tR(livePrice);
  const symRef = tR(selected.sym);
  livePriceRef.current = livePrice;
  symRef.current = selected.sym;

  // Wire TradesService ONCE: it owns the resolution loop and Supabase persistence.
  tE(() => {
    if (!window.TradesService) return;
    window.TradesService.setPriceProvider((sym) => sym === symRef.current ? livePriceRef.current : (window.MarketData?.getLast?.(sym)));
    const offChanged = window.TradesService.on("changed", (list) => setTrades([...list]));
    const offResolved = window.TradesService.on("resolved", (t) => {
      if (t.status === "won") setBalance(b => b + t.payoutAmt);
      const profit = t.status === "won" ? (t.payoutAmt - t.amount) : t.amount;
      setTradeFx({ id: Date.now() + Math.random(), won: t.status === "won", amount: profit });
      setTimeout(() => setTradeFx(null), 2000);
    });
    return () => { offChanged(); offResolved(); };
  }, []);

  const placeTrade = (dir) => {
    if (amount > balance || amount < 1) return;
    setBalance(b => b - amount);
    if (window.TradesService) {
      window.TradesService.place({
        asset: selected.sym, dir, amount, payout: selected.payout,
        duration: duration.sec, entry: livePrice, decimals: selected.decimals,
      });
    } else {
      // Fallback (service not loaded)
      setTrades(prev => [{
        id: "T-" + Date.now().toString().slice(-6),
        asset: selected.sym, dir, amount, payout: selected.payout,
        duration: duration.sec, entry: livePrice, currentPrice: livePrice,
        startedAt: Date.now(), status: "open", elapsed: 0, decimals: selected.decimals,
      }, ...prev].slice(0, 50));
    }
  };

  const openTrades = trades.filter(t => t.status === "open");
  const TA = window.TraderAdvanced || {};
  const priceMap = tM(() => { const m = {}; activeAssets.forEach(a => { m[a.sym] = a.sym === selected.sym ? livePrice : a.price; }); return m; }, [activeAssets, livePrice, selected.sym]);

  // Hotkeys
  tE(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (k === "q") { e.preventDefault(); placeTradeRef.current?.("up"); }
      else if (k === "e") { e.preventDefault(); placeTradeRef.current?.("down"); }
      else if (k === "+" || k === "=") { e.preventDefault(); setAmount(a => Math.min(balance, a + 10)); }
      else if (k === "-") { e.preventDefault(); setAmount(a => Math.max(1, a - 10)); }
      else if (k === "a") { e.preventDefault(); setAdvPanel("alerts"); }
      else if (k === "r") { e.preventDefault(); setAdvPanel("risk"); }
      else if (k === "?" || k === "/") { e.preventDefault(); setAdvPanel("hotkeys"); }
      else if (["1","2","3","4","5"].includes(k)) { e.preventDefault(); setTimeframe(["5s","15s","30s","1m","5m"][+k-1]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [balance]);
  const placeTradeRef = tR();
  tE(() => { placeTradeRef.current = placeTrade; });

  return (
    <div style={{ background: "var(--t-bg)", color: "var(--t-text)", height: isMobile ? "100dvh" : "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar
        demoBalance={demoBalance} realBalance={realBalance}
        accountType={accountType} setAccountType={setAccountType}
        onDeposit={()=>setShowDeposit(true)} onExitToAffiliate={onExitToAffiliate}
        activeAssets={activeAssets} selected={selected} setSelected={setSelected}
        onAddAsset={()=>setShowAddAsset(true)} setActiveAssets={setActiveAssets}
        onSettings={()=>setShowSettings(true)} onNotifs={()=>setShowNotifs(true)}
        t={t}
      />
      {TA.TickerTape && <TA.TickerTape assets={ASSETS.slice(0,10)} prices={priceMap}/>}
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {!isMobile && <SideNav onOpen={setExtraPanel} onChat={()=>setChatOpen(true)} onAdv={setAdvPanel}/>}
        <div style={{ flex: 1, display: "flex", minWidth: 0 }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {showOnboarding && <Onboarding onClose={() => setShowOnboarding(false)} onDeposit={()=>setShowDeposit(true)}/>}
            <div style={{ flex: 1, minHeight: 0, padding: 10, display: "flex", flexDirection: "column", gap: 10 }}>
              <div ref={chartShellRef} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "row", background: "#000" }}>
                <ChartLeftToolbar
                  chartType={chartType} setChartType={setChartType}
                  chartPanel={chartPanel} setChartPanel={setChartPanel}
                  drawTool={drawTool} setDrawTool={setDrawTool}
                  timeframe={timeframe} setTimeframe={setTimeframe}
                  drawings={drawings} setDrawings={setDrawings}
                  indicatorsCount={Object.values(indicators).filter(Boolean).length}
                  onFullscreen={toggleFullscreen} isFullscreen={isFullscreen}
                />
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
                  <Chart
                    selected={selected} candles={candles} livePrice={livePrice} trades={openTrades}
                    chartType={chartType} setChartType={setChartType}
                    timeframe={timeframe} setTimeframe={setTimeframe}
                    indicators={indicators} setIndicators={setIndicators}
                    showIndicatorMenu={showIndicatorMenu} setShowIndicatorMenu={setShowIndicatorMenu}
                  />
                </div>

              </div>
              {!isMobile && <BottomPanel trades={trades}/>}
            </div>
          </div>

          {!isMobile && <OrderPanel
            selected={selected} amount={amount} setAmount={setAmount}
            duration={duration} setDuration={setDuration}
            placeTrade={(dir)=>{ playClick(dir); placeTrade(dir); }} balance={balance} livePrice={livePrice}
            trades={trades}
          />}
        </div>
      </div>
      {isMobile && <MobileOrderBar
        selected={selected} amount={amount} setAmount={setAmount}
        duration={duration} setDuration={setDuration}
        placeTrade={(dir)=>{ playClick(dir); placeTrade(dir); }} balance={balance} livePrice={livePrice}
      />}
      {!isMobile && <Footer onChat={()=>setChatOpen(true)}/>}
      {showAddAsset && <AddAssetModal onClose={()=>setShowAddAsset(false)} activeAssets={activeAssets} setActiveAssets={setActiveAssets} setSelected={setSelected}/>}
      {chatOpen && <ChatModal onClose={()=>setChatOpen(false)}/>}
      {showDeposit && <DepositModal onClose={()=>setShowDeposit(false)} addBalance={(v)=>setRealBalance(b=>b+v)} t={t}/>}
      {showSettings && <SettingsModal onClose={()=>setShowSettings(false)} lang={lang} setLang={setLang} t={t}/>}
      {showRealZero && <RealZeroModal onClose={()=>setShowRealZero(false)} onDeposit={()=>{setShowRealZero(false); setShowDeposit(true);}} onSwitchDemo={()=>{setAccountType("DEMO"); setShowRealZero(false);}} t={t}/>}
      {showNotifs && <NotifsPanel onClose={()=>setShowNotifs(false)}/>}
      {extraPanel === "portfolio" && <window.TraderExtras.PortfolioPanel onClose={()=>setExtraPanel(null)} balance={balance} trades={trades}/>}
      {extraPanel === "history" && <window.TraderExtras.HistoryPanel onClose={()=>setExtraPanel(null)} trades={trades}/>}
      {extraPanel === "promo" && <window.TraderExtras.PromoPanel onClose={()=>setExtraPanel(null)}/>}
      {extraPanel === "webinars" && <window.TraderExtras.WebinarsPanel onClose={()=>setExtraPanel(null)}/>}
      {extraPanel === "videos" && <window.TraderExtras.TutorialsPanel onClose={()=>setExtraPanel(null)}/>}
      {advPanel === "alerts" && TA.AlertsPanel && <TA.AlertsPanel selected={selected} livePrice={livePrice} onClose={()=>setAdvPanel(null)}/>}
      {advPanel === "risk" && TA.RiskCalc && <TA.RiskCalc onClose={()=>setAdvPanel(null)}/>}
      {advPanel === "hotkeys" && TA.HotkeysPanel && <TA.HotkeysPanel onClose={()=>setAdvPanel(null)}/>}
      {tradeFx && TA.TradePopupFx && <TA.TradePopupFx fx={tradeFx}/>}
      {/* Chart Analysis / Tools popouts */}
      {chartPanel === "indicators" && <ChartAnalysisPanel indicators={indicators} setIndicators={setIndicators} onClose={()=>setChartPanel(null)}/>}
      {chartPanel === "tools" && <GraphicalToolsPanel drawTool={drawTool} setDrawTool={setDrawTool} drawings={drawings} setDrawings={setDrawings} onClose={()=>setChartPanel(null)}/>}
    </div>
  );
}

// =================== I18N ===================
const I18N = {
  pt: {
    deposit: "Depositar", real: "REAL", demo: "DEMO", settings: "Configurações",
    notifications: "Notificações", logout: "Sair", affiliate: "Painel de Afiliados",
    expiration: "Tempo de expiração", investment: "Valor do investimento",
    potential: "Lucro potencial", buy: "COMPRA", sell: "VENDA", up: "vai subir", down: "vai cair",
    open: "Posições abertas", history: "Histórico", todayProfit: "Lucro de hoje",
    apply: "Aplicar", cancel: "Cancelar", general: "Geral", chart: "Gráfico", sound: "Som", account: "Conta",
    language: "Idioma", timezone: "Fuso horário", theme: "Tema", confirmTrades: "Confirmar antes de cada trade",
    showGrid: "Mostrar grade", showVolume: "Mostrar volume", openTradeLines: "Linhas de trades abertos",
    crosshair: "Crosshair", soundOpen: "Som ao abrir trade", soundWin: "Som ao ganhar",
    soundLose: "Som ao perder", soundNotif: "Notificações sonoras",
    twoFA: "Verificação 2FA", sessions: "Sessões ativas", loginHistory: "Histórico de login",
    deleteAccount: "Excluir conta", activate: "Ativar", devices: "dispositivos", view: "Ver", request: "Solicitar",
    realZeroTitle: "Sua conta REAL está vazia", realZeroSub: "Faça seu primeiro depósito para começar a usar a conta real. Resultados variáveis conforme as condições de mercado.",
    realZeroBonus: "CONTA REAL",
    depositNow: "Depositar agora", continueDemo: "Continuar em DEMO",
    bonusFloat: "Depositar", participate: "Participar", joining: "Inscrevendo...", joined: "Inscrito ✓",
  },
  en: {
    deposit: "Deposit", real: "REAL", demo: "DEMO", settings: "Settings",
    notifications: "Notifications", logout: "Sign out", affiliate: "Affiliate Portal",
    expiration: "Expiration time", investment: "Investment amount",
    potential: "Potential profit", buy: "BUY", sell: "SELL", up: "goes up", down: "goes down",
    open: "Open positions", history: "History", todayProfit: "Today's profit",
    apply: "Apply", cancel: "Cancel", general: "General", chart: "Chart", sound: "Sound", account: "Account",
    language: "Language", timezone: "Timezone", theme: "Theme", confirmTrades: "Confirm before each trade",
    showGrid: "Show grid", showVolume: "Show volume", openTradeLines: "Open trade lines",
    crosshair: "Crosshair", soundOpen: "Sound on open trade", soundWin: "Sound on win",
    soundLose: "Sound on loss", soundNotif: "Sound notifications",
    twoFA: "2FA Verification", sessions: "Active sessions", loginHistory: "Login history",
    deleteAccount: "Delete account", activate: "Activate", devices: "devices", view: "View", request: "Request",
    realZeroTitle: "Your REAL account is empty", realZeroSub: "Make your first deposit to start using your real account. Results vary with market conditions.",
    realZeroBonus: "REAL ACCOUNT",
    depositNow: "Deposit now", continueDemo: "Continue in DEMO",
    bonusFloat: "Deposit", participate: "Join", joining: "Joining...", joined: "Joined ✓",
  },
  es: {
    deposit: "Depositar", real: "REAL", demo: "DEMO", settings: "Configuración",
    notifications: "Notificaciones", logout: "Salir", affiliate: "Panel de Afiliados",
    expiration: "Tiempo de expiración", investment: "Valor de la inversión",
    potential: "Beneficio potencial", buy: "COMPRA", sell: "VENTA", up: "subirá", down: "bajará",
    open: "Posiciones abiertas", history: "Historial", todayProfit: "Beneficio de hoy",
    apply: "Aplicar", cancel: "Cancelar", general: "General", chart: "Gráfico", sound: "Sonido", account: "Cuenta",
    language: "Idioma", timezone: "Zona horaria", theme: "Tema", confirmTrades: "Confirmar antes de operar",
    showGrid: "Mostrar cuadrícula", showVolume: "Mostrar volumen", openTradeLines: "Líneas de operaciones",
    crosshair: "Crosshair", soundOpen: "Sonido al abrir", soundWin: "Sonido al ganar",
    soundLose: "Sonido al perder", soundNotif: "Notificaciones sonoras",
    twoFA: "Verificación 2FA", sessions: "Sesiones activas", loginHistory: "Historial de login",
    deleteAccount: "Eliminar cuenta", activate: "Activar", devices: "dispositivos", view: "Ver", request: "Solicitar",
    realZeroTitle: "Tu cuenta REAL está vacía", realZeroSub: "Haz tu primer depósito para empezar a usar tu cuenta real. Los resultados varían según las condiciones del mercado.",
    realZeroBonus: "CUENTA REAL",
    depositNow: "Depositar ahora", continueDemo: "Continuar en DEMO",
    bonusFloat: "Depositar", participate: "Participar", joining: "Inscribiendo...", joined: "Inscrito ✓",
  },
};

// =================== TOPBAR ===================
function TopBar({ demoBalance, realBalance, accountType, setAccountType, onDeposit, onExitToAffiliate, activeAssets, selected, setSelected, onAddAsset, setActiveAssets, onSettings, onNotifs, t }) {
  const [menu, setMenu] = tS(false);
  const [balMenu, setBalMenu] = tS(false);
  const balance = accountType === "DEMO" ? demoBalance : realBalance;
  return (
    <div style={{ background: "#0a1019", borderBottom: "1px solid var(--t-border)",
                  display: "flex", alignItems: "center", height: 56, paddingLeft: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginRight: 14 }}>
        <svg width={22} height={22} viewBox="0 0 32 32" fill="none">
          <path d="M16 3 L29 27 L23 27 L20 21 L12 21 L9 27 L3 27 Z M14 16 L18 16 L16 11 Z" fill="#fff"/>
          <circle cx="16" cy="7" r="2" fill="#16a34a"/>
        </svg>
        <span style={{ fontWeight: 700, letterSpacing: "0.18em", fontSize: 13 }}>FEROX</span>
      </div>
      <button title="Mercados" onClick={onAddAsset} style={{ width: 40, height: 40, display: "grid", placeItems: "center", color: "#8b96a9", borderRadius: 6 }}>
        <I.Briefcase size={18}/>
      </button>

      <div style={{ display: "flex", alignItems: "center", flex: 1, gap: 2, height: "100%", overflowX: "auto" }}>
        {activeAssets.map(a => (
          <div key={a.sym}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 10px 0 14px", height: "100%",
                     background: selected.sym === a.sym ? "var(--t-panel)" : "transparent",
                     color: selected.sym === a.sym ? "#fff" : "#8b96a9",
                     borderBottom: selected.sym === a.sym ? "2px solid var(--t-up)" : "2px solid transparent",
                     fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", cursor: "pointer" }}
            onClick={() => setSelected(a)}>
            <window.AssetIcon asset={a} size={22}/>
            <span style={{ marginLeft: 4 }}>{a.sym}</span>
            <span style={{ fontSize: 11, color: "var(--t-up)", fontWeight: 600 }}>{a.payout}%</span>
            {activeAssets.length > 1 && (
              <button onClick={(e)=>{e.stopPropagation(); const next = activeAssets.filter(x=>x.sym!==a.sym); setActiveAssets(next); if(selected.sym===a.sym) setSelected(next[0]);}}
                      style={{ color: "#5a6478", padding: 2 }}>
                <I.X size={13}/>
              </button>
            )}
          </div>
        ))}
        <button onClick={onAddAsset} style={{ width: 40, height: "100%", display: "grid", placeItems: "center", color: "#8b96a9" }}>
          <I.Plus size={18}/>
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, paddingRight: 14 }}>
        <button title="Notificações" onClick={onNotifs} style={{ position: "relative", width: 36, height: 36, display: "grid", placeItems: "center", color: "#8b96a9", borderRadius: 6 }}>
          <I.Bell size={18}/>
          <span style={{ position: "absolute", top: 6, right: 8, width: 8, height: 8, background: "var(--t-down)", borderRadius: "50%" }}/>
        </button>
        <button title="Configurações" onClick={onSettings} style={{ width: 36, height: 36, display: "grid", placeItems: "center", color: "#8b96a9", borderRadius: 6 }}>
          <I.Settings size={18}/>
        </button>
        <div style={{ position: "relative" }}>
          <button onClick={()=>setBalMenu(!balMenu)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px",
                                  background: "var(--t-panel)", borderRadius: 6 }}>
            <span style={{ fontSize: 11, color: accountType==="DEMO" ? "#fbbf24" : "var(--t-up)", fontWeight: 700 }}>{accountType}</span>
            <span className="num" style={{ fontWeight: 600, fontSize: 15 }}>${balance.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
            <I.ChevronDown size={14} color="#8b96a9"/>
          </button>
          {balMenu && (
            <>
              <div onClick={()=>setBalMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 28 }}/>
              <div style={{ position:"absolute", top:"calc(100% + 6px)", right:0, background:"var(--t-panel)", border:"1px solid var(--t-border)", borderRadius:8, padding:6, minWidth:240, zIndex:30 }}>
                <button onClick={()=>{ setAccountType("DEMO"); setBalMenu(false); }}
                  style={{ display:"block", width:"100%", textAlign:"left", padding:"10px 12px", borderRadius:6, color:"#fff",
                           background: accountType==="DEMO" ? "var(--t-panel-2)" : "transparent", fontSize:13 }}>
                  <div style={{ fontSize:11, color:"#fbbf24", fontWeight: 700 }}>{t("demo")}</div>
                  <div className="num" style={{ fontWeight:600 }}>${demoBalance.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
                </button>
                <button onClick={()=>{ setAccountType("REAL"); setBalMenu(false); }}
                  style={{ display:"block", width:"100%", textAlign:"left", padding:"10px 12px", borderRadius:6, color:"#fff",
                           background: accountType==="REAL" ? "var(--t-panel-2)" : "transparent", fontSize:13, marginTop:4 }}>
                  <div style={{ fontSize:11, color:"var(--t-up)", fontWeight: 700 }}>{t("real")}</div>
                  <div className="num" style={{ fontWeight:600 }}>${realBalance.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
                  {realBalance < 1 && <div style={{ fontSize:10, color:"var(--t-text-dim)", marginTop:3, fontWeight:600 }}>Faça um depósito para usar a conta real</div>}
                </button>
              </div>
            </>
          )}
        </div>
          <button onClick={onDeposit} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px",
                                  background: accountType==="REAL" && realBalance < 1 ? "var(--t-up)" : "transparent",
                                  border: "1.5px solid var(--t-up)",
                                  color: accountType==="REAL" && realBalance < 1 ? "#fff" : "var(--t-up)",
                                  borderRadius: 6, fontWeight: 700, fontSize: 14,
                                  animation: accountType==="REAL" && realBalance < 1 ? "nx-pulse 1.5s ease-in-out infinite" : "none" }}>
            <I.Wallet size={16}/> {t("deposit")}
          </button>
        <div style={{ position: "relative" }}>
          <button onClick={()=>setMenu(!menu)} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#3b4a66,#1a2336)",
                          display: "grid", placeItems: "center", fontWeight: 600, fontSize: 13 }}>MS</div>
            <I.ChevronDown size={14} color="#8b96a9"/>
          </button>
          {menu && (
            <>
              <div onClick={()=>setMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 28 }}/>
              <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0,
                            background: "var(--t-panel)", border: "1px solid var(--t-border)",
                            borderRadius: 8, padding: 6, minWidth: 200, zIndex: 30 }}>
                <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--t-border)" }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>Mauro Santos</div>
                  <div style={{ fontSize: 11, color: "#8b96a9" }}>mauro.s@exemplo.com</div>
                </div>
                <button onClick={()=>{onDeposit(); setMenu(false);}} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", width: "100%", color: "#cdd5e1", fontSize: 13, borderRadius: 6 }}>
                  <I.Wallet size={14}/> Depositar
                </button>
                <button onClick={()=>{onSettings(); setMenu(false);}} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", width: "100%", color: "#cdd5e1", fontSize: 13, borderRadius: 6 }}>
                  <I.Settings size={14}/> Configurações
                </button>
                <button onClick={async()=>{ setMenu(false); try { await window.NX?.signOut?.(); } finally { window.location.href = "play.html"; } }}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", width: "100%", color: "#ef4444", fontSize: 13, borderRadius: 6 }}>
                  <I.Logout size={14}/> Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// =================== SIDEBAR ===================
// Inject hover styles once (CSS :hover survives live re-renders better than inline mouse events)
if (typeof document !== "undefined" && !document.getElementById("nx-sidenav-style")) {
  const s = document.createElement("style");
  s.id = "nx-sidenav-style";
  s.textContent = `
    .nx-sn-btn { background: transparent; border: none; cursor: pointer;
                 color: #8b96a9; transition: color .12s, background .12s; }
    .nx-sn-btn:hover { color: #fff; background: rgba(255,255,255,0.035); }
    .nx-sn-btn:active { background: rgba(255,255,255,0.06); }
  `;
  document.head.appendChild(s);
}

function SideNavItem({ it, onClick }) {
  return (
    <button className="nx-sn-btn" onClick={onClick} title={it.label}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
               padding: "9px 4px", fontSize: 8.5, fontWeight: 600,
               letterSpacing: "0.04em", lineHeight: 1.15, textAlign: "center",
               position: "relative", flexShrink: 0 }}>
      <span style={{ display: "inline-flex", height: 20, alignItems: "center" }}>{it.icon}</span>
      <span>{it.label}</span>
      {it.badge && <span style={{ position: "absolute", top: 4, right: 14,
                                  background: "var(--t-up)", color: "#000",
                                  fontSize: 9, fontWeight: 800, padding: "1px 5px",
                                  borderRadius: 8, lineHeight: 1 }}>{it.badge}</span>}
      {it.tag && <span style={{ position: "absolute", top: 4, right: 10,
                                background: "var(--t-down)", color: "#fff",
                                fontSize: 8, fontWeight: 700, padding: "1px 4px",
                                borderRadius: 3, lineHeight: 1 }}>{it.tag}</span>}
    </button>
  );
}

function SideNav({ onOpen, onChat, onAdv }) {
  const items = [
    { id: "portfolio", icon: <I.Briefcase size={18}/>, label: "PORTFÓLIO" },
    { id: "history",   icon: <I.History size={18}/>,   label: "HISTÓRICO" },
    { id: "chat",      icon: <I.Chat size={18}/>,      label: "SUPORTE" },
  ];
  const advItems = [
    { id: "alerts",  icon: <I.Bell size={18}/>,  label: "ALERTAS" },
    { id: "risk",    icon: <I.Chart size={18}/>, label: "RISCO" },
    { id: "hotkeys", icon: <span style={{fontSize:14,fontWeight:800,lineHeight:1}}>⌘</span>, label: "TECLAS" },
  ];
  const handle = (id) => id === "chat" ? onChat() : onOpen(id);

  return (
    <aside style={{ width: 76, background: "var(--t-panel)", borderRight: "1px solid var(--t-border)",
                    display: "flex", flexDirection: "column", padding: "6px 0",
                    overflowY: "auto", overflowX: "hidden", flexShrink: 0 }}>
      {items.map(it => <SideNavItem key={it.id} it={it} onClick={()=>handle(it.id)}/>)}
      <div style={{ height: 1, background: "var(--t-border)", margin: "6px 12px", flexShrink: 0 }}/>
      {advItems.map(it => <SideNavItem key={it.id} it={it} onClick={()=>onAdv(it.id)}/>)}
      <div style={{ height: 6, flexShrink: 0 }}/>
    </aside>
  );
}

// =================== ONBOARDING ===================
function Onboarding({ onClose, onDeposit }) {
  return (
    <div style={{ background: "var(--t-panel)", borderBottom: "1px solid var(--t-border)", padding: "14px 18px" }}>
      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <div style={{ position: "relative", width: 56, height: 56, flexShrink: 0 }}>
          <svg width={56} height={56} viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="28" fill="none" stroke="var(--t-border-2)" strokeWidth="4"/>
            <circle cx="32" cy="32" r="28" fill="none" stroke="var(--t-up)" strokeWidth="4"
                    strokeDasharray={`${0.4*2*Math.PI*28} ${2*Math.PI*28}`} strokeLinecap="round"
                    transform="rotate(-90 32 32)"/>
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontWeight: 600, fontSize: 13 }}>40%</div>
        </div>
        <div style={{ flex: 1, fontSize: 13, color: "#cdd5e1" }}>
          <div style={{ fontWeight: 600, color: "#fff", marginBottom: 4 }}>Alguns passos para se tornar um Trader de Verdade</div>
          <span style={{ color: "#5a6478", textDecoration: "line-through" }}>✓ Conta criada</span>
          <span style={{ margin: "0 10px", color: "#5a6478" }}>·</span>
          <span style={{ color: "var(--t-up)" }}>● Faça sua primeira previsão</span>
          <span style={{ margin: "0 10px", color: "#5a6478" }}>·</span>
          <span style={{ color: "#8b96a9" }}>○ Recarregue sua conta</span>
        </div>
        <button onClick={onDeposit} style={{ background: "var(--t-up)", color: "#fff", padding: "8px 18px", borderRadius: 4, fontSize: 12, fontWeight: 700 }}>DEPÓSITO</button>
        <button onClick={onClose} style={{ color: "#5a6478", padding: 4 }}><I.X size={16}/></button>
      </div>
    </div>
  );
}

// =================== CHART ===================
function Chart({ selected, candles, livePrice, trades, chartType, setChartType, timeframe, setTimeframe, indicators, setIndicators, showIndicatorMenu, setShowIndicatorMenu }) {
  const [hover, setHover] = tS(null);
  const [candleW, setCandleW] = tS(14);   // px per candle (zoom)
  const [offset, setOffset] = tS(0);       // candles from the right edge
  const [drag, setDrag] = tS(null);
  const svgRef = tR(null);
  const W = 1200, H = 420;
  const pad = { l: 0, r: 78, t: 12, b: 26 };

  // Visible window
  const plotW = W - pad.l - pad.r;
  const visibleCount = Math.max(8, Math.floor(plotW / candleW));
  const total = candles.length;
  const maxOffset = Math.max(0, total - visibleCount);
  const clampedOffset = Math.min(Math.max(0, offset), maxOffset);
  const endIdx = total - clampedOffset;
  const startIdx = Math.max(0, endIdx - visibleCount);
  const visible = candles.slice(startIdx, endIdx);

  // Y range based on visible candles only
  const all = visible.flatMap(c => [c.h, c.l]);
  const liveInView = clampedOffset === 0;
  const max = Math.max(...all, liveInView ? livePrice : -Infinity);
  const min = Math.min(...all, liveInView ? livePrice : Infinity);
  const range = max - min || 1;
  const ext = range * 0.08;
  const yMin = min - ext, yMax = max + ext;
  const ys = (v) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  // Each visible candle takes its slot; index is local to "visible"
  const xs = (i) => pad.l + (i + 0.5) * candleW;
  const cw = candleW * 0.65;

  const firstC = candles[0] || { o: livePrice };
  const change = total > 1 ? livePrice - firstC.o : 0;
  const changePct = (change / firstC.o) * 100;
  const up = change >= 0;

  // Indicators (over full series, then sliced)
  const ma20All = tM(() => indicators.ma ? calcSMA(candles.map(c=>c.c), 20) : [], [candles, indicators.ma]);
  const ema20All = tM(() => indicators.ema ? calcEMA(candles.map(c=>c.c), 20) : [], [candles, indicators.ema]);
  const bbAll = tM(() => indicators.bb ? calcBB(candles.map(c=>c.c), 20, 2) : { upper: [], lower: [], mid: [] }, [candles, indicators.bb]);
  const rsiAll = tM(() => indicators.rsi ? calcRSI(candles.map(c=>c.c), 14) : [], [candles, indicators.rsi]);
  const ma20 = ma20All.slice(startIdx, endIdx);
  const ema20 = ema20All.slice(startIdx, endIdx);
  const bb = { upper: bbAll.upper.slice(startIdx, endIdx), lower: bbAll.lower.slice(startIdx, endIdx), mid: bbAll.mid.slice(startIdx, endIdx) };
  const rsi = rsiAll.slice(startIdx, endIdx);

  const onWheel = (e) => {
    e.preventDefault();
    if (e.shiftKey || e.deltaX !== 0) {
      // pan
      const delta = (e.deltaX || e.deltaY) > 0 ? -2 : 2;
      setOffset(o => Math.min(maxOffset, Math.max(0, o + delta)));
    } else {
      // zoom
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setCandleW(w => Math.min(80, Math.max(3, w * factor)));
    }
  };
  const onDown = (e) => {
    setDrag({ x: e.clientX, startOffset: clampedOffset });
    e.preventDefault();
  };
  const onMove = (e) => {
    if (drag) {
      const rect = svgRef.current.getBoundingClientRect();
      const dx = (e.clientX - drag.x) * (W / rect.width);
      const dCandles = Math.round(dx / candleW);
      setOffset(Math.min(maxOffset, Math.max(0, drag.startOffset + dCandles)));
    } else {
      const rect = svgRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      if (x < pad.l || x > W - pad.r) { setHover(null); return; }
      const i = Math.floor((x - pad.l) / candleW);
      if (i >= 0 && i < visible.length) {
        setHover({ i, x: xs(i), y: (e.clientY - rect.top) / rect.height * H });
      }
    }
  };
  const onUp = () => setDrag(null);
  const resetZoom = () => { setCandleW(14); setOffset(0); };

  tE(() => {
    const sv = svgRef.current; if (!sv) return;
    const handler = (e) => onWheel(e);
    sv.addEventListener("wheel", handler, { passive: false });
    return () => sv.removeEventListener("wheel", handler);
  }, [maxOffset, candleW]);

  const linePath = visible.map((c,i) => `${i===0?"M":"L"} ${xs(i)} ${ys(c.c)}`).join(" ");
  const areaPath = visible.length ? `${linePath} L ${xs(visible.length-1)} ${H-pad.b} L ${xs(0)} ${H-pad.b} Z` : "";

  return (
    <div style={{ background: "#000", borderRadius: 0, border: "none", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      {/* Subtle grid background pattern */}
      <div style={{ position: "absolute", inset: 0,
                    backgroundImage: "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
                    backgroundSize: "80px 80px",
                    pointerEvents: "none", zIndex: 0 }}/>
      {/* Chart header — only asset price/change, controls moved to left toolbar */}
      <div style={{ display: "flex", alignItems: "center", padding: "10px 14px", gap: 14, position: "relative", zIndex: 2, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: "#fff" }}>{selected.sym}</div>
            <div style={{ fontSize: 10.5, color: "#8b96a9" }}>{selected.name}</div>
          </div>
          <div className="num" style={{ fontSize: 22, fontWeight: 700, color: up ? "var(--t-up)" : "var(--t-down)" }}>
            {fmtPrice(livePrice, selected.decimals)}
          </div>
          <div style={{ fontSize: 12, color: up ? "var(--t-up)" : "var(--t-down)" }} className="num">
            {up ? "▲" : "▼"} {Math.abs(change).toFixed(selected.decimals)} ({changePct.toFixed(2)}%)
          </div>
        </div>
      </div>

      {/* Chart canvas */}
      <div style={{ flex: 1, position: "relative", minHeight: 0 }}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
             style={{ width: "100%", height: "100%", display: "block", cursor: drag?"grabbing":"crosshair", userSelect: "none" }}
             onMouseMove={onMove} onMouseLeave={()=>{setHover(null); setDrag(null);}}
             onMouseDown={onDown} onMouseUp={onUp}>
          <defs>
            <linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={up?"#00d68f":"#ff4d6d"} stopOpacity="0.3"/>
              <stop offset="100%" stopColor={up?"#00d68f":"#ff4d6d"} stopOpacity="0"/>
            </linearGradient>
          </defs>
          {/* Grid */}
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t,i) => (
            <g key={i}>
              <line x1={pad.l} x2={W-pad.r} y1={pad.t + t*(H-pad.t-pad.b)} y2={pad.t + t*(H-pad.t-pad.b)}
                    stroke="var(--t-border)" strokeDasharray="2 4"/>
              <text x={W-pad.r+8} y={pad.t + t*(H-pad.t-pad.b) + 4} fontSize="10.5" fill="#8b96a9" className="num">
                {fmtPrice(yMax - t * (yMax-yMin), selected.decimals)}
              </text>
            </g>
          ))}

          {/* Chart body by type */}
          {chartType === "candle" && visible.map((c, i) => {
            const cup = c.c >= c.o, x = xs(i);
            const yo = ys(c.o), yc = ys(c.c), yh = ys(c.h), yl = ys(c.l);
            const color = cup ? "#00d68f" : "#ff4d6d";
            return (
              <g key={startIdx+i}>
                <line x1={x} x2={x} y1={yh} y2={yl} stroke={color} strokeWidth={Math.max(1, candleW*0.08)}/>
                <rect x={x-cw/2} y={Math.min(yo,yc)} width={cw} height={Math.max(1.5, Math.abs(yc-yo))} fill={color}/>
              </g>
            );
          })}
          {chartType === "bar" && visible.map((c, i) => {
            const cup = c.c >= c.o, x = xs(i);
            const yo = ys(c.o), yc = ys(c.c), yh = ys(c.h), yl = ys(c.l);
            const color = cup ? "#00d68f" : "#ff4d6d";
            return (
              <g key={startIdx+i} stroke={color} strokeWidth="1.4">
                <line x1={x} x2={x} y1={yh} y2={yl}/>
                <line x1={x-cw/2} x2={x} y1={yo} y2={yo}/>
                <line x1={x} x2={x+cw/2} y1={yc} y2={yc}/>
              </g>
            );
          })}
          {chartType === "area" && (
            <>
              <path d={areaPath} fill="url(#areaGrad)"/>
              <path d={linePath} fill="none" stroke={up?"#00d68f":"#ff4d6d"} strokeWidth="2"/>
            </>
          )}
          {chartType === "line" && (
            <path d={linePath} fill="none" stroke={up?"#00d68f":"#ff4d6d"} strokeWidth="2"/>
          )}

          {/* Indicators on price */}
          {indicators.ma && <Polyline data={ma20} ys={ys} xs={xs} stroke="#3b82f6"/>}
          {indicators.ema && <Polyline data={ema20} ys={ys} xs={xs} stroke="#a855f7"/>}
          {indicators.bb && (
            <>
              <Polyline data={bb.upper} ys={ys} xs={xs} stroke="#f59e0b" opacity={0.7}/>
              <Polyline data={bb.lower} ys={ys} xs={xs} stroke="#f59e0b" opacity={0.7}/>
              <Polyline data={bb.mid} ys={ys} xs={xs} stroke="#f59e0b" opacity={0.4} dash="4 4"/>
            </>
          )}

          {/* Live price line */}
          {liveInView && <>
            <line x1={pad.l} x2={W-pad.r} y1={ys(livePrice)} y2={ys(livePrice)}
                  stroke={up?"var(--t-up)":"var(--t-down)"} strokeDasharray="3 3" strokeWidth="1"/>
            <rect x={W-pad.r+2} y={ys(livePrice)-10} width={70} height={20} fill={up?"var(--t-up)":"var(--t-down)"} rx="3"/>
            <text x={W-pad.r+8} y={ys(livePrice)+4} fontSize="11" fontWeight="700" fill="#fff" className="num">
              {fmtPrice(livePrice, selected.decimals)}
            </text>
          </>}

          {/* Open trade markers — clean horizontal line + side label, no overlay */}
          {trades.map(t => {
            const tup = t.dir === "up";
            const y = ys(t.entry);
            const col = tup ? "#00d68f" : "#ff4d6d";
            return (
              <g key={t.id}>
                <line x1={pad.l} x2={W-pad.r} y1={y} y2={y} stroke={col} strokeWidth="1.2" strokeDasharray="5 4" opacity="0.85"/>
                <rect x={pad.l + 8} y={y - 11} width={92} height={22} rx="3" fill={col}/>
                <text x={pad.l + 14} y={y + 4} fontSize="10.5" fontWeight="700" fill="#fff">
                  {tup ? "▲ BUY" : "▼ SELL"} ${t.amount}
                </text>
                <rect x={W-pad.r+2} y={y-10} width={70} height={20} fill={col} rx="3"/>
                <text x={W-pad.r+8} y={y+4} fontSize="11" fontWeight="700" fill="#fff" className="num">
                  {fmtPrice(t.entry, selected.decimals)}
                </text>
              </g>
            );
          })}

          {/* Crosshair */}
          {hover && (
            <g pointerEvents="none">
              <line x1={hover.x} x2={hover.x} y1={pad.t} y2={H-pad.b} stroke="#5a6478" strokeDasharray="3 3"/>
              <line x1={pad.l} x2={W-pad.r} y1={hover.y} y2={hover.y} stroke="#5a6478" strokeDasharray="3 3"/>
            </g>
          )}
        </svg>

        {/* Tooltip */}
        {hover && visible[hover.i] && (
          <div style={{ position: "absolute", top: 10, left: 10, background: "rgba(10,16,25,0.92)",
                        border: "1px solid var(--t-border)", borderRadius: 6, padding: "8px 12px",
                        fontSize: 11, color: "#cdd5e1", pointerEvents: "none", display: "flex", gap: 14 }}>
            <span>O: <b className="num" style={{ color: "#fff" }}>{fmtPrice(visible[hover.i].o, selected.decimals)}</b></span>
            <span>H: <b className="num" style={{ color: "var(--t-up)" }}>{fmtPrice(visible[hover.i].h, selected.decimals)}</b></span>
            <span>L: <b className="num" style={{ color: "var(--t-down)" }}>{fmtPrice(visible[hover.i].l, selected.decimals)}</b></span>
            <span>C: <b className="num" style={{ color: "#fff" }}>{fmtPrice(visible[hover.i].c, selected.decimals)}</b></span>
          </div>
        )}

        {/* Zoom controls — centered bottom */}
        <div style={{ position: "absolute", bottom: 6, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 0, background: "rgba(20,24,32,0.92)", borderRadius: 4, border: "1px solid #2a2f3a", overflow: "hidden" }}>
          <button onClick={()=>setCandleW(w=>Math.max(3, w/1.3))} title="Zoom out" style={{ width: 28, height: 24, color: "#cdd5e1", fontSize: 16, fontWeight: 400, lineHeight: 1 }}>−</button>
          <div style={{ width: 1, background: "#2a2f3a" }}/>
          <button onClick={resetZoom} title="Resetar (ir agora)" style={{ width: 28, height: 24, color: clampedOffset > 0 ? "var(--t-up)" : "#cdd5e1", display: "grid", placeItems: "center" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h6m6 0h6M12 3v6m0 6v6"/>
            </svg>
          </button>
          <div style={{ width: 1, background: "#2a2f3a" }}/>
          <button onClick={()=>setCandleW(w=>Math.min(80, w*1.3))} title="Zoom in" style={{ width: 28, height: 24, color: "#cdd5e1", fontSize: 16, fontWeight: 400, lineHeight: 1 }}>+</button>
        </div>

        {/* RSI mini-pane */}
        {indicators.rsi && (
          <div style={{ position: "absolute", bottom: 8, left: 8, right: 90, height: 50, background: "rgba(10,16,25,0.85)", borderRadius: 4, padding: 4, pointerEvents: "none" }}>
            <div style={{ fontSize: 10, color: "#8b96a9" }}>RSI 14: <span style={{ color: "#ec4899", fontWeight: 600 }}>{rsi[rsi.length-1]?.toFixed(1) || "—"}</span></div>
            <svg viewBox="0 0 200 30" preserveAspectRatio="none" style={{ width: "100%", height: 30 }}>
              <line x1="0" x2="200" y1={30 - (70/100)*30} y2={30 - (70/100)*30} stroke="#5a6478" strokeDasharray="2 2"/>
              <line x1="0" x2="200" y1={30 - (30/100)*30} y2={30 - (30/100)*30} stroke="#5a6478" strokeDasharray="2 2"/>
              <path d={rsi.map((v,i) => `${i===0?"M":"L"} ${(i/(rsi.length-1))*200} ${30 - (v/100)*30}`).join(" ")}
                    fill="none" stroke="#ec4899" strokeWidth="1.2"/>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

function Polyline({ data, xs, ys, stroke, opacity = 1, dash }) {
  const path = data.map((v,i) => v == null ? null : `${i===0||data[i-1]==null?"M":"L"} ${xs(i)} ${ys(v)}`).filter(Boolean).join(" ");
  return <path d={path} fill="none" stroke={stroke} strokeWidth="1.5" opacity={opacity} strokeDasharray={dash}/>;
}

// Indicator math
function calcSMA(arr, p) {
  return arr.map((_, i) => {
    if (i < p - 1) return null;
    let s = 0; for (let j = i-p+1; j <= i; j++) s += arr[j];
    return s / p;
  });
}
function calcEMA(arr, p) {
  const k = 2 / (p + 1); const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (i === 0) out.push(arr[0]);
    else out.push(arr[i] * k + out[i-1] * (1-k));
  }
  return out;
}
function calcBB(arr, p, mult) {
  const sma = calcSMA(arr, p);
  const upper = [], lower = [], mid = [];
  for (let i = 0; i < arr.length; i++) {
    if (sma[i] == null) { upper.push(null); lower.push(null); mid.push(null); continue; }
    let s = 0; for (let j = i-p+1; j <= i; j++) s += (arr[j] - sma[i]) ** 2;
    const sd = Math.sqrt(s/p);
    upper.push(sma[i] + mult*sd); lower.push(sma[i] - mult*sd); mid.push(sma[i]);
  }
  return { upper, lower, mid };
}
function calcRSI(arr, p) {
  const out = []; let gain = 0, loss = 0;
  for (let i = 0; i < arr.length; i++) {
    if (i === 0) { out.push(50); continue; }
    const d = arr[i] - arr[i-1];
    if (i <= p) {
      if (d > 0) gain += d; else loss -= d;
      if (i === p) {
        const rs = gain / (loss || 1e-9);
        out.push(100 - 100/(1+rs));
      } else out.push(50);
    } else {
      const g = d > 0 ? d : 0, l = d < 0 ? -d : 0;
      gain = (gain * (p-1) + g) / p;
      loss = (loss * (p-1) + l) / p;
      const rs = gain / (loss || 1e-9);
      out.push(100 - 100/(1+rs));
    }
  }
  return out;
}

const CandleIcon = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><line x1="3" y1="1" x2="3" y2="11" stroke="currentColor" strokeWidth="1"/><rect x="1.5" y="3" width="3" height="5" fill="currentColor"/><line x1="9" y1="2" x2="9" y2="10" stroke="currentColor" strokeWidth="1"/><rect x="7.5" y="5" width="3" height="3" fill="currentColor"/></svg>;
const LineIcon = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><polyline points="1,9 4,5 7,7 11,2" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg>;
const AreaIcon = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><polygon points="1,9 4,5 7,7 11,2 11,11 1,11" fill="currentColor" opacity="0.5"/><polyline points="1,9 4,5 7,7 11,2" stroke="currentColor" strokeWidth="1" fill="none"/></svg>;
const BarIcon = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1"><line x1="3" y1="1" x2="3" y2="11"/><line x1="1.5" y1="4" x2="3" y2="4"/><line x1="3" y1="8" x2="4.5" y2="8"/><line x1="9" y1="2" x2="9" y2="10"/><line x1="7.5" y1="6" x2="9" y2="6"/><line x1="9" y1="3" x2="10.5" y2="3"/></svg>;

// =================== BOTTOM PANEL ===================
function BottomPanel({ trades }) {
  const [tab, setTab] = tS("open");
  const [collapsed, setCollapsed] = tS(false);
  const open = trades.filter(t => t.status === "open");
  const closed = trades.filter(t => t.status !== "open");
  const display = tab === "open" ? open : closed;
  const todayProfit = closed.reduce((a,c)=>a + (c.status==="won" ? (c.payoutAmt-c.amount) : -c.amount), 0);
  return (
    <div style={{ background: "var(--t-panel)", borderRadius: 8, border: "1px solid var(--t-border)", height: collapsed ? 38 : 160, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0, transition: "height .2s" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 14px", borderBottom: collapsed ? "none" : "1px solid var(--t-border)" }}>
        <div style={{ display: "flex", gap: 16 }}>
          <button onClick={()=>{setTab("open"); setCollapsed(false);}} style={{ fontSize: 13, fontWeight: tab==="open"?600:400, color: tab==="open"?"#fff":"#8b96a9" }}>
            Posições abertas {open.length > 0 && <span style={{ marginLeft: 6, padding: "1px 6px", background: "var(--t-up)", color: "#fff", borderRadius: 8, fontSize: 11 }}>{open.length}</span>}
          </button>
          <button onClick={()=>{setTab("history"); setCollapsed(false);}} style={{ fontSize: 13, fontWeight: tab==="history"?600:400, color: tab==="history"?"#fff":"#8b96a9" }}>Histórico</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 12, color: "#8b96a9" }}>
            Lucro de hoje: <span className="num" style={{ color: todayProfit>=0?"var(--t-up)":"var(--t-down)", fontWeight: 600 }}>
              {todayProfit>=0?"+":""}${todayProfit.toFixed(2)}
            </span>
          </div>
          <button onClick={()=>setCollapsed(!collapsed)} title={collapsed?"Expandir":"Recolher"}
                  style={{ color: "#8b96a9", padding: 2, transform: collapsed?"rotate(180deg)":"none" }}>
            <I.ChevronDown size={16}/>
          </button>
        </div>
      </div>
      {!collapsed && <></>}
      {!collapsed && <div style={{ flex: 1, overflowY: "auto" }}>
        {display.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "#5a6478", fontSize: 13 }}>
            {tab==="open" ? "Nenhuma posição aberta. Faça sua primeira previsão!" : "Nenhuma operação concluída ainda."}
          </div>
        ) : (
          <table style={{ width: "100%", fontSize: 12.5 }}>
            <thead style={{ background: "var(--t-panel-2)", position: "sticky", top: 0 }}>
              <tr>{["ID","Ativo","Direção","Valor","Entrada","Atual","Tempo","Status"].map(h=>(
                <th key={h} style={{ textAlign: "left", padding: "8px 14px", color: "#8b96a9", fontWeight: 500, fontSize: 11 }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {display.map(t => (
                <tr key={t.id} style={{ borderBottom: "1px solid var(--t-border)" }}>
                  <td style={{ padding: "8px 14px", color: "#8b96a9" }} className="num">{t.id}</td>
                  <td style={{ padding: "8px 14px" }}>{t.asset}</td>
                  <td style={{ padding: "8px 14px", color: t.dir==="up"?"var(--t-up)":"var(--t-down)", fontWeight: 600 }}>
                    {t.dir==="up"?"▲ COMPRA":"▼ VENDA"}
                  </td>
                  <td style={{ padding: "8px 14px" }} className="num">${t.amount.toFixed(2)}</td>
                  <td style={{ padding: "8px 14px" }} className="num">{fmtPrice(t.entry, t.decimals||4)}</td>
                  <td style={{ padding: "8px 14px" }} className="num">{fmtPrice(t.currentPrice||t.entry, t.decimals||4)}</td>
                  <td style={{ padding: "8px 14px" }} className="num">
                    {t.status==="open" ? `${Math.max(0, t.duration - t.elapsed).toFixed(0)}s` : `${t.duration}s`}
                  </td>
                  <td style={{ padding: "8px 14px" }}>
                    {t.status==="open" && <span style={{ color: "var(--blue)" }}>● Em andamento</span>}
                    {t.status==="won" && <span style={{ color: "var(--t-up)", fontWeight: 600 }} className="num">+${(t.payoutAmt-t.amount).toFixed(2)}</span>}
                    {t.status==="lost" && <span style={{ color: "var(--t-down)", fontWeight: 600 }} className="num">-${t.amount.toFixed(2)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>}
    </div>
  );
}

// =================== ORDER PANEL (Avalon-style, minimalist) ===================
function OrderPanel({ selected, amount, setAmount, duration, setDuration, placeTrade, balance, livePrice, trades = [] }) {
  const PRESETS = [10, 20, 50, 100, 200, 500, 1000, 2500];
  const DURATIONS = [
    { label: "5s", sec: 5 }, { label: "15s", sec: 15 }, { label: "30s", sec: 30 },
    { label: "1m", sec: 60 }, { label: "5m", sec: 300 }, { label: "15m", sec: 900 },
    { label: "1h", sec: 3600 }, { label: "4h", sec: 14400 },
  ];
  const [showDur, setShowDur] = tS(false);
  const spread = livePrice * 0.0001;
  const bid = livePrice - spread;
  const ask = livePrice + spread;
  const pipSize = selected.decimals >= 3 ? Math.pow(10, -(selected.decimals - 1)) : 0.01;
  const spreadPips = Math.round((ask - bid) / pipSize * 10) / 10;
  const valid = amount > 0 && amount <= balance;
  const profit = amount * (selected.payout / 100);

  const splitPrice = (p) => {
    const s = fmtPrice(p, selected.decimals);
    if (s.length <= 2) return [s, ""];
    return [s.slice(0, -2), s.slice(-2)];
  };
  const [askBig, askSmall] = splitPrice(ask);
  const [bidBig, bidSmall] = splitPrice(bid);

  return (
    <aside style={{ width: 232, background: "#070912", borderLeft: "1px solid #14171f",
                    padding: 12, display: "flex", flexDirection: "column", gap: 10, overflow: "auto" }}>
      {/* Asset chip header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 4px 4px" }}>
        {window.AssetIcon && <window.AssetIcon asset={selected} size={26}/>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selected.sym}</div>
          <div style={{ fontSize: 10, color: "#6b7587", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selected.name}</div>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--t-up)" }}>{selected.payout}%</span>
      </div>

      {/* Amount header */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 10, color: "#6b7587", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>Valor</span>
          <span className="num" style={{ fontSize: 10.5, color: "#5a6478" }}>Saldo ${balance.toFixed(0)}</span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 4 }}>
          <span style={{ color: "#7b8595", fontSize: 18, fontWeight: 500 }}>$</span>
          <span className="num" style={{ fontSize: 28, fontWeight: 700, color: "#fff", lineHeight: 1, letterSpacing: "-.01em" }}>{Math.round(amount)}</span>
        </div>
      </div>

      {/* Preset chips */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {PRESETS.map(v => {
          const on = amount === v;
          return (
            <button key={v} onClick={()=>setAmount(v)}
              style={{ padding: "8px 0", fontSize: 11.5, fontWeight: 600, borderRadius: 5,
                       color: on ? "#fff" : "#9aa3b5",
                       background: on ? "#15181f" : "#0e1116",
                       border: "1px solid " + (on ? "var(--t-up)" : "#1a1d24"),
                       cursor: "pointer", transition: "color .12s, border-color .12s" }}>
              ${v >= 1000 ? (v/1000)+"k" : v}
            </button>
          );
        })}
      </div>

      {/* Fine adjust */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <button onClick={()=>setAmount(a=>Math.max(1, a - 1))}
          style={{ width: 32, height: 28, color: "#9aa3b5", fontSize: 16, lineHeight: 1,
                   background: "#0e1116", border: "1px solid #1a1d24", borderRadius: 5, cursor: "pointer" }}>−</button>
        <button onClick={()=>setAmount(a=>Math.max(1, Math.round(a / 2)))}
          style={{ height: 28, padding: "0 10px", color: "#9aa3b5", fontSize: 10, fontWeight: 700, letterSpacing: ".06em",
                   background: "#0e1116", border: "1px solid #1a1d24", borderRadius: 5, cursor: "pointer" }}>½</button>
        <button onClick={()=>setAmount(a=>Math.min(balance, a * 2))}
          style={{ height: 28, padding: "0 10px", color: "#9aa3b5", fontSize: 10, fontWeight: 700, letterSpacing: ".06em",
                   background: "#0e1116", border: "1px solid #1a1d24", borderRadius: 5, cursor: "pointer" }}>×2</button>
        <button onClick={()=>setAmount(a=>clampAmt(a + 1, balance))}
          style={{ width: 32, height: 28, color: "#9aa3b5", fontSize: 16, lineHeight: 1,
                   background: "#0e1116", border: "1px solid #1a1d24", borderRadius: 5, cursor: "pointer" }}>+</button>
      </div>

      {/* Expiration row */}
      <div style={{ position: "relative" }}>
        <button onClick={()=>setShowDur(v=>!v)}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                   width: "100%", padding: "9px 12px", background: "#0e1116",
                   border: "1px solid #1a1d24", borderRadius: 5, cursor: "pointer",
                   color: "#fff" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 11, color: "#7b8595", fontWeight: 500 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            Tempo
          </span>
          <span className="num" style={{ fontSize: 13, fontWeight: 700 }}>{duration.label}</span>
        </button>
        {showDur && (
          <>
            <div onClick={()=>setShowDur(false)} style={{ position: "fixed", inset: 0, zIndex: 25 }}/>
            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
                          background: "#0c0f17", border: "1px solid #1f232b", borderRadius: 8,
                          padding: 6, zIndex: 30, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4,
                          animation: "nx-pop-in .14s ease-out" }}>
              {DURATIONS.map(d => {
                const on = duration.sec === d.sec;
                return (
                  <button key={d.label} onClick={()=>{ setDuration(d); setShowDur(false); }}
                    style={{ padding: "8px 0", fontSize: 11, fontWeight: 600, borderRadius: 5,
                             color: on ? "#fff" : "#9aa3b5",
                             background: on ? "#15181f" : "#0e1116",
                             border: "1px solid " + (on ? "var(--t-up)" : "#1a1d24"),
                             cursor: "pointer" }}>{d.label}</button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* BUY */}
      <button onClick={()=>valid && placeTrade("up")} disabled={!valid}
        className="nx-trade-btn"
        style={{ padding: "10px 16px", height: 56, borderRadius: 10,
                 background: valid?"linear-gradient(180deg,#00d68f,#00b878)":"#0e1f1a",
                 color: "#03150e", border: "1px solid " + (valid?"#00d68f":"#143027"),
                 cursor: valid?"pointer":"not-allowed",
                 display: "flex", alignItems: "center", justifyContent: "space-between",
                 position: "relative", overflow: "hidden",
                 boxShadow: valid?"0 6px 18px rgba(0,214,143,0.34)":"none" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: ".08em" }}>BUY</span>
          <span className="num" style={{ fontSize: 11, fontWeight: 500, opacity: 0.85, marginTop: 1 }}>+{selected.payout}% · ${profit.toFixed(2)}</span>
        </div>
        <span className="num" style={{ fontSize: 14, fontWeight: 700 }}>
          {askBig}<span style={{ fontSize: 17, fontWeight: 800, marginLeft: 1 }}>{askSmall}</span>
        </span>
      </button>

      {/* Spread */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 8px", marginTop: -2, marginBottom: -2 }}>
        <span style={{ fontSize: 10.5, color: "#5a6478", fontWeight: 500 }}>Spread</span>
        <span className="num" style={{ fontSize: 11, color: "#7b8595", fontWeight: 600 }}>{spreadPips.toFixed(1)}</span>
      </div>

      {/* SELL */}
      <button onClick={()=>valid && placeTrade("down")} disabled={!valid}
        className="nx-trade-btn"
        style={{ padding: "10px 16px", height: 56, borderRadius: 10,
                 background: valid?"linear-gradient(180deg,#ff4d6d,#d92e4a)":"#1f0d12",
                 color: "#fff", border: "1px solid " + (valid?"#ff4d6d":"#3a121a"),
                 cursor: valid?"pointer":"not-allowed",
                 display: "flex", alignItems: "center", justifyContent: "space-between",
                 position: "relative", overflow: "hidden",
                 boxShadow: valid?"0 6px 18px rgba(255,77,109,0.34)":"none" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: ".08em" }}>SELL</span>
          <span className="num" style={{ fontSize: 11, fontWeight: 500, opacity: 0.85, marginTop: 1 }}>+{selected.payout}% · ${profit.toFixed(2)}</span>
        </div>
        <span className="num" style={{ fontSize: 14, fontWeight: 700 }}>
          {bidBig}<span style={{ fontSize: 17, fontWeight: 800, marginLeft: 1 }}>{bidSmall}</span>
        </span>
      </button>
      <div style={{ flex: 1 }}/>
    </aside>
  );
}


// =================== MOBILE ORDER BAR ===================
function MobileOrderBar({ selected, amount, setAmount, duration, setDuration, placeTrade, balance, livePrice }) {
  const [showDur, setShowDur] = tS(false);
  const valid = amount >= 1 && amount <= balance;
  const profit = amount * selected.payout / 100;
  const stepBtn = { width: 40, height: 40, flexShrink: 0, borderRadius: 9, fontSize: 20, lineHeight: 1,
    color: "var(--t-text)", background: "var(--t-panel-2)", border: "1px solid var(--t-border)", cursor: "pointer" };
  const side = (dir, label, grad, fg, glow) => (
    <button onClick={() => valid && placeTrade(dir)} disabled={!valid}
      style={{ flex: 1, height: 52, borderRadius: 12, border: "none", cursor: valid ? "pointer" : "not-allowed",
        background: valid ? grad : "var(--t-panel-2)", color: valid ? fg : "var(--t-text-dim)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        boxShadow: valid ? glow : "none", opacity: valid ? 1 : 0.6 }}>
      <span style={{ fontSize: 15, fontWeight: 800, letterSpacing: ".08em" }}>{label}</span>
      <span className="num" style={{ fontSize: 11, fontWeight: 600, opacity: 0.9 }}>+${profit.toFixed(2)}</span>
    </button>
  );
  return (
    <div style={{ flexShrink: 0, background: "var(--t-glass-strong)", borderTop: "1px solid var(--t-border)",
      backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
      padding: "10px 12px calc(10px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button onClick={() => setAmount(a => clampAmt(a - 5, balance))} style={stepBtn}>−</button>
        <div style={{ flex: 1, textAlign: "center", lineHeight: 1.15 }}>
          <div style={{ fontSize: 9.5, color: "var(--t-text-dim)", textTransform: "uppercase", letterSpacing: ".08em" }}>Valor · saldo ${balance.toFixed(0)}</div>
          <div className="num" style={{ fontSize: 22, fontWeight: 700, color: "var(--t-text)" }}>${Math.round(amount)}</div>
        </div>
        <button onClick={() => setAmount(a => clampAmt(a + 5, balance))} style={stepBtn}>+</button>
        <button onClick={() => setShowDur(v => !v)}
          style={{ flexShrink: 0, height: 40, padding: "0 12px", borderRadius: 9, cursor: "pointer",
            background: "var(--t-panel-2)", border: "1px solid var(--t-border)", color: "var(--t-text)", lineHeight: 1.1 }}>
          <div style={{ fontSize: 9, color: "var(--t-text-dim)" }}>Tempo</div>
          <div className="num" style={{ fontSize: 14, fontWeight: 700 }}>{duration.label}</div>
        </button>
      </div>
      {showDur && (
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
          {DURATIONS.map(d => {
            const on = duration.sec === d.sec;
            return (
              <button key={d.label} onClick={() => { setDuration(d); setShowDur(false); }}
                style={{ flexShrink: 0, padding: "8px 14px", borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                  background: on ? "var(--t-up-soft)" : "var(--t-panel)", color: on ? "var(--t-up)" : "var(--t-text-muted)",
                  border: "1px solid " + (on ? "var(--t-up)" : "var(--t-border)") }}>{d.label}</button>
            );
          })}
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        {side("up", "BUY", "linear-gradient(180deg,#00d68f,#00b878)", "#03150e", "0 6px 18px rgba(0,214,143,0.34)")}
        {side("down", "SELL", "linear-gradient(180deg,#ff4d6d,#d92e4a)", "#fff", "0 6px 18px rgba(255,77,109,0.34)")}
      </div>
      {!valid && <div style={{ fontSize: 10.5, color: "var(--t-amber)", textAlign: "center" }}>
        {amount > balance ? "Valor acima do saldo disponível" : "Valor mínimo de $1"}
      </div>}
    </div>
  );
}

// =================== FOOTER ===================
function Footer({ onChat }) {
  const [time, setTime] = tS(new Date());
  tE(() => { const id = setInterval(()=>setTime(new Date()), 1000); return ()=>clearInterval(id); }, []);
  return (
    <div style={{ height: 32, background: "#0a1019", borderTop: "1px solid var(--t-border)",
                  display: "flex", alignItems: "center", padding: "0 14px", fontSize: 11.5, color: "#8b96a9", gap: 14, flexShrink: 0 }}>
      <button onClick={onChat} style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--t-down)", fontWeight: 700 }}>
        <I.Chat size={13}/> SUPORTE
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}><I.Help size={12}/> support@feroxbroker.com</div>
      <div style={{ color: "#5a6478" }}>Ambiente de simulação · conteúdo educacional · resultados variáveis conforme o mercado</div>
      <div style={{ flex: 1 }}/>
      <div>HORA ATUAL: <span style={{ color: "#fff", fontWeight: 500 }} className="num">
        {time.toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit"}).toUpperCase()}
      </span></div>
    </div>
  );
}

// =================== ADD ASSET MODAL — Avalon-style picker ===================
function AddAssetModal({ onClose, activeAssets, setActiveAssets, setSelected }) {
  const [q, setQ] = tS("");
  const [cat, setCat] = tS("trending"); // trending | short5 | short15 | long
  const [region, setRegion] = tS("ww"); // ww | br
  const [marketType, setMarketType] = tS("ALL"); // ALL|FX|OTC|CRYPTO|STOCK|COMMODITY|INDEX
  const [typeOpen, setTypeOpen] = tS(false);
  const AI = window.AssetIcon;
  const isActive = (a) => activeAssets.find(x => x.sym === a.sym);

  const filtered = ASSETS.filter(a => {
    if (q) {
      const qq = q.toLowerCase();
      if (!a.sym.toLowerCase().includes(qq) && !a.name.toLowerCase().includes(qq)) return false;
    }
    if (marketType !== "ALL" && a.type !== marketType) return false;
    if (region === "br" && a.region !== "br") return false;
    if (cat === "trending") return a.trending;
    if (cat === "short5")   return a.expiry.includes("short5");
    if (cat === "short15")  return a.expiry.includes("short15");
    if (cat === "long")     return a.expiry.includes("long");
    return true;
  });

  // Gainers & Last week (deterministic from ch5m)
  const gainers = [...filtered].sort((a,b) => b.ch5m - a.ch5m).slice(0, 3);
  const losers  = [...filtered].sort((a,b) => a.ch5m - b.ch5m).slice(0, 3);

  const CAT_LABEL = {
    trending: "Em alta",
    short5:   "Até 5 min",
    short15:  "Até 15 min",
    long:     "Expiração longa",
  };
  const CAT_COUNT = {
    trending: ASSETS.filter(a => a.trending).length,
    short5:   ASSETS.filter(a => a.expiry.includes("short5")).length,
    short15:  ASSETS.filter(a => a.expiry.includes("short15")).length,
    long:     ASSETS.filter(a => a.expiry.includes("long")).length,
  };
  const CAT_ICON = {
    trending: <I.TrendingUp size={16}/>,
    short5:   <I.Zap size={16}/>,
    short15:  <I.Zap size={16}/>,
    long:     <I.DollarSign size={16}/>,
  };

  const Card = ({ a, label }) => (
    <button onClick={()=>{ if(!isActive(a)) setActiveAssets([...activeAssets, a]); setSelected(a); onClose(); }}
      style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14, width: "100%",
               borderRadius: 8, color: "#fff", textAlign: "left",
               background: "#1c2029", border: "1px solid #262b35",
               minHeight: 130, cursor: "pointer" }}
      onMouseEnter={e=>e.currentTarget.style.borderColor="#3a3f4d"}
      onMouseLeave={e=>e.currentTarget.style.borderColor="#262b35"}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <AI asset={a} size={28}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.sym}</div>
          <div style={{ fontSize: 11, color: "#7b8595" }}>{a.type === "OTC" ? "OTC" : a.type === "FX" ? "Forex" : a.type === "CRYPTO" ? "Cripto" : a.type === "STOCK" ? "Ação" : a.type === "INDEX" ? "Índice" : "Commodity"}</div>
        </div>
        {label && <div style={{ fontSize: 9, fontWeight: 800, color: label==="HOT"?"#fbbf24":"var(--t-up)", letterSpacing: 1 }}>{label}</div>}
      </div>
      <div style={{ marginTop: "auto" }}>
        <div style={{ fontSize: 11, color: "#7b8595" }}>Lucro</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--t-up)", lineHeight: 1.1 }}>{a.payout}%</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, paddingTop: 8, borderTop: "1px solid #262b35" }}>
        <div>
          <div style={{ fontSize: 10, color: "#7b8595" }}>Preço</div>
          <div className="num" style={{ fontSize: 12, color: "#cdd5e1" }}>{fmtPrice(a.price, a.decimals)}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 10, color: "#7b8595" }}>Variação 5 min</div>
          <div className="num" style={{ fontSize: 12, color: a.ch5m >= 0 ? "var(--t-up)" : "var(--t-down)", fontWeight: 600 }}>
            {a.ch5m >= 0 ? "+" : ""}{a.ch5m.toFixed(2)}%
          </div>
        </div>
      </div>
    </button>
  );

  const ROW = (a) => (
    <button key={a.sym} onClick={()=>{ if(!isActive(a)) setActiveAssets([...activeAssets, a]); setSelected(a); onClose(); }}
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", width: "100%",
               borderRadius: 6, color: "#fff", textAlign: "left",
               background: isActive(a) ? "#1f2530" : "transparent" }}
      onMouseEnter={e=>e.currentTarget.style.background="#1c2029"}
      onMouseLeave={e=>e.currentTarget.style.background=isActive(a)?"#1f2530":"transparent"}>
      <AI asset={a} size={26}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 500, fontSize: 13 }}>{a.sym}</div>
        <div style={{ fontSize: 11, color: "#7b8595" }}>{a.name}</div>
      </div>
      <div className="num" style={{ fontSize: 12, color: "#cdd5e1", minWidth: 70, textAlign: "right" }}>{fmtPrice(a.price, a.decimals)}</div>
      <div className="num" style={{ fontSize: 11, minWidth: 56, textAlign: "right", color: a.ch5m >= 0 ? "var(--t-up)" : "var(--t-down)", fontWeight: 600 }}>
        {a.ch5m >= 0 ? "+" : ""}{a.ch5m.toFixed(2)}%
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--t-up)", minWidth: 44, textAlign: "right" }}>{a.payout}%</div>
      {isActive(a) && <I.Check size={16} style={{ color: "var(--t-up)" }}/>}
    </button>
  );

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.65)", display: "grid", placeItems: "center", zIndex: 100 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: "min(960px, 95vw)", height: "min(640px, 85vh)", background: "#13161c", border: "1px solid #262b35", borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div style={{ padding: "14px 18px", borderBottom: "1px solid #262b35", display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <I.Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#7b8595" }}/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar por nome ou ticker"
                   style={{ width: "100%", height: 38, background: "#0e1116", border: "1px solid #262b35", borderRadius: 6, color: "#fff", padding: "0 12px 0 38px", fontSize: 13, outline: "none" }}/>
          </div>
          <button onClick={onClose} style={{ width: 36, height: 36, color: "#7b8595", borderRadius: 6 }}><I.X size={18}/></button>
        </div>

        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          {/* Left rail — categories */}
          <div style={{ width: 220, borderRight: "1px solid #262b35", padding: "10px 8px", display: "flex", flexDirection: "column", gap: 2, background: "#0f1217" }}>
            {["trending","short5","short15","long"].map(k => (
              <button key={k} onClick={()=>setCat(k)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 6,
                         color: cat===k ? "#fff" : "#9aa3b5", textAlign: "left",
                         background: cat===k ? "#1f2530" : "transparent",
                         fontSize: 13, fontWeight: cat===k ? 600 : 500 }}>
                <span style={{ color: cat===k ? "var(--t-up)" : "#7b8595" }}>{CAT_ICON[k]}</span>
                <span style={{ flex: 1 }}>{CAT_LABEL[k]}</span>
                <span style={{ fontSize: 11, color: "#7b8595", fontWeight: 600 }}>{CAT_COUNT[k]}</span>
              </button>
            ))}
          </div>

          {/* Right — content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {/* Sub-header — market type + region */}
            <div style={{ padding: "12px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ position: "relative" }}>
                <button onClick={()=>setTypeOpen(!typeOpen)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#1c2029", border: "1px solid #262b35", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 500, minWidth: 160 }}>
                  <span style={{ flex: 1, textAlign: "left" }}>
                    {marketType==="ALL"?"Todos os mercados":marketType==="FX"?"Forex":marketType==="OTC"?"OTC":marketType==="CRYPTO"?"Cripto":marketType==="STOCK"?"Ações":marketType==="INDEX"?"Índices":"Commodities"}
                  </span>
                  <I.ChevronDown size={14}/>
                </button>
                {typeOpen && (
                  <>
                    <div onClick={()=>setTypeOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 1 }}/>
                    <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, background: "#1c2029", border: "1px solid #262b35", borderRadius: 6, minWidth: 180, padding: 4, zIndex: 2, boxShadow: "0 10px 30px rgba(0,0,0,.4)" }}>
                      {[["ALL","Todos os mercados"],["FX","Forex"],["OTC","OTC"],["STOCK","Ações"],["COMMODITY","Commodities"],["INDEX","Índices"],["CRYPTO","Cripto"]].map(([k,l]) => (
                        <button key={k} onClick={()=>{ setMarketType(k); setTypeOpen(false); }}
                          style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 4, color: marketType===k?"#fff":"#cdd5e1", background: marketType===k?"#2a303d":"transparent", fontSize: 13 }}>
                          {l}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: "flex", background: "#0e1116", border: "1px solid #262b35", borderRadius: 6, padding: 2 }}>
                {[["ww","Mundial"],["br","Brasil"]].map(([k,l]) => (
                  <button key={k} onClick={()=>setRegion(k)}
                    style={{ padding: "6px 16px", fontSize: 12, fontWeight: 600, borderRadius: 4,
                             color: region===k?"#fff":"#9aa3b5",
                             background: region===k?"#1f2530":"transparent" }}>{l}</button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "0 18px 18px" }}>
              {filtered.length === 0 && (
                <div style={{ padding: 60, textAlign: "center", color: "#5a6478" }}>Nenhum ativo encontrado</div>
              )}

              {!q && filtered.length > 0 && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10, marginTop: 4 }}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#fff" }}>Em destaque</h4>
                    <span style={{ fontSize: 11, color: "#7b8595" }}>Última semana</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 18 }}>
                    {gainers.map(a => <Card key={a.sym} a={a} label={a.hot ? "HOT" : "ALTA"}/>)}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#fff" }}>Em queda</h4>
                    <span style={{ fontSize: 11, color: "#7b8595" }}>Última semana</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 18 }}>
                    {losers.map(a => <Card key={a.sym} a={a} label="QUEDA"/>)}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#fff" }}>Todos os ativos</h4>
                    <span style={{ fontSize: 11, color: "#7b8595" }}>{filtered.length} encontrados</span>
                  </div>
                </>
              )}
              <div>
                {filtered.map(a => ROW(a))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =================== CHAT ===================
function ChatModal({ onClose }) {
  const [msgs, setMsgs] = tS([
    { from: "agent", text: "Olá! Sou Ana, do suporte Ferox. Como posso ajudar?", time: "13:22" },
  ]);
  const [text, setText] = tS("");
  const send = () => {
    if (!text.trim()) return;
    setMsgs(m => [...m, { from: "me", text, time: new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}) }]);
    setText("");
    setTimeout(() => setMsgs(m => [...m, { from: "agent", text: "Recebi sua mensagem. Um agente vai responder em instantes.", time: new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}) }]), 1100);
  };
  return (
    <div style={{ position: "fixed", bottom: 50, right: 20, width: 360, height: 480, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, zIndex: 100, display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,.4)" }}>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#16a34a,#2563eb)", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 13 }}>A</div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13, color: "#fff" }}>Suporte Ferox</div>
            <div style={{ fontSize: 11, color: "var(--t-up)" }}>● Online</div>
          </div>
        </div>
        <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={16}/></button>
      </div>
      <div style={{ flex: 1, padding: 14, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        {msgs.map((m,i) => (
          <div key={i} style={{ alignSelf: m.from==="me"?"flex-end":"flex-start", maxWidth: "78%" }}>
            <div style={{ padding: "8px 12px", borderRadius: 10, fontSize: 13, color: "#fff",
                          background: m.from==="me" ? "var(--blue)" : "var(--t-panel-2)" }}>{m.text}</div>
            <div style={{ fontSize: 10, color: "#5a6478", marginTop: 3, textAlign: m.from==="me"?"right":"left" }}>{m.time}</div>
          </div>
        ))}
      </div>
      <div style={{ padding: 12, borderTop: "1px solid var(--t-border)", display: "flex", gap: 8 }}>
        <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()}
               placeholder="Digite sua mensagem..." style={{ flex: 1, height: 36, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 6, color: "#fff", padding: "0 12px", fontSize: 13, outline: "none" }}/>
        <button onClick={send} style={{ height: 36, padding: "0 14px", background: "var(--t-up)", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: 13 }}>Enviar</button>
      </div>
    </div>
  );
}

// =================== DEPOSIT ===================
function DepositModal({ onClose, addBalance }) {
  const [amt, setAmt] = tS(100);
  const [method, setMethod] = tS("PIX");
  const submit = () => { addBalance(amt); onClose(); };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "grid", placeItems: "center", zIndex: 100 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 480, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Depósito</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 20 }}>
          <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, marginBottom: 8 }}>Valor</div>
          <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--t-border)", borderRadius: 6, padding: "0 14px", background: "var(--t-bg)", marginBottom: 10 }}>
            <span style={{ color: "#8b96a9", fontSize: 18 }}>$</span>
            <input type="number" value={amt} onChange={e=>setAmt(Math.max(1, +e.target.value || 1))} className="num"
                   style={{ flex: 1, height: 48, background: "transparent", border: "none", color: "#fff", fontSize: 22, fontWeight: 600, outline: "none", paddingLeft: 8 }}/>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6, marginBottom: 18 }}>
            {[50, 100, 500, 1000].map(v => (
              <button key={v} onClick={()=>setAmt(v)} style={{ padding: "8px 0", fontSize: 12, color: "#cdd5e1",
                                                                 border: "1px solid var(--t-border)", borderRadius: 4,
                                                                 background: amt===v?"var(--t-panel-2)":"transparent" }}>${v}</button>
            ))}
          </div>
          <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, marginBottom: 8 }}>Método</div>
          <div style={{ display: "grid", gap: 6, marginBottom: 18 }}>
            {[
              { id: "PIX", label: "PIX", sub: "Instantâneo · 0% taxa", icon: "🇧🇷" },
              { id: "CARD", label: "Cartão de Crédito", sub: "Visa, Mastercard · 0% taxa", icon: "💳" },
              { id: "USDT", label: "USDT (TRC20)", sub: "Cripto · 0% taxa", icon: "₮" },
              { id: "BANK", label: "Transferência Bancária", sub: "1-3 dias úteis · 0% taxa", icon: "🏦" },
            ].map(m => (
              <button key={m.id} onClick={()=>setMethod(m.id)}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: 12,
                         border: "1px solid " + (method===m.id?"var(--t-up)":"var(--t-border)"),
                         borderRadius: 6, color: "#fff", textAlign: "left",
                         background: method===m.id?"var(--t-panel-2)":"transparent" }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--t-bg)", display: "grid", placeItems: "center", fontSize: 16 }}>{m.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{m.label}</div>
                  <div style={{ fontSize: 11, color: "#8b96a9" }}>{m.sub}</div>
                </div>
                <div style={{ width: 16, height: 16, borderRadius: "50%", border: "1.5px solid " + (method===m.id?"var(--t-up)":"#5a6478"), display: "grid", placeItems: "center" }}>
                  {method===m.id && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--t-up)" }}/>}
                </div>
              </button>
            ))}
          </div>
          <button onClick={submit} style={{ width: "100%", height: 48, background: "var(--t-up)", color: "#fff", borderRadius: 6, fontSize: 15, fontWeight: 700 }}>
            Depositar ${amt.toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  );
}

// =================== SETTINGS ===================
function SettingsModal({ onClose, lang, setLang, t }) {
  const [tab, setTab] = tS("general");
  const [pendingLang, setPendingLang] = tS(lang);
  const [pendingTimezone, setPendingTimezone] = tS(localStorage.getItem("nx_tz") || "BR");
  const [pendingTheme, setPendingTheme] = tS(localStorage.getItem("nx_theme") || "dark");
  const [show2FA, setShow2FA] = tS(false);
  const [showSessions, setShowSessions] = tS(false);
  const [showLoginHistory, setShowLoginHistory] = tS(false);
  const [savedTick, setSavedTick] = tS(false);

  const dirty = pendingLang !== lang || pendingTimezone !== (localStorage.getItem("nx_tz") || "BR") || pendingTheme !== (localStorage.getItem("nx_theme") || "dark");

  const apply = () => {
    setLang(pendingLang);
    localStorage.setItem("nx_lang", pendingLang);
    localStorage.setItem("nx_tz", pendingTimezone);
    localStorage.setItem("nx_theme", pendingTheme);
    setSavedTick(true);
    setTimeout(() => setSavedTick(false), 1500);
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "grid", placeItems: "center", zIndex: 100 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 600, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>{t("settings")}</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ display: "flex", borderBottom: "1px solid var(--t-border)" }}>
          {[["general",t("general")],["chart",t("chart")],["sound",t("sound")],["account",t("account")]].map(([k,l]) => (
            <button key={k} onClick={()=>setTab(k)} style={{ padding: "10px 18px", fontSize: 13, color: tab===k?"#fff":"#8b96a9",
                              borderBottom: "2px solid " + (tab===k?"var(--t-up)":"transparent"), marginBottom: -1 }}>{l}</button>
          ))}
        </div>
        <div style={{ padding: 20, color: "#cdd5e1", fontSize: 13, minHeight: 280 }}>
          {tab === "general" && (
            <div style={{ display: "grid", gap: 14 }}>
              <SettingRow label={t("language")} control={
                <select value={pendingLang} onChange={e=>setPendingLang(e.target.value)} style={settingSelect}>
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>}/>
              <SettingRow label={t("timezone")} control={
                <select value={pendingTimezone} onChange={e=>setPendingTimezone(e.target.value)} style={settingSelect}>
                  <option value="BR">GMT-3 São Paulo</option><option value="NY">GMT-5 New York</option>
                  <option value="LON">GMT+0 London</option><option value="TKY">GMT+9 Tokyo</option>
                </select>}/>
              <SettingRow label={t("theme")} control={
                <select value={pendingTheme} onChange={e=>setPendingTheme(e.target.value)} style={settingSelect}>
                  <option value="dark">{lang==="en"?"Dark":lang==="es"?"Oscuro":"Escuro"}</option>
                  <option value="light">{lang==="en"?"Light":lang==="es"?"Claro":"Claro"}</option>
                </select>}/>
              <SettingRow label={t("confirmTrades")} control={<Toggle defaultOn={false}/>}/>
            </div>
          )}
          {tab === "chart" && (
            <div style={{ display: "grid", gap: 14 }}>
              <SettingRow label={t("showGrid")} control={<Toggle defaultOn={true}/>}/>
              <SettingRow label={t("showVolume")} control={<Toggle defaultOn={false}/>}/>
              <SettingRow label={t("openTradeLines")} control={<Toggle defaultOn={true}/>}/>
              <SettingRow label={t("crosshair")} control={<Toggle defaultOn={true}/>}/>
            </div>
          )}
          {tab === "sound" && (
            <div style={{ display: "grid", gap: 14 }}>
              <SettingRow label={t("soundOpen")} control={<Toggle defaultOn={true}/>}/>
              <SettingRow label={t("soundWin")} control={<Toggle defaultOn={true}/>}/>
              <SettingRow label={t("soundLose")} control={<Toggle defaultOn={true}/>}/>
              <SettingRow label={t("soundNotif")} control={<Toggle defaultOn={true}/>}/>
            </div>
          )}
          {tab === "account" && (
            <div style={{ display: "grid", gap: 14 }}>
              <SettingRow label={t("twoFA")} control={<button onClick={()=>setShow2FA(true)} style={btnSmall}>{t("activate")}</button>}/>
              <SettingRow label={t("sessions")} control={<button onClick={()=>setShowSessions(true)} style={btnSmall}>{t("view")}</button>}/>
              <SettingRow label={t("loginHistory")} control={<button onClick={()=>setShowLoginHistory(true)} style={btnSmall}>{t("view")}</button>}/>
            </div>
          )}
        </div>
        <div style={{ padding: "12px 18px", borderTop: "1px solid var(--t-border)", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10 }}>
          {savedTick && <span style={{ fontSize: 12, color: "var(--t-up)", fontWeight: 600 }}>✓ {lang==="en"?"Saved":lang==="es"?"Guardado":"Salvo"}</span>}
          <button onClick={onClose} style={{ padding: "8px 18px", color: "#8b96a9", fontSize: 13, fontWeight: 600 }}>{t("cancel")}</button>
          <button onClick={apply} disabled={!dirty}
                  style={{ padding: "8px 22px", background: dirty?"var(--t-up)":"#1f3a2a", color: "#fff", borderRadius: 6, fontSize: 13, fontWeight: 700, cursor: dirty?"pointer":"not-allowed" }}>
            {t("apply")}
          </button>
        </div>
      </div>
      {show2FA && <TwoFAModal onClose={()=>setShow2FA(false)} t={t}/>}
      {showSessions && <SessionsModal onClose={()=>setShowSessions(false)} t={t}/>}
      {showLoginHistory && <LoginHistoryModal onClose={()=>setShowLoginHistory(false)} t={t}/>}
    </div>
  );
}

// 2FA / Sessions / Login History security modals
function TwoFAModal({ onClose, t }) {
  const [step, setStep] = tS(1);
  const [code, setCode] = tS("");
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "grid", placeItems: "center", zIndex: 110 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 460, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, padding: 24 }}>
        <h3 style={{ margin: 0, fontSize: 18, color: "#fff", marginBottom: 6 }}>🔒 {t("twoFA")}</h3>
        <p style={{ fontSize: 13, color: "#8b96a9", marginBottom: 20 }}>Proteja sua conta com Google Authenticator ou Authy.</p>
        {step === 1 && (
          <>
            <div style={{ background: "#fff", padding: 16, borderRadius: 8, display: "grid", placeItems: "center", marginBottom: 16 }}>
              <svg viewBox="0 0 100 100" width="160" height="160" style={{ display: "block" }}>
                {Array.from({length: 21}, (_,r) => Array.from({length: 21}, (_,c) => {
                  const filled = (r*c + r + c) % 3 === 0 || (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
                  return filled ? <rect key={r+"-"+c} x={c*4.5+3} y={r*4.5+3} width="4" height="4" fill="#000"/> : null;
                }))}
              </svg>
            </div>
            <div style={{ fontSize: 11, color: "#8b96a9", marginBottom: 6 }}>Código manual:</div>
            <div className="num" style={{ background: "var(--t-bg)", padding: 10, borderRadius: 4, color: "#fff", fontWeight: 600, letterSpacing: "0.1em", marginBottom: 18, textAlign: "center" }}>JBSWY3DPEHPK3PXP</div>
            <button onClick={()=>setStep(2)} style={{ width: "100%", height: 42, background: "var(--t-up)", color: "#fff", borderRadius: 6, fontWeight: 700 }}>Próximo</button>
          </>
        )}
        {step === 2 && (
          <>
            <div style={{ fontSize: 13, color: "#cdd5e1", marginBottom: 12 }}>Digite o código de 6 dígitos do seu app:</div>
            <input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} className="num"
                   placeholder="000000" maxLength={6}
                   style={{ width: "100%", height: 50, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 6, color: "#fff", textAlign: "center", fontSize: 24, fontWeight: 700, letterSpacing: "0.4em", outline: "none", marginBottom: 18 }}/>
            <button onClick={()=>{ if(code.length===6) { setStep(3); }}}
                    style={{ width: "100%", height: 42, background: code.length===6?"var(--t-up)":"#1f3a2a", color: "#fff", borderRadius: 6, fontWeight: 700 }}>Verificar e ativar</button>
          </>
        )}
        {step === 3 && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--t-up)", display: "grid", placeItems: "center", margin: "0 auto 16px", fontSize: 32 }}>✓</div>
            <h4 style={{ margin: 0, color: "#fff", fontSize: 17, marginBottom: 6 }}>2FA Ativado!</h4>
            <p style={{ fontSize: 13, color: "#8b96a9", marginBottom: 20 }}>Sua conta agora está protegida com autenticação de dois fatores.</p>
            <button onClick={onClose} style={{ width: "100%", height: 42, background: "var(--t-up)", color: "#fff", borderRadius: 6, fontWeight: 700 }}>Concluir</button>
          </div>
        )}
      </div>
    </div>
  );
}

function SessionsModal({ onClose }) {
  const [busy, setBusy] = tS(false);
  const [done, setDone] = tS(false);
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const device = /iPhone|iPad|Android|Mobile/i.test(ua) ? "Dispositivo móvel" : "Navegador desktop";
  const endOthers = async () => {
    setBusy(true);
    try { await window.NX?.signOutOthers?.(); setDone(true); }
    catch (e) { alert(e.message || "Erro ao encerrar sessões"); }
    setBusy(false);
  };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "grid", placeItems: "center", zIndex: 110 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 480, maxWidth: "94vw", background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Sessões ativas</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: 14, border: "1px solid var(--t-border)", borderRadius: 8 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--t-bg)", display: "grid", placeItems: "center", fontSize: 18 }}>💻</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>Sessão atual · {device}
                <span style={{ marginLeft: 6, fontSize: 10, color: "var(--t-up)", background: "var(--t-up-soft)", padding: "2px 6px", borderRadius: 3 }}>ATUAL</span>
              </div>
              <div style={{ fontSize: 12, color: "#8b96a9" }}>Este dispositivo</div>
            </div>
          </div>
          <p style={{ fontSize: 12, color: "#8b96a9", lineHeight: 1.5, margin: "14px 2px" }}>
            Por segurança, você pode desconectar todos os outros dispositivos conectados à sua conta. Você continua conectado aqui.
          </p>
          {done ? (
            <div style={{ padding: 12, borderRadius: 8, background: "var(--t-up-soft)", color: "var(--t-up)", fontSize: 13, fontWeight: 600, textAlign: "center" }}>
              ✓ Outras sessões encerradas
            </div>
          ) : (
            <button onClick={endOthers} disabled={busy}
              style={{ width: "100%", padding: 11, color: "var(--t-down)", border: "1px solid var(--t-down)", borderRadius: 8, fontSize: 13, fontWeight: 600, background: "transparent", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1 }}>
              {busy ? "Encerrando…" : "Encerrar todas as outras sessões"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function LoginHistoryModal({ onClose }) {
  const items = [
    { date: "Hoje, 14:22", device: "Chrome · Windows", loc: "São Paulo, BR", ip: "189.45.12.4", status: "ok" },
    { date: "Hoje, 11:08", device: "Safari · iPhone", loc: "São Paulo, BR", ip: "189.45.12.4", status: "ok" },
    { date: "Ontem, 22:14", device: "Chrome · Windows", loc: "São Paulo, BR", ip: "189.45.12.4", status: "ok" },
    { date: "3 dias atrás", device: "Firefox · Linux", loc: "Lisboa, PT", ip: "82.155.x.x", status: "warn" },
    { date: "5 dias atrás", device: "Chrome · Windows", loc: "São Paulo, BR", ip: "189.45.12.4", status: "ok" },
  ];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "grid", placeItems: "center", zIndex: 110 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 580, maxHeight: "80vh", background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Histórico de login</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          {items.map((it,i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, borderBottom: "1px solid var(--t-border)" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: it.status==="ok"?"var(--t-up)":"#f59e0b" }}/>
              <div style={{ flex: 1 }}>
                <div style={{ color: "#fff", fontSize: 13 }}>{it.device}</div>
                <div style={{ fontSize: 11, color: "#8b96a9" }}>{it.loc} · {it.ip}</div>
              </div>
              <div style={{ fontSize: 11, color: "#8b96a9" }}>{it.date}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Real account zero modal — strong push to deposit
function RealZeroModal({ onClose, onDeposit, onSwitchDemo, t }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", display: "grid", placeItems: "center", zIndex: 105 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 480, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ background: "linear-gradient(135deg, #0f5132, #16a34a)", padding: "30px 24px", textAlign: "center", position: "relative" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: "0.15em", marginBottom: 8, opacity: 0.9 }}>{t("realZeroBonus")}</div>
          <div style={{ fontSize: 56, fontWeight: 800, color: "#fff", lineHeight: 1 }}>+100%</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", marginTop: 6 }}>até $2.000 no seu primeiro depósito</div>
        </div>
        <div style={{ padding: 24, color: "#cdd5e1" }}>
          <h3 style={{ margin: 0, fontSize: 20, color: "#fff", marginBottom: 8 }}>{t("realZeroTitle")}</h3>
          <p style={{ fontSize: 13, color: "#8b96a9", marginBottom: 18, lineHeight: 1.5 }}>{t("realZeroSub")}</p>
          <div style={{ display: "grid", gap: 8, marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 10, fontSize: 12.5 }}>
              <span style={{ color: "var(--t-up)" }}>✓</span>
              <span>Saques em até 1 hora via PIX</span>
            </div>
            <div style={{ display: "flex", gap: 10, fontSize: 12.5 }}>
              <span style={{ color: "var(--t-up)" }}>✓</span>
              <span>Pagamentos de até 93% por trade vencedor</span>
            </div>
            <div style={{ display: "flex", gap: 10, fontSize: 12.5 }}>
              <span style={{ color: "var(--t-up)" }}>✓</span>
              <span>Suporte 24/7 em português</span>
            </div>
          </div>
          <button onClick={onDeposit} style={{ width: "100%", height: 48, background: "var(--t-up)", color: "#fff", borderRadius: 8, fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
            {t("depositNow")} →
          </button>
          <button onClick={onSwitchDemo} style={{ width: "100%", padding: 10, color: "#8b96a9", fontSize: 12, fontWeight: 600 }}>
            {t("continueDemo")}
          </button>
        </div>
      </div>
    </div>
  );
}

// Floating bonus chip (retention)
function BonusFloatingButton({ onClick, t }) {
  const [hidden, setHidden] = tS(false);
  if (hidden) return null;
  return (
    <div style={{ position: "fixed", bottom: 70, right: 20, zIndex: 90 }}>
      <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px",
                                          background: "linear-gradient(135deg, #f59e0b, #ef4444)", color: "#fff", borderRadius: 30,
                                          fontWeight: 700, fontSize: 13, boxShadow: "0 8px 24px rgba(239,68,68,0.4)",
                                          animation: "nx-pulse 2s ease-in-out infinite" }}>
        🎁 {t("bonusFloat")}
      </button>
      <button onClick={()=>setHidden(true)} style={{ position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%", background: "#0a1019", color: "#8b96a9", fontSize: 11, border: "1px solid var(--t-border)" }}>×</button>
    </div>
  );
}

const settingSelect = { background: "var(--t-bg)", color: "#fff", border: "1px solid var(--t-border)", borderRadius: 4, padding: "6px 10px", fontSize: 12 };
const btnSmall = { background: "var(--t-bg)", color: "#cdd5e1", border: "1px solid var(--t-border)", borderRadius: 4, padding: "6px 12px", fontSize: 12, cursor: "pointer" };

function SettingRow({ label, control }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--t-border)" }}>
      <span>{label}</span>{control}
    </div>
  );
}

function Toggle({ defaultOn }) {
  const [on, setOn] = tS(!!defaultOn);
  return (
    <button onClick={()=>setOn(!on)} style={{ width: 40, height: 22, background: on?"var(--t-up)":"#3a4256", borderRadius: 11, position: "relative", transition: "background .15s" }}>
      <span style={{ position: "absolute", top: 2, left: on?20:2, width: 18, height: 18, background: "#fff", borderRadius: "50%", transition: "left .15s" }}/>
    </button>
  );
}

// =================== NOTIFICATIONS ===================
function NotifsPanel({ onClose }) {
  const [items, setItems] = tS(null);
  tE(() => {
    const uid = window.NX_SESSION?.user?.id;
    if (!uid || !window.NX?.fetchNotifications) { setItems([]); return; }
    window.NX.fetchNotifications(uid).then(n => setItems(n || [])).catch(() => setItems([]));
  }, []);
  const unread = (items || []).some(n => !n.read);
  const markAll = async () => {
    try { await window.NX?.markAllNotificationsRead?.(); } catch (e) {}
    setItems(prev => (prev || []).map(n => ({ ...n, read: true })));
  };
  const icon = (ty) => (ty === "money" || ty === "ok") ? "✅" : ty === "warn" ? "⚠️" : "ℹ️";
  const ago = (iso) => {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "agora"; if (s < 3600) return Math.floor(s / 60) + "min";
    if (s < 86400) return Math.floor(s / 3600) + "h"; return Math.floor(s / 86400) + "d";
  };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 100 }}>
      <div onClick={e=>e.stopPropagation()} style={{ position: "absolute", top: 60, right: 20, width: 380, maxWidth: "94vw", maxHeight: "80vh", background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,.4)" }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 14, color: "#fff" }}>Notificações</h3>
          {unread && <button onClick={markAll} style={{ fontSize: 11, color: "var(--t-accent-2)", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Marcar todas como lidas</button>}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {items === null ? (
            <div style={{ padding: 30, textAlign: "center", color: "#8b96a9", fontSize: 13 }}>Carregando…</div>
          ) : items.length === 0 ? (
            <div style={{ padding: 36, textAlign: "center", color: "#8b96a9", fontSize: 13 }}>Nenhuma notificação por enquanto.</div>
          ) : items.map((n) => (
            <div key={n.id} style={{ padding: "12px 16px", borderBottom: "1px solid var(--t-border)", display: "flex", gap: 12, background: n.read ? "transparent" : "rgba(0,214,143,0.05)" }}>
              <div style={{ fontSize: 20, flexShrink: 0 }}>{icon(n.type)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3, gap: 6 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "#fff" }}>{n.title}</div>
                  <div style={{ fontSize: 11, color: "#5a6478", flexShrink: 0 }}>{ago(n.created_at)}</div>
                </div>
                <div style={{ fontSize: 12, color: "#8b96a9" }}>{n.message}</div>
              </div>
              {!n.read && <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--t-up)", flexShrink: 0, marginTop: 6 }}/>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.TraderRoom = TraderRoom;
