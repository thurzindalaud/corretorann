// Chart left toolbar + Indicators + Drawing-tools popouts
// Clean, no-flicker rewrite.

const ctS = React.useState;
const ctR = React.useRef;

// -------- Icons (stable, defined once) --------
const ICONS = {
  candle: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="6" y="6" width="3.5" height="9" fill="currentColor"/>
      <line x1="7.75" y1="3" x2="7.75" y2="6" stroke="currentColor" strokeWidth="1.4"/>
      <line x1="7.75" y1="15" x2="7.75" y2="18" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="14" y="10" width="3.5" height="7" fill="currentColor"/>
      <line x1="15.75" y1="6" x2="15.75" y2="10" stroke="currentColor" strokeWidth="1.4"/>
      <line x1="15.75" y1="17" x2="15.75" y2="20" stroke="currentColor" strokeWidth="1.4"/>
    </svg>),
  bar: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <line x1="9" y1="3" x2="9" y2="21"/>
      <line x1="6" y1="7" x2="9" y2="7"/>
      <line x1="9" y1="14" x2="12" y2="14"/>
      <line x1="16" y1="6" x2="16" y2="20"/>
      <line x1="13" y1="10" x2="16" y2="10"/>
      <line x1="16" y1="17" x2="19" y2="17"/>
    </svg>),
  line: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <polyline points="3,17 8,11 13,14 21,5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>),
  area: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <polygon points="3,17 8,11 13,14 21,5 21,21 3,21" fill="currentColor" opacity="0.5"/>
      <polyline points="3,17 8,11 13,14 21,5" stroke="currentColor" strokeWidth="1.6" fill="none"/>
    </svg>),
  live: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="2.4" fill="currentColor"/>
      <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16" strokeWidth="1.4" strokeLinecap="round" opacity=".5"/>
    </svg>),
  pencil: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21l5-1.5L20.5 7a2 2 0 0 0 0-2.8L19.8 3.5a2 2 0 0 0-2.8 0L4.5 16 3 21z"/>
      <path d="M15 5l3 3"/>
    </svg>),
  indicators: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 16c3-5 5 4 8 0s3-9 5-7 1 7 5 4"/>
    </svg>),
  trash: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13M10 11v5M14 11v5"/>
    </svg>),
  full: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>
    </svg>),
  fullExit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>
    </svg>),
};

const TYPE_LIST = [
  { v: "candle", l: "Velas",  ic: ICONS.candle },
  { v: "bar",    l: "Barras", ic: ICONS.bar    },
  { v: "line",   l: "Linha",  ic: ICONS.line   },
  { v: "area",   l: "Área",   ic: ICONS.area   },
];
const TF_LIST = [
  { l: "5s",  v: "5s"  }, { l: "15s", v: "15s" }, { l: "30s", v: "30s" },
  { l: "1m",  v: "1m"  }, { l: "5m",  v: "5m"  }, { l: "15m", v: "15m" },
  { l: "1h",  v: "1h"  }, { l: "4h",  v: "4h"  }, { l: "12h", v: "12h" },
  { l: "1d",  v: "1d"  },
];

// -------- Stable button (memoized) --------
const ToolBtn = React.memo(function ToolBtn({ active, onClick, title, children, badge }) {
  return (
    <button onClick={onClick} title={title} aria-label={title}
      style={{
        width: 42, height: 42, display: "grid", placeItems: "center",
        color: active ? "#fff" : "#8a92a3",
        background: active ? "#14171f" : "transparent",
        border: "1px solid " + (active ? "#23272f" : "transparent"),
        borderRadius: 6, position: "relative", cursor: "pointer",
        transition: "color .12s ease, background .12s ease",
      }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.color = "#cdd5e1"; }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.color = "#8a92a3"; }}>
      {children}
      {badge != null && badge > 0 && (
        <span style={{
          position: "absolute", top: 2, right: 2,
          minWidth: 14, height: 14, padding: "0 3px",
          background: "#00d68f", color: "#000", fontSize: 9, fontWeight: 800,
          borderRadius: 7, display: "grid", placeItems: "center", pointerEvents: "none",
        }}>{badge}</span>
      )}
    </button>
  );
});

// -------- Floating popover that anchors next to the toolbar --------
function Popover({ anchorRef, onClose, children, width = 170 }) {
  const [top, setTop] = ctS(0);
  React.useLayoutEffect(() => {
    if (anchorRef.current) {
      const r = anchorRef.current.getBoundingClientRect();
      setTop(r.top);
    }
  }, [anchorRef]);
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60 }}/>
      <div style={{
        position: "fixed", left: 56, top, width,
        background: "#0d1117", border: "1px solid #1f242d",
        borderRadius: 8, padding: 6, zIndex: 61,
        boxShadow: "0 12px 32px rgba(0,0,0,0.55)",
        animation: "nx-pop-in .12s ease-out",
      }}>{children}</div>
    </>
  );
}

function ChartLeftToolbar({
  chartType, setChartType,
  chartPanel, setChartPanel,
  timeframe, setTimeframe,
  drawings, setDrawings,
  indicatorsCount,
  onFullscreen, isFullscreen,
}) {
  const [open, setOpen] = ctS(null); // 'type' | 'tf' | null
  const typeRef = ctR(null);
  const tfRef   = ctR(null);

  const currentType = TYPE_LIST.find(t => t.v === chartType) || TYPE_LIST[0];
  const closeMenus = () => setOpen(null);

  return (
    <div style={{
      width: 52, background: "#0a0c11", borderRight: "1px solid #161a22",
      display: "flex", flexDirection: "column", padding: "8px 5px", gap: 4,
      position: "relative", zIndex: 12, flexShrink: 0,
    }}>
      {/* Chart type */}
      <div ref={typeRef}>
        <ToolBtn title="Tipo de gráfico"
          active={open === "type"}
          onClick={() => setOpen(o => o === "type" ? null : "type")}>
          {currentType.ic}
        </ToolBtn>
      </div>
      {open === "type" && (
        <Popover anchorRef={typeRef} onClose={closeMenus} width={170}>
          <div style={{ fontSize: 10, color: "#5a6378", textTransform: "uppercase",
                        letterSpacing: ".08em", padding: "4px 8px 6px", fontWeight: 700 }}>Tipo</div>
          {TYPE_LIST.map(t => {
            const isOn = chartType === t.v;
            return (
              <button key={t.v}
                onClick={() => { setChartType(t.v); closeMenus(); }}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                  borderRadius: 5, width: "100%", textAlign: "left",
                  color: isOn ? "#fff" : "#cdd5e1",
                  background: isOn ? "#14171f" : "transparent",
                  fontSize: 12.5, fontWeight: 500, cursor: "pointer",
                }}>
                <span style={{ color: isOn ? "#00d68f" : "#8a92a3", display: "inline-flex" }}>{t.ic}</span>
                {t.l}
              </button>
            );
          })}
        </Popover>
      )}

      {/* Timeframe */}
      <div ref={tfRef}>
        <ToolBtn title={"Tempo · " + timeframe}
          active={open === "tf"}
          onClick={() => setOpen(o => o === "tf" ? null : "tf")}>
          <span style={{ fontSize: 11, fontWeight: 700, color: open === "tf" ? "#00d68f" : "inherit" }}>{timeframe}</span>
        </ToolBtn>
      </div>
      {open === "tf" && (
        <Popover anchorRef={tfRef} onClose={closeMenus} width={170}>
          <div style={{ fontSize: 10, color: "#5a6378", textTransform: "uppercase",
                        letterSpacing: ".08em", padding: "4px 8px 6px", fontWeight: 700 }}>Tempo</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
            {TF_LIST.map(t => {
              const isOn = timeframe === t.v;
              return (
                <button key={t.v}
                  onClick={() => { setTimeframe(t.v); closeMenus(); }}
                  style={{
                    padding: "8px 0", fontSize: 11.5, fontWeight: 600, borderRadius: 4,
                    color: isOn ? "#fff" : "#9aa3b5",
                    background: isOn ? "#14171f" : "#0e1218",
                    border: "1px solid " + (isOn ? "#00d68f" : "#181c25"),
                    cursor: "pointer",
                  }}>{t.l}</button>
              );
            })}
          </div>
        </Popover>
      )}

      {/* Indicators */}
      <ToolBtn title="Indicadores"
        active={chartPanel === "indicators"}
        onClick={() => setChartPanel(chartPanel === "indicators" ? null : "indicators")}
        badge={indicatorsCount}>
        {ICONS.indicators}
      </ToolBtn>

      <div style={{ flex: 1 }}/>

      {drawings.length > 0 && (
        <ToolBtn title={"Limpar desenhos (" + drawings.length + ")"} onClick={() => setDrawings([])}>
          {ICONS.trash}
        </ToolBtn>
      )}

      <ToolBtn title={isFullscreen ? "Sair da tela cheia" : "Tela cheia"} onClick={onFullscreen}>
        {isFullscreen ? ICONS.fullExit : ICONS.full}
      </ToolBtn>
    </div>
  );
}

// =================== INDICATORS PANEL ===================
// Only indicators the chart actually renders are exposed (no fake toggles).
const IND_LIB = {
  Populares: [
    { k: "ma",     label: "Média Móvel (SMA 20)",     desc: "Suaviza o preço para identificar tendência.",     color: "#3b82f6" },
    { k: "ema",    label: "EMA 20",                   desc: "Média exponencial — reage mais rápido.",          color: "#a855f7" },
    { k: "bb",     label: "Bollinger Bands (20, 2)",  desc: "Volatilidade — bandas em torno da média.",        color: "#f5b94a" },
    { k: "rsi",    label: "RSI (14)",                 desc: "Força do movimento — sobrecompra / sobrevenda.",  color: "#ec4899" },
  ],
};

function ChartAnalysisPanel({ indicators, setIndicators, onClose }) {
  const [cat, setCat] = ctS("Populares");
  const [q,   setQ]   = ctS("");
  const addedCount = Object.values(indicators).filter(Boolean).length;
  const cats = Object.keys(IND_LIB);

  const list = q
    ? Object.values(IND_LIB).flat().filter(i => i.label.toLowerCase().includes(q.toLowerCase()))
    : (cat === "Adicionados"
        ? Object.values(IND_LIB).flat().filter(i => indicators[i.k])
        : (IND_LIB[cat] || []));
  const seen = new Set(); const uniq = [];
  list.forEach(i => { if (!seen.has(i.k)) { uniq.push(i); seen.add(i.k); }});

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 58 }}/>
      <div style={{
        position: "fixed", left: 70, top: 140, width: 600, maxHeight: 480,
        background: "#0c0f15", border: "1px solid #1c2029", borderRadius: 10,
        boxShadow: "0 30px 60px rgba(0,0,0,0.65)",
        zIndex: 59, display: "flex", flexDirection: "column", overflow: "hidden",
        animation: "nx-pop-in .16s ease-out",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "12px 14px", borderBottom: "1px solid #161a22" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#eaeef5", letterSpacing: ".02em" }}>ANÁLISE DO GRÁFICO</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px",
                          background: "#10141b", border: "1px solid #1a1f27", borderRadius: 4 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke="#666" strokeWidth="1.6"/>
                <path d="M21 21l-4-4" stroke="#666" strokeWidth="1.6"/>
              </svg>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar"
                style={{ background: "transparent", border: "none", outline: "none",
                         color: "#ddd", fontSize: 11.5, width: 130 }}/>
            </div>
            <button onClick={onClose} style={{ width: 24, height: 24, color: "#666", fontSize: 18, lineHeight: 1, background: "transparent", border: "none", cursor: "pointer" }}>×</button>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          <div style={{ width: 170, borderRight: "1px solid #161a22", padding: "8px 0", overflow: "auto" }}>
            <button onClick={() => { setCat("Adicionados"); setQ(""); }}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                fontSize: 12, fontWeight: 500, background: cat==="Adicionados" ? "#14171f" : "transparent",
                color: cat==="Adicionados" ? "#fff" : "#888",
                borderLeft: cat==="Adicionados" ? "2px solid #00d68f" : "2px solid transparent",
                border: "none", borderLeftStyle: "solid", cursor: "pointer", textAlign: "left",
              }}>
              <span style={{
                minWidth: 16, height: 16, padding: "0 4px",
                background: addedCount ? "#00d68f" : "#222",
                color: addedCount ? "#000" : "#666",
                fontSize: 9, fontWeight: 800, borderRadius: 8,
                display: "grid", placeItems: "center",
              }}>{addedCount}</span>
              Adicionados
            </button>
            {cats.map(c => (
              <button key={c} onClick={() => { setCat(c); setQ(""); }}
                style={{
                  width: "100%", display: "flex", alignItems: "center", padding: "10px 14px",
                  fontSize: 12, fontWeight: 500, background: cat===c ? "#14171f" : "transparent",
                  color: cat===c ? "#fff" : "#888",
                  borderLeft: cat===c ? "2px solid #00d68f" : "2px solid transparent",
                  border: "none", borderLeftStyle: "solid", cursor: "pointer", textAlign: "left",
                }}>{c}</button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: "8px 12px" }}>
            {uniq.length === 0 && (
              <div style={{ padding: "30px 10px", color: "#666", fontSize: 12, textAlign: "center" }}>
                {cat === "Adicionados" ? "Nenhum indicador adicionado." : "Sem resultados."}
              </div>
            )}
            {uniq.map(ind => {
              const on = !!indicators[ind.k];
              return (
                <div key={ind.k + ind.label}
                  style={{ display: "flex", alignItems: "flex-start", gap: 10,
                           padding: "10px 8px", borderBottom: "1px solid #131720" }}>
                  <span style={{ width: 14, height: 3, background: ind.color, borderRadius: 2, marginTop: 8 }}/>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#e2e2e2" }}>{ind.label}</div>
                    <div style={{ fontSize: 11, color: "#777", marginTop: 2 }}>{ind.desc}</div>
                  </div>
                  <button onClick={() => setIndicators({ ...indicators, [ind.k]: !on })}
                    style={{
                      padding: "5px 12px", fontSize: 10.5, fontWeight: 700, letterSpacing: ".06em",
                      color: on ? "#000" : "#00d68f",
                      background: on ? "#00d68f" : "transparent",
                      border: "1px solid " + (on ? "#00d68f" : "#2a3d33"),
                      borderRadius: 4, cursor: "pointer", transition: "all .12s",
                    }}>{on ? "ADICIONADO" : "ADICIONAR"}</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// =================== GRAPHICAL TOOLS ===================
const TOOLS = [
  { k: "hline", label: "Linha horizontal", desc: "Marca um nível de preço.",
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><line x1="3" y1="12" x2="21" y2="12" stroke="#5b8aff" strokeWidth="1.7"/><circle cx="12" cy="12" r="2" fill="#5b8aff"/></svg> },
  { k: "trend", label: "Linha de tendência", desc: "Linha estendida entre dois pontos.",
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><line x1="3" y1="21" x2="21" y2="3" stroke="#f5b94a" strokeWidth="1.7"/><circle cx="8"  cy="16" r="1.8" fill="#f5b94a"/><circle cx="16" cy="8"  r="1.8" fill="#f5b94a"/></svg> },
  { k: "fib", label: "Retração de Fibonacci", desc: "Níveis 0, 23.6, 38.2, 50, 61.8, 78.6, 100.",
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><line x1="3" y1="5"  x2="21" y2="5"  stroke="#ef4444" strokeWidth="1.4"/><line x1="3" y1="10" x2="21" y2="10" stroke="#f5b94a" strokeWidth="1.4"/><line x1="3" y1="14" x2="21" y2="14" stroke="#22c55e" strokeWidth="1.4"/><line x1="3" y1="19" x2="21" y2="19" stroke="#5b8aff" strokeWidth="1.4"/></svg> },
  { k: "rect", label: "Retângulo", desc: "Demarca uma zona do gráfico.",
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="4" y="6" width="16" height="12" stroke="#cdd5e1" strokeWidth="1.6" fill="none"/></svg> },
];

function GraphicalToolsPanel({ drawTool, setDrawTool, drawings, setDrawings, onClose }) {
  const active = TOOLS.find(t => t.k === drawTool);
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 58 }}/>
      <div style={{
        position: "fixed", left: 70, top: 200, width: 480,
        background: "#0c0f15", border: "1px solid #1c2029", borderRadius: 10,
        boxShadow: "0 30px 60px rgba(0,0,0,0.65)",
        zIndex: 59, display: "flex", flexDirection: "column", overflow: "hidden",
        animation: "nx-pop-in .16s ease-out",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "12px 14px", borderBottom: "1px solid #161a22" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#eaeef5", letterSpacing: ".02em" }}>FERRAMENTAS GRÁFICAS</div>
          <button onClick={onClose} style={{ width: 24, height: 24, color: "#666", fontSize: 18, lineHeight: 1, background: "transparent", border: "none", cursor: "pointer" }}>×</button>
        </div>
        <div style={{ display: "flex", flex: 1 }}>
          <div style={{ width: 220, padding: "6px 0", borderRight: "1px solid #161a22" }}>
            {TOOLS.map(t => {
              const on = drawTool === t.k;
              return (
                <button key={t.k} onClick={() => setDrawTool(on ? null : t.k)}
                  style={{
                    width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                    fontSize: 12, fontWeight: 500,
                    color: on ? "#fff" : "#aaa",
                    background: on ? "#14171f" : "transparent",
                    borderLeft: on ? "2px solid #00d68f" : "2px solid transparent",
                    border: "none", borderLeftStyle: "solid", cursor: "pointer", textAlign: "left",
                  }}>
                  {t.icon}{t.label}
                </button>
              );
            })}
          </div>
          <div style={{ flex: 1, padding: 18 }}>
            {active ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  {active.icon}
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{active.label}</div>
                </div>
                <div style={{ fontSize: 11.5, color: "#888", lineHeight: 1.5, marginBottom: 12 }}>{active.desc}</div>
                <div style={{
                  fontSize: 11, color: "#888", padding: "10px 12px",
                  background: "#10141b", border: "1px solid #1a1f27", borderRadius: 5, lineHeight: 1.5,
                }}>
                  Clique no gráfico para inserir. Pressione <kbd style={{
                    color: "#cdd5e1", border: "1px solid #2a2f3a", padding: "1px 5px",
                    borderRadius: 3, fontSize: 10, background: "#15181f"
                  }}>Esc</kbd> para cancelar.
                </div>
                {drawings.length > 0 && (
                  <button onClick={() => setDrawings([])}
                    style={{ marginTop: 12, fontSize: 11, color: "#ff4d6d",
                             padding: "6px 12px", border: "1px solid #2a1417",
                             borderRadius: 4, background: "transparent", cursor: "pointer" }}>
                    Limpar desenhos ({drawings.length})
                  </button>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: "#777", lineHeight: 1.6 }}>
                Selecione uma ferramenta à esquerda para começar.
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

Object.assign(window, { ChartLeftToolbar, ChartAnalysisPanel, GraphicalToolsPanel });
