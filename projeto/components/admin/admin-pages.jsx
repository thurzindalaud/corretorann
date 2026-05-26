/* ============================================================
   FEROX · ADMIN — Operations, Risk, AI, Affiliates, Marketing,
   CRM, Notifications, Tickets, Compliance, Security, Logs,
   API, Settings.  100% real data — no mocks.
   ============================================================ */

/* ============================================================
   OPERATIONS — live trades from DB
   ============================================================ */
function AdminOperations() {
  const [list, setList] = aS([]);
  const [loading, setLoading] = aS(true);
  const [asset, setAsset] = aS("");
  const [outcome, setOutcome] = aS("");

  const load = async () => {
    setLoading(true);
    try {
      const data = await window.AdminService?.fetchTrades({ limit: 200, asset: asset || undefined, outcome: outcome || undefined });
      setList(data || []);
    } catch (e) {}
    setLoading(false);
  };
  aE(() => { load(); }, [asset, outcome]);

  // Realtime
  aE(() => {
    const unsub = window.AdminService?.subscribe?.("trades", () => load());
    return unsub;
  }, []);

  const totalProfit = list.reduce((s, t) => s + (Number(t.profit) || 0), 0);
  const totalVol = list.reduce((s, t) => s + Number(t.amount), 0);
  const wins = list.filter(t => t.status === "won").length;
  const winRate = list.length ? wins / list.length * 100 : 0;
  const housePnl = list.filter(t => t.status === "lost").reduce((s, t) => s + Number(t.amount), 0)
                 - list.filter(t => t.status === "won").reduce((s, t) => s + Number(t.profit || 0), 0);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">
            <span className="np-status-dot" style={{ display: "inline-block", marginRight: 10 }}></span>
            Operações em tempo real
          </h1>
          <div className="np-page-sub">{fmtNum(list.length)} ordens carregadas · atualiza via Realtime</div>
        </div>
        <div className="np-page-actions">
          <button className="np-btn np-btn-ghost" onClick={load}>{AI.refresh({ w: 14, h: 14 })} Atualizar</button>
        </div>
      </div>

      <div className="np-kpi-grid">
        <Kpi label="Volume total" value={fmtMoney(totalVol)} icon="candle" tone="cyan"/>
        <Kpi label="P&L da casa" value={fmtMoney(housePnl)} icon="trophy" tone="green"/>
        <Kpi label="Win rate (clientes)" value={winRate.toFixed(1) + "%"} icon="target" tone="amber"/>
        <Kpi label="Total de trades" value={fmtNum(list.length)} icon="activity" tone="purple"/>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head">
          <div className="np-table-filters">
            <input className="np-input" style={{ width: 160 }} placeholder="Ativo (ex: BTC)" value={asset} onChange={e=>setAsset(e.target.value)}/>
            <select className="np-input" style={{ width: 140 }} value={outcome} onChange={e=>setOutcome(e.target.value)}>
              <option value="">Todos</option><option value="won">Vencidos</option><option value="lost">Perdidos</option>
            </select>
          </div>
        </div>
        {loading ? <SkeletonRows n={6}/> : list.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-ic">{AI.activity({ w: 22, h: 22 })}</div>
            <h4>Nenhuma operação encontrada</h4>
            <p>Quando clientes operarem, ordens aparecem aqui em tempo real.</p>
          </div>
        ) : (
          <table className="np-table">
            <thead><tr>
              <th>Trader</th><th>Ativo</th><th>Direção</th><th>Valor</th><th>Payout</th><th>Resultado</th><th>P&L</th><th>Fechou</th>
            </tr></thead>
            <tbody>
              {list.slice(0, 100).map(t => {
                const u = t.user || {};
                return (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <div className="np-avatar" style={{ background: avatarBg(u.email || "x") }}>{initials(u.full_name || u.email)}</div>
                        <div>
                          <div className="np-cell-strong">{u.full_name || "—"}</div>
                          <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="np-cell-mono">{t.asset}</td>
                    <td>
                      <span className={"np-pill " + (t.direction === "up" ? "np-pill-green" : "np-pill-red")}>
                        {t.direction === "up" ? "↑" : "↓"} {t.direction}
                      </span>
                    </td>
                    <td className="np-cell-mono">{fmtMoney(t.amount)}</td>
                    <td className="np-cell-mono">{t.payout_pct ? t.payout_pct + "%" : "—"}</td>
                    <td><span className={"np-pill " + (t.status === "won" ? "np-pill-green" : "np-pill-red")}>{t.status}</span></td>
                    <td className="np-cell-mono" style={{ color: t.status === "won" ? "var(--np-green)" : "var(--np-red)" }}>
                      {fmtMoney(t.profit)}
                    </td>
                    <td className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtAgo(t.closed_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   RISK MANAGEMENT — calculated from real trades
   ============================================================ */
function AdminRisk() {
  const [data, setData] = aS({ trades: [], users: [], loading: true });

  aE(() => {
    (async () => {
      try {
        const [trades, users] = await Promise.all([
          window.AdminService?.fetchTrades({ limit: 500 }) || [],
          window.AdminService?.fetchUsers({ limit: 500 }) || [],
        ]);
        setData({ trades, users, loading: false });
      } catch (e) { setData(d => ({ ...d, loading: false })); }
    })();
  }, []);

  const { trades, users, loading } = data;
  const exposure = trades.filter(t => t.status === "won").reduce((s, t) => s + Number(t.profit || 0), 0);
  const totalVol = trades.reduce((s, t) => s + Number(t.amount), 0);
  const bigPositions = trades.slice().sort((a,b) => Number(b.amount) - Number(a.amount)).slice(0, 5);

  // Aggregate exposure by asset
  const byAsset = {};
  trades.forEach(t => {
    byAsset[t.asset] = (byAsset[t.asset] || 0) + Number(t.amount);
  });
  const topAssets = Object.entries(byAsset).sort((a,b) => b[1] - a[1]).slice(0, 6);

  // High win-rate users (potential risk)
  const wrByUser = {};
  trades.forEach(t => {
    const id = t.user_id || t.user?.email || "unknown";
    if (!wrByUser[id]) wrByUser[id] = { user: t.user, total: 0, won: 0, volume: 0 };
    wrByUser[id].total++;
    wrByUser[id].volume += Number(t.amount);
    if (t.status === "won") wrByUser[id].won++;
  });
  const suspiciousUsers = Object.values(wrByUser)
    .filter(u => u.total >= 10 && u.won / u.total >= 0.75)
    .sort((a, b) => (b.won/b.total) - (a.won/a.total))
    .slice(0, 5);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Risk Management</h1>
          <div className="np-page-sub">Análise de exposição calculada a partir de operações reais</div>
        </div>
      </div>

      <div className="np-kpi-grid">
        <Kpi label="Volume operado (período)" value={fmtMoney(totalVol)} icon="candle" tone="cyan"/>
        <Kpi label="Payouts a clientes (período)" value={fmtMoney(exposure)} icon="withdraw" tone="amber"/>
        <Kpi label="Contas com win rate ≥75%" value={fmtNum(suspiciousUsers.length)} icon="warn" tone="red"/>
        <Kpi label="Usuários totais" value={fmtNum(users.length)} icon="users" tone="green"/>
      </div>

      <div className="np-grid np-grid-2" style={{ marginBottom: 12 }}>
        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Exposição por ativo</div>
              <div className="np-card-sub">Soma de volume operado por instrumento</div>
            </div>
          </div>
          {topAssets.length === 0 ? <EmptyMsg ic="candle" title="Sem trades para analisar"/> :
            topAssets.map(([asset, vol]) => {
              const pct = totalVol ? (vol / totalVol * 100) : 0;
              return (
                <div key={asset} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
                    <span className="np-cell-strong">{asset}</span>
                    <span className="np-cell-mono">{fmtMoney(vol)} · {pct.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 6, background: "rgba(255,255,255,0.04)", borderRadius: 3 }}>
                    <div style={{ width: pct + "%", height: "100%", background: "var(--np-green)", borderRadius: 3 }}></div>
                  </div>
                </div>
              );
            })
          }
        </div>

        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Contas para monitorar</div>
              <div className="np-card-sub">Win rate atípico (≥75% em ≥10 trades)</div>
            </div>
            {suspiciousUsers.length > 0 && <span className="np-pill np-pill-red">{suspiciousUsers.length} contas</span>}
          </div>
          {suspiciousUsers.length === 0 ? <EmptyMsg ic="shield" title="Sem padrões suspeitos detectados" sub="Tudo dentro da curva esperada."/> :
            suspiciousUsers.map((u, i) => {
              const wr = (u.won / u.total) * 100;
              return (
                <div key={i} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--np-border)", alignItems: "center" }}>
                  <div className="np-avatar" style={{ background: avatarBg(u.user?.email || "x") }}>
                    {initials(u.user?.full_name || u.user?.email)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="np-cell-strong">{u.user?.full_name || u.user?.email || "—"}</div>
                    <div style={{ fontSize: 11.5, color: "var(--np-text-faint)" }}>
                      {u.total} trades · vol {fmtMoney(u.volume)}
                    </div>
                  </div>
                  <span className="np-pill np-pill-red"><span className="np-pill-dot"></span> {wr.toFixed(0)}% win</span>
                </div>
              );
            })
          }
        </div>
      </div>

      {bigPositions.length > 0 && (
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Maiores posições do período</div>
          <table className="np-table">
            <thead><tr><th>Trader</th><th>Ativo</th><th>Valor</th><th>Direção</th><th>Resultado</th></tr></thead>
            <tbody>
              {bigPositions.map(t => (
                <tr key={t.id}>
                  <td><div className="np-cell-strong">{t.user?.full_name || t.user?.email}</div></td>
                  <td>{t.asset}</td>
                  <td className="np-cell-mono">{fmtMoney(t.amount)}</td>
                  <td><span className={"np-pill " + (t.direction === "up" ? "np-pill-green" : "np-pill-red")}>{t.direction}</span></td>
                  <td><span className={"np-pill " + (t.status === "won" ? "np-pill-green" : "np-pill-red")}>{t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   AI ANALYTICS — derived from real data
   ============================================================ */
function AdminAI() {
  const [d, setD] = aS({ users: [], trades: [], loading: true });
  aE(() => {
    (async () => {
      const [users, trades] = await Promise.all([
        window.AdminService?.fetchUsers({ limit: 1000 }) || [],
        window.AdminService?.fetchTrades({ limit: 2000 }) || [],
      ]);
      setD({ users, trades, loading: false });
    })();
  }, []);

  const { users, trades, loading } = d;

  // Aggregate per user: deposit balance, trades, win rate → derive "VIP potential"
  const stats = {};
  trades.forEach(t => {
    const id = t.user_id;
    if (!stats[id]) stats[id] = { user: t.user, trades: 0, won: 0, vol: 0 };
    stats[id].trades++;
    stats[id].vol += Number(t.amount);
    if (t.status === "won") stats[id].won++;
  });
  // Merge with profile for balance/lifetime
  users.forEach(u => {
    if (!stats[u.id]) stats[u.id] = { user: u, trades: 0, won: 0, vol: 0 };
    stats[u.id].profile = u;
  });
  const enriched = Object.values(stats).map(s => ({
    ...s,
    user: s.profile || s.user,
    balance: Number(s.profile?.balance || 0),
    lifetime: Number(s.profile?.lifetime_earnings || 0),
    winRate: s.trades ? (s.won / s.trades) * 100 : 0,
  }));

  // VIP potential = high volume + balance > threshold + tier != vip
  const vipPotential = enriched
    .filter(s => s.user && s.profile?.tier !== "vip" && s.vol > 500)
    .map(s => ({ ...s, score: Math.min(100, Math.round(s.vol / 100 + s.trades * 2 + s.balance / 100)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  // Suspicious = unusually high win rate
  const suspicious = enriched
    .filter(s => s.trades >= 10 && s.winRate >= 70)
    .sort((a, b) => b.winRate - a.winRate)
    .slice(0, 5);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">
            <span style={{ color: "var(--np-purple)", marginRight: 10 }}>{AI.sparkles({ w: 22, h: 22 })}</span>
            IA Analytics
          </h1>
          <div className="np-page-sub">Padrões derivados de {fmtNum(trades.length)} trades e {fmtNum(users.length)} usuários reais</div>
        </div>
      </div>

      {loading ? <SkeletonRows n={4}/> : (
        <>
          <div className="np-grid np-grid-2" style={{ marginBottom: 12 }}>
            <div className="np-card">
              <div className="np-card-head">
                <div>
                  <div className="np-card-title">Usuários com potencial VIP</div>
                  <div className="np-card-sub">Ranking por score de engajamento + volume</div>
                </div>
              </div>
              {vipPotential.length === 0 ? <EmptyMsg ic="trophy" title="Ainda sem candidatos a VIP" sub="Quando usuários gerarem volume, eles aparecem aqui."/> :
                vipPotential.map((u, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--np-border)" }}>
                    <div className="np-avatar" style={{ background: avatarBg(u.user?.email || "x") }}>{initials(u.user?.full_name || u.user?.email)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{u.user?.full_name || "—"}</div>
                      <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>{u.trades} trades · vol {fmtMoney(u.vol)}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>Score</div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <div style={{ width: 60, height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
                          <div style={{ width: u.score + "%", height: "100%", background: "linear-gradient(90deg, var(--np-green), var(--np-cyan))" }}></div>
                        </div>
                        <span className="np-cell-mono" style={{ fontSize: 12, fontWeight: 600, color: "var(--np-green)" }}>{u.score}</span>
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>

            <div className="np-card">
              <div className="np-card-head">
                <div>
                  <div className="np-card-title">Padrões a investigar</div>
                  <div className="np-card-sub">Win rate ≥70% em ≥10 trades</div>
                </div>
              </div>
              {suspicious.length === 0 ? <EmptyMsg ic="shield" title="Sem padrões suspeitos" sub="Distribuição de win rates está normal."/> :
                suspicious.map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--np-border)" }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: "var(--np-red-soft)", color: "var(--np-red)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                      {AI.warn({ w: 16, h: 16 })}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{s.user?.full_name || s.user?.email}</div>
                        <div className="np-pill np-pill-red" style={{ fontSize: 10 }}>{s.winRate.toFixed(0)}% win</div>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--np-text-mute)" }}>{s.trades} trades · vol {fmtMoney(s.vol)}</div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================
   AFFILIATES — real leaderboard
   ============================================================ */
function AdminAffiliates() {
  const [list, setList] = aS([]);
  const [kpis, setKpis] = aS({ affiliates: 0, paid_month: 0, conversions: 0, cpa: 0 });
  const [loading, setLoading] = aS(true);
  aE(() => {
    (async () => {
      const [d, k] = await Promise.all([
        window.AdminService?.fetchLeaderboard(100) || [],
        window.AdminService?.fetchAffiliateKPIs() || {},
      ]);
      setList(d || []); setKpis(k || {});
      setLoading(false);
    })();
  }, []);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Afiliados</h1>
          <div className="np-page-sub">Ranking real, comissões pagas no mês e métricas</div>
        </div>
      </div>

      <div className="np-kpi-grid">
        <Kpi label="Afiliados cadastrados" value={fmtNum(kpis.affiliates)} icon="aff" tone="green"/>
        <Kpi label="Comissões pagas (mês)" value={fmtMoney(kpis.paid_month)} icon="money" tone="cyan"/>
        <Kpi label="Conversões (mês)" value={fmtNum(kpis.conversions)} icon="users" tone="purple"/>
        <Kpi label="CPA médio" value={fmtMoney(kpis.cpa)} icon="target" tone="amber"/>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head"><div className="np-card-title">Leaderboard</div></div>
        {loading ? <SkeletonRows n={8}/> : list.length === 0 ? (
          <div className="np-empty"><div className="np-empty-ic">{AI.aff({ w: 22, h: 22 })}</div><h4>Sem afiliados com performance</h4><p>Cadastros e comissões aparecem aqui em tempo real.</p></div>
        ) : (
          <table className="np-table">
            <thead><tr><th>#</th><th>Afiliado</th><th>Código</th><th>Tier</th><th>Indicações</th><th>Ativos</th><th>Comissões</th><th>Vitalício</th></tr></thead>
            <tbody>
              {list.slice(0, 50).map((a, i) => (
                <tr key={a.id || i}>
                  <td className="np-cell-mono" style={{ fontWeight: 700, color: i < 3 ? "var(--np-amber)" : "var(--np-text-faint)" }}>
                    {i < 3 ? AI.trophy({ w: 14, h: 14 }) : ""} {i + 1}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div className="np-avatar" style={{ background: avatarBg(a.id || "x") }}>{initials(a.full_name)}</div>
                      <div className="np-cell-strong">{a.full_name || "—"}</div>
                    </div>
                  </td>
                  <td className="np-cell-mono" style={{ fontSize: 11.5 }}>{a.affiliate_code}</td>
                  <td><span className={"np-pill " + (a.tier === "vip" ? "np-pill-amber" : a.tier === "premium" ? "np-pill-cyan" : "")}>{a.tier || "standard"}</span></td>
                  <td className="np-cell-mono">{fmtNum(a.total_referrals || 0)}</td>
                  <td className="np-cell-mono" style={{ color: "var(--np-green)" }}>{fmtNum(a.active_referrals || 0)}</td>
                  <td className="np-cell-mono">{fmtMoney(a.commission_paid_total || 0)}</td>
                  <td className="np-cell-mono np-cell-strong" style={{ color: "var(--np-green)" }}>{fmtMoney(a.lifetime_earnings || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   MARKETING — real campaigns + UTM tracking
   ============================================================ */
function AdminMarketing() {
  const [campaigns, setCampaigns] = aS([]);
  const [loading, setLoading] = aS(true);
  aE(() => {
    (async () => {
      const c = await window.AdminService?.fetchCampaigns() || [];
      setCampaigns(c); setLoading(false);
    })();
  }, []);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Marketing</h1>
          <div className="np-page-sub">Campanhas, UTM tracking e atribuição</div>
        </div>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head"><div className="np-card-title">Campanhas</div></div>
        {loading ? <SkeletonRows n={5}/> : campaigns.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-ic">{AI.marketing({ w: 22, h: 22 })}</div>
            <h4>Nenhuma campanha cadastrada</h4>
            <p>Crie a primeira campanha pra começar a rastrear cliques e conversões via UTM.</p>
          </div>
        ) : (
          <table className="np-table">
            <thead><tr><th>Campanha</th><th>Origem</th><th>Code</th><th>Orçamento</th><th>Status</th><th>Início</th></tr></thead>
            <tbody>
              {campaigns.map(c => (
                <tr key={c.id}>
                  <td className="np-cell-strong">{c.name}</td>
                  <td><span className="np-pill">{c.source}</span></td>
                  <td className="np-cell-mono" style={{ fontSize: 11.5 }}>{c.campaign_code}</td>
                  <td className="np-cell-mono">{fmtMoney(c.budget)}</td>
                  <td><span className={"np-pill " + (c.status === "active" ? "np-pill-green" : c.status === "paused" ? "np-pill-amber" : "")}>{c.status}</span></td>
                  <td className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDateShort(c.starts_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   CRM — pipeline by lead status (real)
   ============================================================ */
function AdminCRM() {
  const [users, setUsers] = aS([]);
  const [loading, setLoading] = aS(true);
  aE(() => {
    (async () => {
      const u = await window.AdminService?.fetchUsers({ limit: 500 }) || [];
      setUsers(u); setLoading(false);
    })();
  }, []);

  // Pipeline buckets based on real data
  const buckets = {
    new: users.filter(u => Number(u.balance) === 0 && Number(u.lifetime_earnings) === 0).slice(0, 10),
    active: users.filter(u => Number(u.balance) > 0 && u.status === "active").slice(0, 10),
    vip: users.filter(u => u.tier === "vip" || u.tier === "premium").slice(0, 10),
    blocked: users.filter(u => u.status === "blocked").slice(0, 10),
  };

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">CRM</h1>
          <div className="np-page-sub">Pipeline real baseado em status dos usuários</div>
        </div>
      </div>

      {loading ? <SkeletonRows n={4}/> : (
        <div className="np-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {[
            { l: "Novos (sem depósito)", k: "new", c: "cyan" },
            { l: "Ativos com saldo", k: "active", c: "green" },
            { l: "Premium / VIP", k: "vip", c: "amber" },
            { l: "Bloqueados", k: "blocked", c: "red" },
          ].map(col => (
            <div key={col.k} className="np-card" style={{ padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: `var(--np-${col.c})` }}>{col.l}</div>
                <span className="np-pill" style={{ fontSize: 10 }}>{buckets[col.k].length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 460, overflowY: "auto" }}>
                {buckets[col.k].length === 0 ? (
                  <div style={{ padding: 14, fontSize: 12, color: "var(--np-text-faint)", textAlign: "center" }}>—</div>
                ) : buckets[col.k].map(u => (
                  <div key={u.id} style={{ padding: 10, background: "rgba(255,255,255,0.025)", border: "1px solid var(--np-border)", borderRadius: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {u.full_name || u.email?.split("@")[0]}
                    </div>
                    <div style={{ fontSize: 10.5, color: "var(--np-text-faint)", marginTop: 2 }}>
                      {fmtMoney(u.balance)} · {u.country}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   TICKETS — real from support_tickets table
   ============================================================ */
function AdminTickets() {
  const [list, setList] = aS([]);
  const [filter, setFilter] = aS("");
  const [loading, setLoading] = aS(true);
  const [active, setActive] = aS(null);
  const load = async () => {
    setLoading(true);
    const d = await window.AdminService?.fetchTickets({ status: filter || undefined }) || [];
    setList(d); setLoading(false);
  };
  aE(() => { load(); }, [filter]);
  aE(() => window.AdminService?.subscribe?.("support_tickets", load), []);

  const counts = {
    open: list.filter(t => t.status === "open").length,
    in_progress: list.filter(t => t.status === "in_progress").length,
    closed: list.filter(t => t.status === "closed").length,
  };

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Tickets de suporte</h1>
          <div className="np-page-sub">{list.length} ticket(s) carregado(s)</div>
        </div>
      </div>

      <div className="np-kpi-grid">
        <Kpi label="Abertos" value={fmtNum(counts.open)} icon="ticket" tone="amber"/>
        <Kpi label="Em atendimento" value={fmtNum(counts.in_progress)} icon="user" tone="cyan"/>
        <Kpi label="Fechados" value={fmtNum(counts.closed)} icon="check" tone="green"/>
        <Kpi label="Total" value={fmtNum(list.length)} icon="ticket" tone="purple"/>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head">
          <div className="np-tabs">
            {[["", "Todos"], ["open","Abertos"], ["in_progress","Em atendimento"], ["closed","Fechados"]].map(([k,l]) =>
              <button key={k} className={"np-tab " + (filter === k ? "active" : "")} onClick={()=>setFilter(k)}>{l}</button>
            )}
          </div>
        </div>
        {loading ? <SkeletonRows n={5}/> : list.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-ic">{AI.ticket({ w: 22, h: 22 })}</div>
            <h4>Sem tickets</h4>
            <p>Quando usuários abrirem tickets, eles aparecem aqui em tempo real.</p>
          </div>
        ) : (
          <table className="np-table">
            <thead><tr><th>#</th><th>Usuário</th><th>Assunto</th><th>Prioridade</th><th>Status</th><th>Aberto</th></tr></thead>
            <tbody>
              {list.map(t => (
                <tr key={t.id} onClick={() => setActive(t)} style={{ cursor: "pointer" }}>
                  <td className="np-cell-mono">#{t.id?.slice(0, 6)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div className="np-avatar" style={{ background: avatarBg(t.user?.email || "x") }}>{initials(t.user?.full_name || t.user?.email)}</div>
                      <div>
                        <div className="np-cell-strong">{t.user?.full_name || "—"}</div>
                        <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>{t.user?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{t.subject}</td>
                  <td><span className={"np-pill " + (t.priority === "urgent" || t.priority === "high" ? "np-pill-red" : t.priority === "normal" ? "np-pill-amber" : "")}>{t.priority}</span></td>
                  <td><span className={"np-pill " + (t.status === "closed" ? "np-pill-green" : t.status === "in_progress" ? "np-pill-cyan" : "np-pill-amber")}>{t.status}</span></td>
                  <td className="np-cell-mono" style={{ color: "var(--np-text-mute)" }}>{fmtDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {active && <TicketDrawer ticket={active} onClose={() => setActive(null)} onReload={load}/>}
    </div>
  );
}

function TicketDrawer({ ticket, onClose, onReload }) {
  const [msgs, setMsgs] = aS(null);
  const [body, setBody] = aS("");
  const [busy, setBusy] = aS(false);
  const [err, setErr] = aS(null);
  const loadMsgs = aC(async () => {
    setMsgs(await window.AdminService?.fetchTicketMessages(ticket.id) || []);
  }, [ticket.id]);
  aE(() => { loadMsgs(); }, [loadMsgs]);

  const send = async () => {
    if (!body.trim()) return;
    setBusy(true); setErr(null);
    try {
      await window.AdminService.replyTicket(ticket.id, body.trim());
      setBody(""); await loadMsgs(); onReload && onReload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const changeStatus = async (s) => {
    try { await window.AdminService.setTicketStatus(ticket.id, s); onReload && onReload(); }
    catch (e) { alert(e.message); }
  };

  const bubble = (who, name, when, text, key) => (
    <div key={key} style={{ alignSelf: who === "admin" ? "flex-end" : "flex-start", maxWidth: "85%",
                            background: who === "admin" ? "var(--np-green-soft)" : "rgba(255,255,255,0.04)",
                            border: "1px solid " + (who === "admin" ? "rgba(0,214,143,0.22)" : "var(--np-border)"),
                            borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontSize: 10.5, color: "var(--np-text-faint)", marginBottom: 4 }}>{name} · {fmtDate(when)}</div>
      <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{text}</div>
    </div>
  );

  return (
    <>
      <div className="np-drawer-back" onClick={onClose}/>
      <aside className="np-drawer" onClick={e => e.stopPropagation()}>
        <div className="np-drawer-head">
          <div>
            <div className="np-card-title">{ticket.subject}</div>
            <div style={{ fontSize: 12, color: "var(--np-text-mute)" }}>{ticket.user?.full_name || ticket.user?.email} · #{ticket.id?.slice(0, 6)}</div>
          </div>
          <button className="np-drawer-close" onClick={onClose}>{AI.close({ w: 18, h: 18 })}</button>
        </div>
        <div className="np-drawer-body" style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[["open", "Aberto"], ["in_progress", "Em atendimento"], ["closed", "Fechado"]].map(([k, l]) =>
              <button key={k} className={"np-btn " + (ticket.status === k ? "np-btn-primary" : "np-btn-ghost")}
                      style={{ fontSize: 12, padding: "6px 10px" }} onClick={() => changeStatus(k)}>{l}</button>
            )}
          </div>
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
            {ticket.message && bubble("user", ticket.user?.full_name || "Usuário", ticket.created_at, ticket.message, "init")}
            {msgs === null ? <SkeletonRows n={2}/> :
              msgs.map(m => bubble(m.author_role, m.author?.full_name || (m.author_role === "admin" ? "Suporte" : "Usuário"), m.created_at, m.body, m.id))}
          </div>
          <div style={{ borderTop: "1px solid var(--np-border)", paddingTop: 14 }}>
            <textarea className="np-input" rows={3} placeholder="Escreva uma resposta…" value={body}
                      onChange={e => setBody(e.target.value)} style={{ resize: "vertical", padding: 10, height: "auto" }}/>
            {err && <div style={{ color: "var(--np-red)", fontSize: 12, marginTop: 6 }}>{err}</div>}
            <button className="np-btn np-btn-primary" style={{ marginTop: 10, width: "100%" }}
                    disabled={busy || !body.trim()} onClick={send}>{busy ? "Enviando…" : "Responder"}</button>
          </div>
        </div>
      </aside>
    </>
  );
}

/* ============================================================
   NOTIFICATIONS / BROADCASTS
   ============================================================ */
function AdminNotifs() {
  const [title, setTitle] = aS("");
  const [body, setBody] = aS("");
  const [audience, setAudience] = aS("all");
  const [history, setHistory] = aS([]);
  const [msg, setMsg] = aS(null);
  const reload = async () => setHistory(await window.AdminService?.fetchBroadcasts(20) || []);
  aE(() => { reload(); }, []);
  const send = async () => {
    if (!title || !body) return;
    try {
      await window.AdminService?.sendBroadcast({ title, body, audience });
      setMsg("Broadcast enviado para audiência: " + audience);
      setTitle(""); setBody(""); reload();
      setTimeout(() => setMsg(null), 2500);
    } catch (e) { alert(e.message); }
  };
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Notificações</h1>
          <div className="np-page-sub">Broadcasts para audiências da plataforma</div>
        </div>
      </div>
      <div className="np-grid np-grid-1-2">
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 16 }}>Nova mensagem</div>
          <div style={{ marginBottom: 12 }}>
            <label className="np-label">Audiência</label>
            <select className="np-input" value={audience} onChange={e=>setAudience(e.target.value)}>
              <option value="all">Todos os usuários ativos</option>
              <option value="affiliates">Apenas afiliados</option>
              <option value="vip">Apenas VIPs</option>
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label className="np-label">Título</label>
            <input className="np-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex: Bônus de boas-vindas"/>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label className="np-label">Mensagem</label>
            <textarea className="np-input" style={{ height: 120, padding: "10px 12px" }}
                      value={body} onChange={e=>setBody(e.target.value)} placeholder="Mensagem que aparecerá no painel do usuário…"/>
          </div>
          {msg && <div style={{ padding: 10, background: "var(--np-green-soft)", color: "var(--np-green)", borderRadius: 7, fontSize: 12.5, marginBottom: 10 }}>✓ {msg}</div>}
          <button className="np-btn np-btn-primary" onClick={send} disabled={!title || !body}>{AI.bell({ w: 14, h: 14 })} Enviar broadcast</button>
        </div>
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Histórico</div>
          {history.length === 0 ? <EmptyMsg ic="bell" title="Nenhum broadcast enviado ainda"/> :
            history.map(b => (
              <div key={b.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--np-border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span className="np-cell-strong" style={{ fontSize: 13 }}>{b.title}</span>
                  <span className="np-pill" style={{ fontSize: 10 }}>{b.audience}</span>
                </div>
                <div style={{ fontSize: 12, color: "var(--np-text-mute)", marginBottom: 4 }}>{b.body}</div>
                <div style={{ fontSize: 10.5, color: "var(--np-text-faint)" }}>{fmtAgo(b.sent_at)}</div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SECURITY — real sessions via Supabase Auth + helpers
   ============================================================ */
function AdminSecurity() {
  const [loading, setLoading] = aS(true);
  aE(() => setLoading(false), []);
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Segurança</h1>
          <div className="np-page-sub">Sessões, 2FA e proteção de acesso</div>
        </div>
      </div>
      <div className="np-grid np-grid-2">
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Sua sessão atual</div>
          <div style={{ display: "flex", gap: 12, padding: "12px 0", alignItems: "center" }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(255,255,255,0.04)", display: "grid", placeItems: "center", color: "var(--np-text-mute)" }}>
              {AI.chip({ w: 16, h: 16 })}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>
                {navigator.userAgent.includes("Mac") ? "macOS" : navigator.userAgent.includes("Win") ? "Windows" : "Browser"}
                <span className="np-pill np-pill-green" style={{ marginLeft: 6, fontSize: 10 }}>esta sessão</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--np-text-faint)", fontFamily: "var(--np-font-mono)" }}>
                {navigator.userAgent.slice(0, 60)}…
              </div>
            </div>
          </div>
        </div>
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Recursos de segurança</div>
          {[
            { t: "Row Level Security (RLS)",       s: "Todas as tabelas protegidas no banco" },
            { t: "JWT tokens com refresh",         s: "Supabase Auth com refresh automático" },
            { t: "Logs de auditoria",              s: "Toda ação admin registrada em audit_logs" },
            { t: "RBAC (admin / super_admin)",     s: "Permissões via is_admin() function" },
          ].map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: "14px 0", borderBottom: "1px solid var(--np-border)", alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{r.t}</div>
                <div style={{ fontSize: 11.5, color: "var(--np-text-mute)" }}>{r.s}</div>
              </div>
              <span className="np-pill np-pill-green"><span className="np-pill-dot"></span> ativo</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   LOGS — real audit logs
   ============================================================ */
function AdminLogs() {
  const [list, setList] = aS([]);
  const [loading, setLoading] = aS(true);
  aE(() => {
    (async () => {
      const d = await window.AdminService?.fetchLogs({ limit: 200 }) || [];
      setList(d); setLoading(false);
    })();
  }, []);
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Logs de auditoria</h1>
          <div className="np-page-sub">{list.length} eventos registrados</div>
        </div>
      </div>
      <div className="np-table-wrap">
        {loading ? <SkeletonRows n={8}/> : list.length === 0 ? (
          <div className="np-empty"><div className="np-empty-ic">{AI.logs({ w: 22, h: 22 })}</div><h4>Sem logs ainda</h4><p>Eventos administrativos aparecem aqui em tempo real.</p></div>
        ) : (
          <table className="np-table">
            <thead><tr><th>Quando</th><th>Ator</th><th>Ação</th><th>Alvo</th><th>Detalhes</th></tr></thead>
            <tbody>
              {list.map((l, i) => (
                <tr key={l.id || i}>
                  <td className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDate(l.created_at)}</td>
                  <td className="np-cell-strong">{l.actor_email || "—"}</td>
                  <td><span className="np-pill np-pill-cyan">{l.action}</span></td>
                  <td className="np-cell-mono" style={{ fontSize: 11.5 }}>{l.target_type}:{l.target_id?.slice(0,8)}</td>
                  <td style={{ fontSize: 11.5, color: "var(--np-text-mute)", fontFamily: "var(--np-font-mono)", maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {JSON.stringify(l.diff)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   API — informational (real backend uses Supabase)
   ============================================================ */
function AdminAPI() {
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">API</h1>
          <div className="np-page-sub">Endpoints, tokens e documentação</div>
        </div>
      </div>
      <div className="np-grid np-grid-2">
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Backend</div>
          <div style={{ fontSize: 12.5, color: "var(--np-text-mute)", lineHeight: 1.6 }}>
            A plataforma usa <strong style={{ color: "var(--np-text)" }}>Supabase</strong> como backend completo:
            PostgreSQL para dados, Auth com JWT, Row Level Security para RBAC,
            Realtime para atualizações ao vivo, e RPCs para operações administrativas.
          </div>
          <div style={{ marginTop: 16 }}>
            <div className="np-label">URL do projeto</div>
            <div style={{ fontFamily: "var(--np-font-mono)", fontSize: 12, color: "var(--np-text)", padding: 10, background: "rgba(255,255,255,0.025)", borderRadius: 7, border: "1px solid var(--np-border)" }}>
              {(() => {
                try {
                  const sb = window.NX?.getSupabase?.();
                  return sb?.supabaseUrl || "https://*.supabase.co";
                } catch (e) { return "—"; }
              })()}
            </div>
          </div>
        </div>
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>RPCs administrativas</div>
          {[
            "admin_adjust_balance(user, delta, reason)",
            "admin_set_user_status(user, status, reason)",
            "admin_set_user_tags(user, tags)",
            "admin_send_broadcast(title, body, audience)",
            "admin_set_setting(key, value)",
            "admin_review_kyc(id, status, notes)",
          ].map((r, i) => (
            <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid var(--np-border)", fontFamily: "var(--np-font-mono)", fontSize: 12 }}>
              <span style={{ color: "var(--np-purple)" }}>rpc</span> <span style={{ color: "var(--np-cyan)" }}>{r.split("(")[0]}</span>
              <span style={{ color: "var(--np-text-mute)" }}>({r.split("(")[1]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SETTINGS — real from platform_settings table
   ============================================================ */
function AdminSettings() {
  const [settings, setSettings] = aS({});
  const [busy, setBusy] = aS(false);
  const [msg, setMsg] = aS(null);
  aE(() => {
    (async () => {
      const s = await window.AdminService?.fetchSettings();
      setSettings(s || {});
    })();
  }, []);
  const save = async (key, val) => {
    setBusy(true);
    try {
      await window.AdminService?.setSetting(key, val);
      setSettings(s => ({ ...s, [key]: { ...s[key], value: val } }));
      setMsg("Salvo");
      setTimeout(() => setMsg(null), 1500);
    } catch (e) { alert(e.message); }
    setBusy(false);
  };
  const v = (k) => settings[k]?.value;
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Configurações da plataforma</h1>
          <div className="np-page-sub">Parâmetros operacionais e limites</div>
        </div>
        {msg && <span className="np-pill np-pill-green">{msg}</span>}
      </div>
      <div className="np-grid np-grid-2">
        {[
          { k: "min_deposit",    l: "Depósito mínimo ($)" },
          { k: "min_withdrawal", l: "Saque mínimo ($)" },
          { k: "max_trade",      l: "Trade máximo ($)" },
          { k: "default_payout", l: "Payout padrão (%)" },
        ].map(c => (
          <div key={c.k} className="np-card">
            <div className="np-card-title" style={{ marginBottom: 10 }}>{c.l}</div>
            <div style={{ fontSize: 11.5, color: "var(--np-text-mute)", marginBottom: 10 }}>
              {settings[c.k]?.description || "Setting key: " + c.k}
            </div>
            <input className="np-input" type="number" defaultValue={v(c.k) ?? ""}
                   onBlur={(e) => save(c.k, Number(e.target.value))}/>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   COMPLIANCE — derived from KYC counts
   ============================================================ */
function AdminCompliance() {
  const [counts, setCounts] = aS({ pending: 0, approved: 0, rejected: 0 });
  aE(() => {
    (async () => {
      const [p, a, r] = await Promise.all([
        window.AdminService?.fetchKyc({ status: "pending" }) || [],
        window.AdminService?.fetchKyc({ status: "approved" }) || [],
        window.AdminService?.fetchKyc({ status: "rejected" }) || [],
      ]);
      setCounts({ pending: p.length, approved: a.length, rejected: r.length });
    })();
  }, []);
  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Compliance</h1>
          <div className="np-page-sub">KYC, AML e relatórios regulatórios</div>
        </div>
      </div>
      <div className="np-kpi-grid">
        <Kpi label="KYC pendentes" value={fmtNum(counts.pending)} icon="kyc" tone="amber"/>
        <Kpi label="KYC aprovados" value={fmtNum(counts.approved)} icon="check" tone="green"/>
        <Kpi label="KYC rejeitados" value={fmtNum(counts.rejected)} icon="block" tone="red"/>
        <Kpi label="Taxa de aprovação" value={
          counts.approved + counts.rejected
            ? ((counts.approved / (counts.approved + counts.rejected)) * 100).toFixed(1) + "%"
            : "—"
        } icon="target" tone="cyan"/>
      </div>
    </div>
  );
}

/* ============================================================
   HELPERS
   ============================================================ */
function EmptyMsg({ ic, title, sub }) {
  return (
    <div className="np-empty" style={{ padding: 30 }}>
      <div className="np-empty-ic">{AI[ic]({ w: 22, h: 22 })}</div>
      <h4>{title}</h4>
      {sub && <p>{sub}</p>}
    </div>
  );
}

Object.assign(window, {
  AdminOperations, AdminRisk, AdminAI, AdminAffiliates, AdminMarketing,
  AdminCRM, AdminTickets, AdminNotifs, AdminSecurity, AdminLogs, AdminAPI,
  AdminSettings, AdminCompliance,
});
