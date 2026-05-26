// Trader-room advanced panels — ticker, signals, order book, patterns, news, alerts, hotkeys, calc
const adS = React.useState;
const adE = React.useEffect;
const adM = React.useMemo;
const adR = React.useRef;

// =================== TICKER TAPE ===================
function TickerTape({ assets, prices }) {
  // Two copies for seamless loop
  const items = [];
  for (let r = 0; r < 2; r++) {
    assets.forEach((a, idx) => {
      const p = prices[a.sym] ?? a.price;
      const change = ((p - a.price) / a.price) * 100;
      items.push({ key: r + "-" + a.sym + "-" + idx, sym: a.sym, price: p, change, decimals: a.decimals });
    });
  }
  return (
    <div style={{ height: 28, background: "linear-gradient(90deg, #060912, #0a0f1c, #060912)",
                  borderBottom: "1px solid var(--t-border)", overflow: "hidden", position: "relative" }}>
      <div style={{ display: "flex", gap: 28, alignItems: "center", height: "100%",
                    whiteSpace: "nowrap", animation: "nx-ticker 60s linear infinite", width: "fit-content" }}>
        {items.map(it => (
          <div key={it.key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5 }}>
            <span style={{ color: "var(--t-text-muted)", fontWeight: 600 }}>{it.sym}</span>
            <span className="num" style={{ color: "#fff", fontWeight: 600 }}>{it.price.toFixed(it.decimals)}</span>
            <span className="num" style={{ color: it.change >= 0 ? "var(--t-up)" : "var(--t-down)", fontWeight: 600 }}>
              {it.change >= 0 ? "▲" : "▼"} {Math.abs(it.change).toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// =================== AI SIGNAL PANEL ===================
function AISignalPanel({ selected, candles, livePrice }) {
  const signal = adM(() => {
    if (candles.length < 30) return { dir: "neutral", strength: 0.5, reasons: [] };
    const last30 = candles.slice(-30);
    const ma = last30.reduce((s, c) => s + c.c, 0) / 30;
    const trend = livePrice > ma ? "up" : "down";
    const recent5 = candles.slice(-5);
    const greens = recent5.filter(c => c.c > c.o).length;
    const momentum = greens >= 3 ? "bull" : greens <= 2 ? "bear" : "neutral";
    const range = Math.max(...last30.map(c=>c.h)) - Math.min(...last30.map(c=>c.l));
    const volatility = range / ma;
    let dir = "neutral", strength = 0.5;
    const reasons = [];
    if (trend === "up" && momentum === "bull") { dir = "up"; strength = 0.75 + Math.random()*0.2; reasons.push("MA30 ascendente", "5 últimas velas em alta", "Momentum bull"); }
    else if (trend === "down" && momentum === "bear") { dir = "down"; strength = 0.72 + Math.random()*0.22; reasons.push("MA30 descendente", "5 últimas velas em queda", "Momentum bear"); }
    else if (trend === "up") { dir = "up"; strength = 0.55 + Math.random()*0.1; reasons.push("Tendência de alta", "Momentum neutro"); }
    else if (trend === "down") { dir = "down"; strength = 0.55 + Math.random()*0.1; reasons.push("Tendência de baixa", "Momentum neutro"); }
    return { dir, strength: Math.min(0.98, strength), reasons, volatility };
  }, [livePrice, selected.sym]);

  const pct = Math.round(signal.strength * 100);
  const isUp = signal.dir === "up";
  const isNeutral = signal.dir === "neutral";
  const color = isNeutral ? "var(--t-accent)" : isUp ? "var(--t-up)" : "var(--t-down)";

  return (
    <div style={{ padding: 12, background: "var(--t-panel)", border: "1px solid var(--t-border)",
                  borderRadius: 8, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 30% 0%, ${color}15, transparent 60%)`, pointerEvents: "none" }}/>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, position: "relative" }}>
        <div style={{ width: 22, height: 22, borderRadius: 4, background: "linear-gradient(135deg, var(--t-accent), var(--t-accent-2))",
                      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "#000" }}>AI</div>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--t-text)", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>SINAL FEROX AI</span>
        <span style={{ marginLeft: "auto", fontSize: 9, color: "var(--t-text-muted)", whiteSpace: "nowrap" }}>análise contínua</span>
      </div>
      <div style={{ position: "relative", textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 36, fontWeight: 800, color, lineHeight: 1, textShadow: `0 0 24px ${color}88` }}>
          {isNeutral ? "—" : isUp ? "↑" : "↓"} {pct}%
        </div>
        <div style={{ fontSize: 10, color: "var(--t-text-muted)", marginTop: 4, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>
          {isNeutral ? "Neutro" : isUp ? "Alta provável" : "Baixa provável"}
        </div>
      </div>
      {/* strength bar */}
      <div style={{ height: 6, background: "var(--t-bg)", borderRadius: 3, overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", width: pct + "%", background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                      boxShadow: `0 0 12px ${color}`, transition: "width .3s" }}/>
      </div>
      <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
        {signal.reasons.map((r, i) => (
          <div key={i} style={{ fontSize: 10.5, color: "var(--t-text-muted)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 4, height: 4, borderRadius: 50, background: color }}/> {r}
          </div>
        ))}
      </div>
    </div>
  );
}

// =================== SENTIMENT METER ===================
function SentimentMeter({ selected }) {
  const [bulls, bears] = adM(() => {
    const seed = (selected.sym.charCodeAt(0) * 17 + Date.now()/60000|0) % 100;
    const b = 35 + (seed % 40);
    return [b, 100 - b];
  }, [selected.sym, Math.floor(Date.now()/60000)]);
  return (
    <div style={{ padding: 12, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--t-text)", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>SENTIMENTO</span>
        <span style={{ marginLeft: "auto", fontSize: 9, color: "var(--t-text-muted)", whiteSpace: "nowrap" }}>{(7340 + (selected.sym.length*111))} traders</span>
      </div>
      <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", marginBottom: 8 }}>
        <div style={{ flex: bulls, background: "linear-gradient(90deg, var(--t-up), #00b86b)" }}/>
        <div style={{ flex: bears, background: "linear-gradient(90deg, #c9304e, var(--t-down))" }}/>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 600 }}>
        <span style={{ color: "var(--t-up)" }}>▲ {bulls}% Bull</span>
        <span style={{ color: "var(--t-down)" }}>{bears}% Bear ▼</span>
      </div>
    </div>
  );
}

// =================== ORDER BOOK / DOM ===================
function OrderBook({ selected, livePrice }) {
  const rows = adM(() => {
    const r = [];
    const step = selected.price * 0.00015;
    for (let i = 1; i <= 8; i++) {
      r.push({ side: "ask", price: livePrice + step * i, size: Math.round((Math.random()*900+100) * (1 - i*0.06)) });
    }
    for (let i = 1; i <= 8; i++) {
      r.push({ side: "bid", price: livePrice - step * i, size: Math.round((Math.random()*900+100) * (1 - i*0.06)) });
    }
    return r;
  }, [livePrice.toFixed(selected.decimals), selected.sym]);

  const maxSize = Math.max(...rows.map(r => r.size));
  const asks = rows.filter(r => r.side === "ask").sort((a,b) => b.price - a.price);
  const bids = rows.filter(r => r.side === "bid");

  const Row = ({ r }) => (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "2px 8px", fontSize: 10.5, height: 18 }}>
      <div style={{ position: "absolute", inset: 0, width: (r.size/maxSize*100) + "%",
                    background: r.side === "ask" ? "rgba(255,61,110,0.10)" : "rgba(0,230,118,0.10)",
                    right: 0, left: "auto" }}/>
      <span className="num" style={{ color: r.side === "ask" ? "var(--t-down)" : "var(--t-up)", fontWeight: 600, position: "relative" }}>
        {r.price.toFixed(selected.decimals)}
      </span>
      <span className="num" style={{ color: "var(--t-text)", textAlign: "right", position: "relative" }}>{r.size}</span>
      <span className="num" style={{ color: "var(--t-text-muted)", textAlign: "right", position: "relative" }}>{(r.size * r.price).toFixed(0)}</span>
    </div>
  );

  return (
    <div style={{ padding: 8, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 8, fontSize: 11 }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6, padding: "0 4px" }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>LIVRO DE OFERTAS</span>
        <span style={{ marginLeft: "auto", fontSize: 9, color: "var(--t-text-muted)" }}>L2</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "0 8px 4px", fontSize: 9.5, color: "var(--t-text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
        <span>Preço</span><span style={{ textAlign: "right" }}>Tamanho</span><span style={{ textAlign: "right" }}>Total</span>
      </div>
      <div style={{ borderBottom: "1px dashed var(--t-border)", marginBottom: 4, paddingBottom: 2 }}>
        {asks.map((r,i) => <Row key={"a"+i} r={r}/>)}
      </div>
      <div style={{ padding: "4px 8px", fontSize: 13, fontWeight: 700, color: "var(--t-accent)", textAlign: "center" }}>
        <span className="num">{livePrice.toFixed(selected.decimals)}</span>
        <span style={{ marginLeft: 6, fontSize: 9, color: "var(--t-text-muted)" }}>spread {(selected.price*0.00015).toFixed(selected.decimals)}</span>
      </div>
      <div style={{ borderTop: "1px dashed var(--t-border)", marginTop: 4, paddingTop: 2 }}>
        {bids.map((r,i) => <Row key={"b"+i} r={r}/>)}
      </div>
    </div>
  );
}

// =================== CANDLE PATTERNS ===================
function detectPatterns(candles) {
  if (candles.length < 3) return [];
  const found = [];
  const last = candles[candles.length-1];
  const prev = candles[candles.length-2];
  const prev2 = candles[candles.length-3];
  const body = (c) => Math.abs(c.c - c.o);
  const range = (c) => c.h - c.l;

  // Doji
  if (body(last) < range(last) * 0.1 && range(last) > 0) found.push({ name: "Doji", type: "neutral", desc: "Indecisão / possível reversão" });
  // Hammer
  if (body(last) < range(last) * 0.35 && (last.c > last.o) && (Math.min(last.o,last.c) - last.l) > body(last) * 1.5) found.push({ name: "Martelo", type: "bull", desc: "Reversão de alta" });
  // Shooting Star
  if (body(last) < range(last) * 0.35 && (last.c < last.o) && (last.h - Math.max(last.o,last.c)) > body(last) * 1.5) found.push({ name: "Estrela Cadente", type: "bear", desc: "Reversão de baixa" });
  // Engulfing
  if (last.c > last.o && prev.c < prev.o && last.c > prev.o && last.o < prev.c) found.push({ name: "Engolfo de Alta", type: "bull", desc: "Reversão forte" });
  if (last.c < last.o && prev.c > prev.o && last.c < prev.o && last.o > prev.c) found.push({ name: "Engolfo de Baixa", type: "bear", desc: "Reversão forte" });
  // 3 White Soldiers
  if (last.c > last.o && prev.c > prev.o && prev2.c > prev2.o && last.c > prev.c && prev.c > prev2.c) found.push({ name: "Três Soldados", type: "bull", desc: "Tendência forte de alta" });
  // 3 Black Crows
  if (last.c < last.o && prev.c < prev.o && prev2.c < prev2.o && last.c < prev.c && prev.c < prev2.c) found.push({ name: "Três Corvos", type: "bear", desc: "Tendência forte de baixa" });
  return found.slice(0, 3);
}

function PatternsBadge({ candles }) {
  const patterns = adM(() => detectPatterns(candles), [candles.length, candles[candles.length-1]?.c]);
  if (!patterns.length) return null;
  return (
    <div style={{ position: "absolute", top: 12, left: 12, display: "flex", flexDirection: "column", gap: 4, zIndex: 5 }}>
      {patterns.map((p, i) => {
        const color = p.type === "bull" ? "var(--t-up)" : p.type === "bear" ? "var(--t-down)" : "var(--t-accent)";
        return (
          <div key={i} style={{ padding: "5px 9px", background: "rgba(8,12,22,0.85)", backdropFilter: "blur(8px)",
                                border: `1px solid ${color}`, borderRadius: 5, fontSize: 10.5, fontWeight: 600,
                                color, animation: "nx-pop-in .3s ease-out", boxShadow: `0 0 16px ${color}33` }}
               title={p.desc}>
            ◆ {p.name}
          </div>
        );
      })}
    </div>
  );
}

// =================== NEWS FLASH ===================
const NEWS_FEED = [
  { sym: "BTC/USD", impact: "high", txt: "Bitcoin rompe resistência dos $68K — volume acima da média 24h", time: "agora" },
  { sym: "EUR/USD", impact: "med", txt: "BCE mantém taxa estável. Lagarde sinaliza cautela sobre cortes", time: "5min" },
  { sym: "USD/BRL", impact: "med", txt: "Real recua após dados fiscais; mercado precifica Selic estável", time: "12min" },
  { sym: "GOLD", impact: "low", txt: "Ouro consolida acima de $2.340 com Treasury yields em baixa", time: "18min" },
  { sym: "AAPL", impact: "high", txt: "Apple anuncia recompra de $110bi — ação sobe 4% no after-hours", time: "32min" },
  { sym: "OIL", impact: "med", txt: "OPEP+ estende cortes; WTI testa $79", time: "45min" },
  { sym: "ETH/USD", impact: "low", txt: "Atualização Pectra avança nos testes de Sepolia", time: "1h" },
  { sym: "USD/JPY", impact: "high", txt: "BoJ sinaliza intervenção verbal; iene volta abaixo de 155", time: "1h" },
];

function NewsFlash() {
  return (
    <div style={{ padding: 0, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 8, overflow: "hidden" }}>
      <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--t-border)", display: "flex", alignItems: "center", gap: 8 }}>
        <div className="tr-pulse-dot"/>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>NEWS FLASH</span>
        <span style={{ marginLeft: "auto", fontSize: 9, color: "var(--t-text-muted)" }}>tempo real</span>
      </div>
      <div style={{ maxHeight: 200, overflow: "auto" }}>
        {NEWS_FEED.map((n, i) => {
          const ic = n.impact === "high" ? "var(--t-down)" : n.impact === "med" ? "var(--t-amber)" : "var(--t-accent)";
          return (
            <div key={i} style={{ padding: "8px 12px", borderBottom: i < NEWS_FEED.length-1 ? "1px solid var(--t-border)" : "none", display: "flex", gap: 8 }}>
              <div style={{ width: 3, alignSelf: "stretch", background: ic, borderRadius: 2 }}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 2 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: ic }}>{n.sym}</span>
                  <span style={{ fontSize: 9, color: "var(--t-text-muted)" }}>· {n.time}</span>
                </div>
                <div style={{ fontSize: 11.5, color: "var(--t-text)", lineHeight: 1.35 }}>{n.txt}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =================== PRICE ALERTS ===================
function AlertsPanel({ selected, livePrice, onClose }) {
  const [alerts, setAlerts] = adS(() => {
    try { return JSON.parse(localStorage.getItem("nx_alerts")||"[]"); } catch { return []; }
  });
  const [price, setPrice] = adS(livePrice.toFixed(selected.decimals));
  const [dir, setDir] = adS("above");

  const save = (list) => { setAlerts(list); localStorage.setItem("nx_alerts", JSON.stringify(list)); };
  const add = () => {
    const p = parseFloat(price); if (!p) return;
    save([...alerts, { id: Date.now(), sym: selected.sym, price: p, dir, active: true }]);
  };
  const remove = (id) => save(alerts.filter(a => a.id !== id));

  return (
    <SlidePanel title="Alertas de preço" onClose={onClose}>
      <div style={{ padding: 16 }}>
        <div style={{ background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8, padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: "var(--t-text-muted)", marginBottom: 8, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Novo alerta — {selected.sym} <span style={{ color: "var(--t-accent)" }} className="num">@ {livePrice.toFixed(selected.decimals)}</span>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <button onClick={()=>setDir("above")} style={{ flex: 1, padding: "8px 0", borderRadius: 6, fontSize: 12, fontWeight: 600,
              background: dir==="above"?"var(--t-up-soft)":"var(--t-panel-2)", color: dir==="above"?"var(--t-up)":"var(--t-text-muted)",
              border: "1px solid " + (dir==="above"?"var(--t-up)":"var(--t-border)") }}>↑ Acima de</button>
            <button onClick={()=>setDir("below")} style={{ flex: 1, padding: "8px 0", borderRadius: 6, fontSize: 12, fontWeight: 600,
              background: dir==="below"?"var(--t-down-soft)":"var(--t-panel-2)", color: dir==="below"?"var(--t-down)":"var(--t-text-muted)",
              border: "1px solid " + (dir==="below"?"var(--t-down)":"var(--t-border)") }}>↓ Abaixo de</button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={price} onChange={e=>setPrice(e.target.value)} className="num"
              style={{ flex: 1, height: 36, padding: "0 10px", background: "var(--t-panel-2)", border: "1px solid var(--t-border)",
                       borderRadius: 6, color: "#fff", fontSize: 13 }}/>
            <button onClick={add} style={{ padding: "0 14px", borderRadius: 6, background: "var(--t-accent)", color: "#000", fontWeight: 700, fontSize: 12 }}>Criar</button>
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--t-text-muted)", marginBottom: 8, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Ativos ({alerts.length})
        </div>
        {alerts.length === 0 && <div style={{ padding: 20, textAlign: "center", color: "var(--t-text-dim)", fontSize: 12 }}>Nenhum alerta configurado</div>}
        {alerts.map(a => (
          <div key={a.id} style={{ padding: "10px 12px", background: "var(--t-bg)", border: "1px solid var(--t-border)",
                                    borderRadius: 6, marginBottom: 6, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 6, height: 6, borderRadius: 50, background: a.dir==="above"?"var(--t-up)":"var(--t-down)" }}/>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{a.sym}</span>
            <span style={{ fontSize: 11, color: "var(--t-text-muted)" }}>{a.dir==="above"?"acima":"abaixo"} de</span>
            <span className="num" style={{ fontSize: 12, color: "var(--t-text)", fontWeight: 600 }}>{a.price}</span>
            <button onClick={()=>remove(a.id)} style={{ marginLeft: "auto", color: "var(--t-text-muted)", fontSize: 16 }}>×</button>
          </div>
        ))}
      </div>
    </SlidePanel>
  );
}

// =================== RISK CALCULATOR ===================
function RiskCalc({ onClose }) {
  const [balance, setBalance] = adS(10000);
  const [risk, setRisk] = adS(2);
  const [payout, setPayout] = adS(85);
  const riskAmount = balance * risk / 100;
  const winAmount = riskAmount * payout / 100;
  const breakEven = 100 / (100 + payout);
  return (
    <SlidePanel title="Gestão de risco" onClose={onClose}>
      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={{ fontSize: 11, color: "var(--t-text-muted)", display: "block", marginBottom: 6, fontWeight: 600 }}>BANCA TOTAL</label>
          <div style={{ display: "flex", alignItems: "center", background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 6, padding: "0 12px" }}>
            <span style={{ color: "var(--t-text-muted)", marginRight: 6 }}>$</span>
            <input type="number" value={balance} onChange={e=>setBalance(+e.target.value||0)} className="num"
              style={{ flex: 1, height: 38, background: "transparent", border: "none", color: "#fff", fontSize: 16, fontWeight: 600, outline: "none" }}/>
          </div>
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <label style={{ fontSize: 11, color: "var(--t-text-muted)", fontWeight: 600 }}>RISCO POR TRADE</label>
            <span className="num" style={{ fontSize: 13, fontWeight: 700, color: "var(--t-accent)" }}>{risk.toFixed(1)}%</span>
          </div>
          <input type="range" min={0.5} max={10} step={0.5} value={risk} onChange={e=>setRisk(+e.target.value)}
            style={{ width: "100%", accentColor: "var(--t-accent)" }}/>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: "var(--t-text-dim)", marginTop: 4 }}>
            <span>conservador</span><span>agressivo</span>
          </div>
        </div>
        <div>
          <label style={{ fontSize: 11, color: "var(--t-text-muted)", display: "block", marginBottom: 6, fontWeight: 600 }}>PAYOUT %</label>
          <input type="number" value={payout} onChange={e=>setPayout(+e.target.value||80)} className="num"
            style={{ width: "100%", height: 38, padding: "0 12px", background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 6, color: "#fff", fontSize: 14 }}/>
        </div>
        <div style={{ background: "linear-gradient(135deg, var(--t-panel-2), var(--t-panel))", border: "1px solid var(--t-border-2)", borderRadius: 8, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 10, color: "var(--t-text-muted)", fontWeight: 600 }}>VALOR DA ENTRADA</span>
            <span className="num" style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>${riskAmount.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 10, color: "var(--t-text-muted)", fontWeight: 600 }}>SE GANHAR</span>
            <span className="num" style={{ fontSize: 16, fontWeight: 700, color: "var(--t-up)" }}>+${winAmount.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: 10, color: "var(--t-text-muted)", fontWeight: 600 }}>SE PERDER</span>
            <span className="num" style={{ fontSize: 16, fontWeight: 700, color: "var(--t-down)" }}>−${riskAmount.toFixed(2)}</span>
          </div>
          <div style={{ borderTop: "1px dashed var(--t-border)", paddingTop: 10, display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: 10, color: "var(--t-text-muted)", fontWeight: 600 }}>WIN-RATE BREAKEVEN</span>
            <span className="num" style={{ fontSize: 14, fontWeight: 700, color: "var(--t-accent)" }}>{(breakEven*100).toFixed(1)}%</span>
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--t-text-muted)", lineHeight: 1.5, padding: 10, background: "var(--t-bg)", borderRadius: 6, border: "1px solid var(--t-border)" }}>
          💡 <strong>Regra dos 2%:</strong> nunca arrisque mais que 2% da banca por trade. Com payout de {payout}%, você precisa acertar pelo menos <strong style={{ color: "var(--t-accent)" }}>{(breakEven*100).toFixed(1)}%</strong> das suas operações para se manter no zero a zero.
        </div>
      </div>
    </SlidePanel>
  );
}

// =================== HOTKEYS HELP ===================
function HotkeysPanel({ onClose }) {
  const keys = [
    { k: "Q", d: "Comprar (CALL)" },
    { k: "E", d: "Vender (PUT)" },
    { k: "+ / =", d: "Aumentar valor da entrada" },
    { k: "−", d: "Diminuir valor da entrada" },
    { k: "1–5", d: "Atalho timeframe" },
    { k: "C", d: "Alternar tipo de gráfico" },
    { k: "I", d: "Indicadores técnicos" },
    { k: "A", d: "Alertas de preço" },
    { k: "R", d: "Gestão de risco" },
    { k: "Space", d: "Pausar live ticks" },
    { k: "Esc", d: "Fechar painel ativo" },
  ];
  return (
    <SlidePanel title="Atalhos de teclado" onClose={onClose}>
      <div style={{ padding: 16 }}>
        {keys.map((k,i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", padding: "10px 12px",
                                  borderBottom: i < keys.length-1 ? "1px solid var(--t-border)" : "none" }}>
            <kbd style={{ padding: "4px 9px", background: "var(--t-panel-2)", border: "1px solid var(--t-border-2)",
                          borderRadius: 4, fontSize: 11, fontFamily: "var(--font-mono)", fontWeight: 700, color: "#fff",
                          boxShadow: "inset 0 -2px 0 var(--t-border)", minWidth: 32, textAlign: "center" }}>{k.k}</kbd>
            <span style={{ marginLeft: 14, fontSize: 12.5, color: "var(--t-text)" }}>{k.d}</span>
          </div>
        ))}
      </div>
    </SlidePanel>
  );
}

// =================== SLIDE PANEL WRAPPER ===================
function SlidePanel({ title, onClose, children }) {
  adE(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)", zIndex: 90 }}/>
      <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 380, background: "var(--t-panel)",
                    borderLeft: "1px solid var(--t-border-2)", boxShadow: "-20px 0 40px rgba(0,0,0,0.4)",
                    zIndex: 91, display: "flex", flexDirection: "column", animation: "nx-pop-in .25s ease-out" }}>
        <div style={{ display: "flex", alignItems: "center", padding: "14px 16px", borderBottom: "1px solid var(--t-border)" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", letterSpacing: "0.02em" }}>{title}</span>
          <button onClick={onClose} style={{ marginLeft: "auto", color: "var(--t-text-muted)", fontSize: 22, lineHeight: 1, padding: "0 4px" }}>×</button>
        </div>
        <div style={{ flex: 1, overflow: "auto" }}>{children}</div>
      </div>
    </>
  );
}

// =================== WIN ANIMATION ===================
function TradePopupFx({ fx }) {
  if (!fx) return null;
  const color = fx.won ? "var(--t-up)" : "var(--t-down)";
  return (
    <div key={fx.id} style={{ position: "fixed", left: "50%", top: "40%", transform: "translateX(-50%)",
                  zIndex: 200, pointerEvents: "none", animation: "nx-pop-in .4s ease-out, nx-float-up 1.6s .3s forwards" }}>
      <div style={{ padding: "20px 36px", borderRadius: 12, border: `1px solid ${color}`,
                    background: "rgba(8,12,22,0.88)", backdropFilter: "blur(10px)",
                    boxShadow: `0 0 60px ${color}, 0 0 100px ${color}66`, textAlign: "center" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--t-text-muted)", letterSpacing: "0.15em" }}>{fx.won ? "GANHOU" : "PERDEU"}</div>
        <div style={{ fontSize: 32, fontWeight: 800, color, marginTop: 4 }} className="num">
          {fx.won ? "+" : "−"}${Math.abs(fx.amount).toFixed(2)}
        </div>
      </div>
    </div>
  );
}

// Export
window.TraderAdvanced = {
  TickerTape, AISignalPanel, SentimentMeter, OrderBook,
  PatternsBadge, detectPatterns, NewsFlash,
  AlertsPanel, RiskCalc, HotkeysPanel, SlidePanel, TradePopupFx,
};
