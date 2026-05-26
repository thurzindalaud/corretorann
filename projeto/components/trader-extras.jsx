// Trader Room — extra panels and modals
const xS = React.useState;
const xE = React.useEffect;

// Tournaments / Promotions panel (replaces empty right area when sidebar item clicked)
function PromoPanel({ onClose }) {
  const [joined, setJoined] = React.useState({});
  const [toast, setToast] = React.useState(null);
  const join = (id, title) => {
    setJoined(j => ({ ...j, [id]: "joining" }));
    setTimeout(() => {
      setJoined(j => ({ ...j, [id]: "joined" }));
      setToast(`✓ Inscrito em "${title}"`);
      setTimeout(() => setToast(null), 2500);
    }, 800);
  };
  const promos = [
    { id: 1, title: "Aula ao vivo: leitura de candles", subtitle: "Análise técnica para iniciantes", ends: "Hoje, 19h", icon: "📈" },
    { id: 2, title: "Trilha de análise técnica", subtitle: "12 módulos · do básico ao avançado", ends: "No seu ritmo", icon: "🎓" },
    { id: 3, title: "Desafio de simulação", subtitle: "Pratique gestão de risco na conta demo", ends: "Toda semana", icon: "🎯" },
    { id: 4, title: "Webinar: indicadores na prática", subtitle: "Médias móveis, RSI e Bollinger Bands", ends: "Sexta-feira", icon: "📊" },
    { id: 5, title: "Programa de afiliados", subtitle: "Indique novos usuários e acompanhe no painel", ends: "Sempre", icon: "👥" },
    { id: 6, title: "Glossário do trader", subtitle: "Conceitos de mercado explicados", ends: "Disponível", icon: "📚" },
  ];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 100, display: "grid", placeItems: "center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 880, maxHeight: "85vh", background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Aprendizado e eventos</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 20, overflowY: "auto", display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14 }}>
          {promos.map(p => (
            <div key={p.id} style={{ padding: 18, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
              <div style={{ display: "flex", gap: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: 10, background: "var(--t-panel-2)", display: "grid", placeItems: "center", fontSize: 26 }}>{p.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: "#fff" }}>{p.title}</div>
                  {p.prize && <div style={{ fontSize: 18, fontWeight: 700, color: "var(--t-up)", marginTop: 2 }} className="num">{p.prize}</div>}
                  {p.subtitle && <div style={{ fontSize: 13, color: "#cdd5e1", marginTop: 2 }}>{p.subtitle}</div>}
                  <div style={{ display: "flex", gap: 14, marginTop: 8, fontSize: 11, color: "#8b96a9" }}>
                    {p.participants && <span>👤 {p.participants.toLocaleString("pt-BR")}</span>}
                    <span>⏱ {p.ends}</span>
                    {p.entry && <span>Entrada: {p.entry}</span>}
                  </div>
                </div>
              </div>
              <button onClick={()=>!joined[p.id] && join(p.id, p.title)}
                disabled={!!joined[p.id]}
                style={{ width: "100%", marginTop: 14, height: 36,
                         background: joined[p.id]==="joined"?"#1f3a2a":"var(--t-up)",
                         color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: 13,
                         cursor: joined[p.id]?"default":"pointer" }}>
                {joined[p.id]==="joining" ? "Inscrevendo..." : joined[p.id]==="joined" ? "✓ Inscrito" : "Participar"}
              </button>
            </div>
          ))}
        </div>
      </div>
      {toast && (
        <div style={{ position: "fixed", bottom: 30, left: "50%", transform: "translateX(-50%)",
                      background: "var(--t-up)", color: "#fff", padding: "12px 22px", borderRadius: 8,
                      fontWeight: 600, fontSize: 13, zIndex: 200, boxShadow: "0 8px 24px rgba(34,197,94,0.4)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}

// Trade history detailed view
function HistoryPanel({ onClose, trades }) {
  const closed = trades.filter(t => t.status !== "open");
  const won = closed.filter(t => t.status === "won");
  const winRate = closed.length ? (won.length / closed.length * 100).toFixed(1) : 0;
  const totalProfit = closed.reduce((a,c) => a + (c.status==="won" ? (c.payoutAmt - c.amount) : -c.amount), 0);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 100, display: "grid", placeItems: "center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 920, maxHeight: "85vh", background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Histórico de Trading</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, borderBottom: "1px solid var(--t-border)" }}>
          {[
            { l: "Total de trades", v: closed.length, c: "#fff" },
            { l: "Taxa de acerto", v: winRate + "%", c: "var(--t-up)" },
            { l: "Lucro total", v: (totalProfit >= 0 ? "+" : "") + "$" + totalProfit.toFixed(2), c: totalProfit >= 0 ? "var(--t-up)" : "var(--t-down)" },
            { l: "Trades ganhos", v: `${won.length} / ${closed.length}`, c: "#fff" },
          ].map((s,i) => (
            <div key={i}>
              <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.l}</div>
              <div className="num" style={{ fontSize: 22, fontWeight: 600, color: s.c, marginTop: 4 }}>{s.v}</div>
            </div>
          ))}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {closed.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#5a6478" }}>Nenhuma operação concluída ainda.</div>
          ) : (
            <table style={{ width: "100%", fontSize: 12.5 }}>
              <thead style={{ background: "var(--t-panel-2)", position: "sticky", top: 0 }}>
                <tr>
                  {["ID","Data","Ativo","Direção","Investido","Entrada","Fechamento","Resultado"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 14px", color: "#8b96a9", fontWeight: 500, fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {closed.map(t => (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--t-border)" }}>
                    <td style={{ padding: "10px 14px", color: "#8b96a9" }} className="num">{t.id}</td>
                    <td style={{ padding: "10px 14px" }} className="num">{new Date(t.startedAt).toLocaleTimeString("pt-BR")}</td>
                    <td style={{ padding: "10px 14px" }}>{t.asset}</td>
                    <td style={{ padding: "10px 14px", color: t.dir==="up"?"var(--t-up)":"var(--t-down)", fontWeight: 600 }}>
                      {t.dir==="up"?"▲ COMPRA":"▼ VENDA"}
                    </td>
                    <td style={{ padding: "10px 14px" }} className="num">${t.amount.toFixed(2)}</td>
                    <td style={{ padding: "10px 14px" }} className="num">{t.entry.toFixed(4)}</td>
                    <td style={{ padding: "10px 14px" }} className="num">{(t.currentPrice||t.entry).toFixed(4)}</td>
                    <td style={{ padding: "10px 14px", fontWeight: 600 }} className="num">
                      {t.status==="won"
                        ? <span style={{ color: "var(--t-up)" }}>+${(t.payoutAmt-t.amount).toFixed(2)}</span>
                        : <span style={{ color: "var(--t-down)" }}>-${t.amount.toFixed(2)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// Portfolio overview
function PortfolioPanel({ onClose, balance, trades }) {
  const open = trades.filter(t => t.status === "open");
  const closed = trades.filter(t => t.status !== "open");
  const todayProfit = closed.reduce((a,c) => a + (c.status==="won" ? (c.payoutAmt - c.amount) : -c.amount), 0);
  const investedOpen = open.reduce((a,c) => a + c.amount, 0);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 100, display: "grid", placeItems: "center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 720, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Portfólio Total</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 24 }}>
          <div style={{ background: "linear-gradient(135deg, var(--t-panel-2), var(--t-bg))", borderRadius: 10, padding: 24, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: "#8b96a9", textTransform: "uppercase", letterSpacing: "0.06em" }}>Saldo total</div>
            <div className="num" style={{ fontSize: 36, fontWeight: 700, color: "#fff", marginTop: 6 }}>${balance.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
            <div style={{ fontSize: 13, color: todayProfit>=0?"var(--t-up)":"var(--t-down)", marginTop: 4 }} className="num">
              {todayProfit>=0?"+":""}${todayProfit.toFixed(2)} hoje
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            <div style={{ padding: 16, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase" }}>Em operações</div>
              <div className="num" style={{ fontSize: 18, fontWeight: 600, color: "#fff", marginTop: 4 }}>${investedOpen.toFixed(2)}</div>
              <div style={{ fontSize: 11, color: "#8b96a9", marginTop: 2 }}>{open.length} posições abertas</div>
            </div>
            <div style={{ padding: 16, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase" }}>Trades hoje</div>
              <div className="num" style={{ fontSize: 18, fontWeight: 600, color: "#fff", marginTop: 4 }}>{closed.length}</div>
              <div style={{ fontSize: 11, color: "var(--t-up)", marginTop: 2 }}>
                {closed.length ? Math.round(closed.filter(t=>t.status==="won").length/closed.length*100) : 0}% acerto
              </div>
            </div>
            <div style={{ padding: 16, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: "#8b96a9", textTransform: "uppercase" }}>Conta</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--t-up)", marginTop: 4 }}>DEMO</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Webinars panel
function WebinarsPanel({ onClose }) {
  const items = [
    { title: "Introdução ao Trading de Opções", date: "Hoje, 19h", duration: "60 min", live: true, host: "Carlos Andrade" },
    { title: "Estratégias para Mercado Lateral", date: "Amanhã, 20h", duration: "45 min", host: "Juliana Roque" },
    { title: "Análise Técnica Avançada", date: "Sex, 18h", duration: "90 min", host: "Pedro Vasconcelos" },
    { title: "Gestão de Risco para Iniciantes", date: "Sáb, 10h", duration: "60 min", host: "Renata Lima" },
  ];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 100, display: "grid", placeItems: "center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 680, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Webinars</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 20, display: "grid", gap: 10 }}>
          {items.map((w,i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: 14, background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8 }}>
              <div style={{ width: 90, height: 64, borderRadius: 6, background: "linear-gradient(135deg,#1a2336,#2c3650)", display: "grid", placeItems: "center", flexShrink: 0, position: "relative" }}>
                <I.Play size={24} fill="#fff"/>
                {w.live && <span style={{ position: "absolute", top: 6, left: 6, background: "var(--t-down)", color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 3 }}>● AO VIVO</span>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#fff" }}>{w.title}</div>
                <div style={{ fontSize: 12, color: "#8b96a9", marginTop: 4 }}>{w.host} · {w.duration}</div>
                <div style={{ fontSize: 12, color: "#cdd5e1", marginTop: 4 }}>📅 {w.date}</div>
              </div>
              <button style={{ alignSelf: "center", padding: "8px 16px", background: w.live?"var(--t-up)":"var(--t-panel-2)", color: "#fff", borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                {w.live ? "Assistir" : "Inscrever"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Tutorials
function TutorialsPanel({ onClose }) {
  const items = [
    { title: "Como fazer sua primeira previsão", duration: "3:42", level: "Iniciante" },
    { title: "Entendendo os tipos de gráfico", duration: "5:18", level: "Iniciante" },
    { title: "Indicadores técnicos essenciais", duration: "8:34", level: "Intermediário" },
    { title: "Suporte e Resistência na prática", duration: "6:12", level: "Intermediário" },
    { title: "Padrões de candles avançados", duration: "12:08", level: "Avançado" },
    { title: "Gestão de capital e risco", duration: "9:24", level: "Iniciante" },
  ];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 100, display: "grid", placeItems: "center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width: 720, background: "var(--t-panel)", border: "1px solid var(--t-border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--t-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>Vídeo Tutoriais</h3>
          <button onClick={onClose} style={{ color: "#8b96a9" }}><I.X size={18}/></button>
        </div>
        <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {items.map((v,i) => (
            <div key={i} style={{ background: "var(--t-bg)", border: "1px solid var(--t-border)", borderRadius: 8, overflow: "hidden", cursor: "pointer" }}>
              <div style={{ height: 120, background: "linear-gradient(135deg,#1a2336,#2c3650)", display: "grid", placeItems: "center", position: "relative" }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(0,0,0,.5)", display: "grid", placeItems: "center" }}>
                  <I.Play size={20} fill="#fff"/>
                </div>
                <span style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,.7)", color: "#fff", padding: "2px 6px", borderRadius: 3, fontSize: 11 }} className="num">{v.duration}</span>
              </div>
              <div style={{ padding: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>{v.title}</div>
                <div style={{ fontSize: 11, color: "#8b96a9", marginTop: 4 }}>{v.level}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.TraderExtras = { PromoPanel, HistoryPanel, PortfolioPanel, WebinarsPanel, TutorialsPanel };
