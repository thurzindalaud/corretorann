/* ============================================================
   FEROX · ADMIN — Dashboard (100% REAL DATA — no mocks)
   Pulls everything from Supabase via window.AdminService.
   Refreshes live via Realtime subscriptions.
   ============================================================ */

const { useState: dS, useEffect: dE, useCallback: dC } = React;

function AdminDashboard({ profile, onNav }) {
  const [period, setPeriod] = dS(30); // days
  const [busy, setBusy] = dS(true);
  const [ov, setOv] = dS(null);
  const [series, setSeries] = dS({ labels: [], deposits: [], profit: [] });
  const [breakdown, setBreakdown] = dS([]);
  const [heatmap, setHeatmap] = dS(new Array(168).fill(0));
  const [ops, setOps] = dS([]);

  const load = dC(async () => {
    if (!window.AdminService) return;
    const [_ov, _series, _bk, _hm, _ops] = await Promise.all([
      window.AdminService.fetchOverview(),
      window.AdminService.fetchGrowthSeries(period),
      window.AdminService.fetchAssetBreakdown(period),
      window.AdminService.fetchHourlyHeatmap(),
      window.AdminService.fetchLiveOps(15),
    ]);
    setOv(_ov); setSeries(_series); setBreakdown(_bk); setHeatmap(_hm); setOps(_ops);
    setBusy(false);
  }, [period]);

  dE(() => { load(); }, [load]);

  // Realtime: invalidate when any key table changes
  dE(() => {
    if (!window.AdminService?.subscribeMany) return;
    const unsub = window.AdminService.subscribeMany(
      ["deposits", "payouts", "trades", "profiles"],
      load,
      2000
    );
    return unsub;
  }, [load]);

  // Heartbeat — bump profile.updated_at so I count as "online"
  dE(() => {
    window.AdminService?.heartbeat?.();
    const id = setInterval(() => window.AdminService?.heartbeat?.(), 60000);
    return () => clearInterval(id);
  }, []);

  // Auto-refresh every 30s (covers cases where realtime is paused)
  dE(() => {
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const o = ov || {};
  const isEmpty = !busy && (o.users_total === 0 && o.deposits_today === 0 && o.trades_today === 0);

  return (
    <div>
      {/* HEAD */}
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">
            Visão geral
            <span style={{ marginLeft: 12, display: "inline-flex", alignItems: "center", gap: 6,
                           padding: "3px 8px", borderRadius: 6, background: "var(--np-green-soft)",
                           border: "1px solid rgba(0,214,143,0.22)", fontSize: 11, color: "var(--np-green)",
                           fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase",
                           verticalAlign: "middle" }}>
              <span className="np-status-dot"></span> LIVE
            </span>
          </h1>
          <div className="np-page-sub">
            {busy ? "Carregando dados…" :
              `${fmtNum(o.users_total)} usuários · ${fmtNum(o.users_online)} online agora · atualiza em tempo real`}
          </div>
        </div>
        <div className="np-page-actions">
          <div className="np-tabs">
            {[[7,"7d"],[30,"30d"],[90,"90d"]].map(([d, l]) =>
              <button key={d} className={"np-tab " + (period === d ? "active" : "")} onClick={() => setPeriod(d)}>{l}</button>
            )}
          </div>
          <button className="np-btn np-btn-ghost" onClick={load} title="Atualizar">
            {AI.refresh({ w: 14, h: 14 })} Atualizar
          </button>
        </div>
      </div>

      {isEmpty && <EmptyHero/>}

      {/* KPI ROW 1 — MONEY */}
      <div className="np-kpi-grid">
        <Kpi label="Receita hoje (casa)" value={fmtMoney(o.profit_today)} delta={o.dep_delta_pct} icon="money" tone="green"/>
        <Kpi label="Depósitos hoje" value={fmtMoney(o.deposits_today)} delta={o.dep_delta_pct} icon="deposit" tone="cyan"/>
        <Kpi label="Volume negociado hoje" value={fmtMoney(o.volume_today)} delta={o.vol_delta_pct} icon="candle" tone="purple"/>
        <Kpi label="Comissões pagas hoje" value={fmtMoney(o.commission_today)} icon="aff" tone="amber"/>
      </div>

      {/* KPI ROW 2 — PEOPLE / OPS */}
      <div className="np-kpi-grid">
        <Kpi label="Usuários totais" value={fmtNum(o.users_total)} icon="users" tone="green"/>
        <Kpi label="Novos hoje" value={fmtNum(o.new_today)} delta={o.new_delta_pct} icon="user" tone="cyan"/>
        <Kpi label="Online agora" value={fmtNum(o.users_online)} icon="activity" tone="purple" live/>
        <Kpi label="Win rate (clientes hoje)" value={(o.win_rate_today || 0).toFixed(1) + "%"} icon="target" tone="amber"/>
      </div>

      {/* KPI ROW 3 — PENDING / RISK */}
      <div className="np-kpi-grid">
        <Kpi label="Saldo na plataforma" value={fmtMoney(o.net_balance_in_platform)} icon="wallet" tone="green"/>
        <Kpi
          label="Depósitos pendentes"
          value={fmtNum(o.deposits_pending) + " · " + fmtMoney(o.deposits_pending_val)}
          icon="deposit" tone="amber" onClick={() => onNav("deposits")}
        />
        <Kpi
          label="Saques pendentes"
          value={fmtNum(o.withdrawals_pending) + " · " + fmtMoney(o.withdrawals_pending_val)}
          icon="withdraw" tone="red" onClick={() => onNav("withdrawals")}
        />
        <Kpi
          label="KYC pendentes"
          value={fmtNum(o.kyc_pending)}
          icon="kyc" tone="cyan" onClick={() => onNav("kyc")}
        />
      </div>

      {/* CHART + BREAKDOWN */}
      <div className="np-grid np-grid-2-1" style={{ marginBottom: 12 }}>
        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Crescimento da plataforma</div>
              <div className="np-card-sub">Depósitos vs lucro da casa · últimos {period} dias</div>
            </div>
            <div style={{ display: "flex", gap: 14, fontSize: 11.5, color: "var(--np-text-mute)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, background: "var(--np-green)", borderRadius: 2 }}></span>
                Depósitos
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, background: "var(--np-cyan)", borderRadius: 2 }}></span>
                Lucro
              </span>
            </div>
          </div>
          {series.deposits.length === 0 || series.deposits.every(v => v === 0) ? (
            <EmptyChart label="Sem operações no período"/>
          ) : (
            <DualLineChart series={{ a: series.deposits, b: series.profit, labels: series.labels }} height={260}/>
          )}
        </div>

        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Volume por classe</div>
              <div className="np-card-sub">Últimos {period} dias</div>
            </div>
          </div>
          {breakdown.length === 0 ? (
            <EmptyChart label="Sem trades para distribuir"/>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <Donut segments={breakdown} value={fmtMoney(breakdown.reduce((s,b)=>s+b.amount,0))} label="Volume"/>
              <div style={{ width: "100%" }}>
                {breakdown.map(seg => (
                  <div className="np-list-row" key={seg.label}>
                    <span className="np-list-dot" style={{ background: seg.color }}></span>
                    <span className="np-list-label">{seg.label}</span>
                    <span className="np-list-val">{fmtMoney(seg.amount)}</span>
                    <span className="np-list-pct">{seg.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI INSIGHTS — derived from real data */}
      <AIInsights o={o} ops={ops} onNav={onNav}/>

      {/* HEATMAP + LIVE FEED */}
      <div className="np-grid np-grid-2-1" style={{ marginTop: 12 }}>
        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Heatmap de atividade</div>
              <div className="np-card-sub">Operações por hora · últimos 7 dias</div>
            </div>
          </div>
          {heatmap.every(v => v === 0) ? (
            <EmptyChart label="Sem trades nos últimos 7 dias"/>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
                {heatmap.map((v, i) => (
                  <div key={i} title={`hora ${Math.floor(i/7)}h · valor ${(v*100).toFixed(0)}%`} style={{
                    aspectRatio: "1.6", borderRadius: 3,
                    background: `rgba(0,214,143, ${Math.max(0.04, v * 0.85)})`,
                    border: v > 0.6 ? `1px solid rgba(0,214,143, ${v})` : "none",
                    transition: "transform .12s, z-index 0s",
                    cursor: "pointer",
                  }}/>
                ))}
              </div>
              <div className="np-heatmap-legend" style={{ marginTop: 14 }}>
                <span>Menos</span>
                <div className="np-heatmap-scale">
                  {[0.06, 0.2, 0.4, 0.7, 1].map(v =>
                    <span key={v} style={{ background: `rgba(0,214,143,${v})` }}></span>
                  )}
                </div>
                <span>Mais</span>
              </div>
            </>
          )}
        </div>

        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">
                <span className="np-status-dot"></span> Feed em tempo real
              </div>
              <div className="np-card-sub">Últimas operações da plataforma</div>
            </div>
          </div>
          {ops.length === 0 ? (
            <div className="np-empty" style={{ padding: 30 }}>
              <div className="np-empty-ic">{AI.activity({ w: 22, h: 22 })}</div>
              <h4>Nenhuma operação ainda</h4>
              <p>Trades aparecem aqui assim que clientes começam a operar.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", maxHeight: 380, overflowY: "auto" }}>
              {ops.map((op) => (
                <div key={op.id} className="np-feed-item">
                  <div className="np-feed-ic" style={{
                    background: op.win ? "var(--np-green-soft)" : "var(--np-red-soft)",
                    color: op.win ? "var(--np-green)" : "var(--np-red)",
                  }}>
                    {op.win ? AI.up({ w: 14, h: 14 }) : AI.down({ w: 14, h: 14 })}
                  </div>
                  <div className="np-feed-text">
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{op.user}</span>
                      <span className="np-pill" style={{ fontSize: 10 }}>{op.asset}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>
                      {fmtMoney(op.amount)} {op.payout ? "· payout " + op.payout + "%" : ""}
                    </div>
                  </div>
                  <div className="np-feed-time">{fmtAgo(op.time)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   EMPTY STATE (when DB is empty)
   ============================================================ */
function EmptyHero() {
  return (
    <div className="np-card" style={{
      padding: 28, marginBottom: 16,
      background: "linear-gradient(135deg, rgba(0,214,143,0.08), rgba(65,212,255,0.04))",
      borderColor: "rgba(0,214,143,0.22)",
    }}>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <div style={{ width: 56, height: 56, borderRadius: 14,
                      background: "linear-gradient(135deg, var(--np-green), var(--np-green-2))",
                      display: "grid", placeItems: "center", color: "#03150e", flexShrink: 0,
                      boxShadow: "0 12px 30px rgba(0,214,143,0.3)" }}>
          {AI.sparkles({ w: 26, h: 26 })}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "var(--np-font-display)", fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em", marginBottom: 4 }}>
            Sua plataforma está pronta. Aguardando os primeiros usuários.
          </div>
          <div style={{ fontSize: 13.5, color: "var(--np-text-mute)", lineHeight: 1.55 }}>
            Os KPIs abaixo mostram zero porque ainda não há dados — todos são reais, conectados ao Supabase em tempo real.
            Assim que alguém se cadastrar, depositar ou operar, este painel se atualiza sozinho.
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyChart({ label }) {
  return (
    <div style={{ height: 240, display: "grid", placeItems: "center", color: "var(--np-text-faint)", fontSize: 13 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ marginBottom: 10, opacity: 0.5 }}>{AI.chart({ w: 32, h: 32 })}</div>
        {label}
      </div>
    </div>
  );
}

/* ============================================================
   AI INSIGHTS — derived from REAL data (no fake bullet points)
   ============================================================ */
function AIInsights({ o, ops, onNav }) {
  const insights = deriveInsights(o, ops);
  if (!insights.length) return null;
  return (
    <div className="np-card" style={{ marginBottom: 12 }}>
      <div className="np-card-head">
        <div>
          <div className="np-card-title">
            <span style={{ color: "var(--np-purple)" }}>{AI.sparkles({ w: 16, h: 16 })}</span>
            Insights automáticos
          </div>
          <div className="np-card-sub">Análise dos dados das últimas 24h</div>
        </div>
      </div>
      <div className="np-grid np-grid-3">
        {insights.map((it, i) => (
          <div key={i} className="np-insight" style={it.style}>
            <div className="np-insight-ic" style={it.icStyle}>{it.icon}</div>
            <div>
              <div className="np-insight-t">{it.title}</div>
              <div className="np-insight-s">{it.body}</div>
              {it.action && (
                <button className="np-btn np-btn-sm np-btn-ghost" style={{ marginTop: 10 }} onClick={() => onNav(it.action.nav)}>
                  {it.action.label} →
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function deriveInsights(o, ops) {
  const out = [];
  // Withdrawals pending
  if (o.withdrawals_pending > 0) {
    out.push({
      title: `${o.withdrawals_pending} saque(s) aguardando aprovação`,
      body: `Total de ${fmtMoney(o.withdrawals_pending_val)} pendente. Aprovar com agilidade reduz tickets de suporte.`,
      icon: AI.withdraw({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(255,77,109,0.06), rgba(255,77,109,0.02))", borderColor: "rgba(255,77,109,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-red), #cc2e50)" },
      action: { label: "Ver saques", nav: "withdrawals" },
    });
  }
  // Deposits pending
  if (o.deposits_pending > 0) {
    out.push({
      title: `${o.deposits_pending} depósito(s) aguardando confirmação`,
      body: `Total de ${fmtMoney(o.deposits_pending_val)} aguardando. Crédito rápido aumenta retenção dos novos usuários.`,
      icon: AI.deposit({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(245,185,74,0.08), rgba(245,185,74,0.02))", borderColor: "rgba(245,185,74,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-amber), #d99a2a)" },
      action: { label: "Ver depósitos", nav: "deposits" },
    });
  }
  // Win rate spike
  if (o.win_rate_today > 60 && o.trades_today > 50) {
    out.push({
      title: `Win rate dos clientes em ${o.win_rate_today.toFixed(1)}%`,
      body: `Está acima da média. Verificar exposição e considerar ajustar payouts.`,
      icon: AI.warn({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(245,185,74,0.06), rgba(245,185,74,0.02))", borderColor: "rgba(245,185,74,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-amber), #d99a2a)" },
      action: { label: "Abrir operações", nav: "operations" },
    });
  }
  // New signups spike
  if (o.new_today > 0 && o.new_delta_pct > 50) {
    out.push({
      title: `Cadastros +${o.new_delta_pct.toFixed(0)}% vs ontem`,
      body: `${o.new_today} novos usuários hoje. Bom momento pra ativar campanha de boas-vindas.`,
      icon: AI.trend({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(0,214,143,0.08), rgba(65,212,255,0.04))", borderColor: "rgba(0,214,143,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-green), var(--np-green-2))", color: "#03150e" },
      action: { label: "Ver usuários", nav: "users" },
    });
  }
  // KYC backlog
  if (o.kyc_pending > 10) {
    out.push({
      title: `${o.kyc_pending} KYC(s) aguardando revisão`,
      body: `Backlog crescente. Documentos não aprovados travam saques e geram tickets.`,
      icon: AI.kyc({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(65,212,255,0.06), rgba(65,212,255,0.02))", borderColor: "rgba(65,212,255,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-cyan), #1a8fcc)" },
      action: { label: "Revisar KYC", nav: "kyc" },
    });
  }
  // All quiet
  if (out.length === 0 && (o.users_total > 0)) {
    out.push({
      title: "Tudo em ordem.",
      body: "Não há pendências críticas. Sistema operando dentro do esperado.",
      icon: AI.check({ w: 18, h: 18 }),
      style: { background: "linear-gradient(135deg, rgba(0,214,143,0.06), rgba(0,214,143,0.02))", borderColor: "rgba(0,214,143,0.18)" },
      icStyle: { background: "linear-gradient(135deg, var(--np-green), var(--np-green-2))", color: "#03150e" },
    });
  }
  return out.slice(0, 3);
}

/* ============================================================
   KPI CARD
   ============================================================ */
function Kpi({ label, value, delta, icon, tone = "green", live, onClick }) {
  const up = delta != null && delta >= 0;
  return (
    <div className="np-kpi" onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <div className="np-kpi-head">
        <div className="np-kpi-label">
          {label}
          {live && <span className="np-status-dot" style={{ display: "inline-block", marginLeft: 6 }}></span>}
        </div>
        <div className={"np-kpi-ic " + tone}>{AI[icon]?.({ w: 16, h: 16 })}</div>
      </div>
      <div className="np-kpi-value">{value}</div>
      <div className="np-kpi-foot">
        {delta != null ? (
          <>
            <span className={"np-kpi-delta " + (up ? "up" : "dn")}>
              {up ? AI.up({ w: 11, h: 11 }) : AI.down({ w: 11, h: 11 })} {Math.abs(delta || 0).toFixed(1)}%
            </span>
            vs ontem
          </>
        ) : (
          <span style={{ color: "var(--np-text-faint)" }}>—</span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   DUAL LINE CHART (deposits + profit)
   ============================================================ */
function DualLineChart({ series, height = 260 }) {
  if (!series) return <div style={{ height }}/>;
  const { a, b, labels } = series;
  if (!a?.length) return <EmptyChart label="Sem dados"/>;
  const w = 600, h = 200, pad = 8;
  const all = [...a, ...b, 0];
  const min = Math.min(...all), max = Math.max(...all);
  const r = (max - min) || 1;
  const xs = i => pad + (i / (a.length - 1 || 1)) * (w - pad * 2);
  const ys = v => pad + (1 - (v - min) / r) * (h - pad * 2);
  const pa = a.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(2)} ${ys(v).toFixed(2)}`).join(" ");
  const pb = b.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(2)} ${ys(v).toFixed(2)}`).join(" ");
  const area_a = `${pa} L ${xs(a.length - 1)} ${h - pad} L ${xs(0)} ${h - pad} Z`;
  const labelStep = Math.max(1, Math.ceil(labels.length / 6));
  return (
    <div style={{ height }}>
      <svg viewBox={`0 0 ${w} ${h + 28}`} preserveAspectRatio="none" style={{ width: "100%", height: "100%", display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id="dl-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00d68f" stopOpacity="0.35"/>
            <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0.25,0.5,0.75].map(p =>
          <line key={p} x1={pad} y1={pad + p*(h-pad*2)} x2={w-pad} y2={pad + p*(h-pad*2)}
                stroke="rgba(255,255,255,0.04)" strokeDasharray="3 4"/>
        )}
        <path d={area_a} fill="url(#dl-a)"/>
        <path d={pa} stroke="#00d68f" strokeWidth="1.8" fill="none"/>
        <path d={pb} stroke="#41d4ff" strokeWidth="1.8" fill="none"/>
        {labels.map((lb, i) => i % labelStep === 0 ? (
          <text key={i} x={xs(i)} y={h + 18} textAnchor="middle"
                fill="rgba(255,255,255,0.32)" fontSize="10" fontFamily="JetBrains Mono">
            {lb}
          </text>
        ) : null)}
      </svg>
    </div>
  );
}

window.AdminDashboard = AdminDashboard;
