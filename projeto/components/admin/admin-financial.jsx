/* ============================================================
   FEROX · ADMIN — Financial: overview, deposits, withdrawals, KYC
   ============================================================ */

/* ============================================================
   FINANCIAL OVERVIEW
   ============================================================ */
function PendRow({ label, count, value, tone, onClick }) {
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--np-border)", cursor: onClick ? "pointer" : "default" }}>
      <div style={{ flex: 1, fontSize: 12.5 }}>{label}</div>
      <div style={{ fontFamily: "var(--np-font-mono)", fontSize: 12.5, fontWeight: 600, color: "var(--np-" + tone + ")" }}>
        {fmtNum(count || 0)}{value != null ? " · " + fmtMoney(value) : ""}
      </div>
    </div>
  );
}
function SumRow({ label, value, tone }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 8, height: 8, borderRadius: 2, background: tone }}></div>
      <div style={{ flex: 1, fontSize: 12.5 }}>{label}</div>
      <div style={{ fontFamily: "var(--np-font-mono)", fontSize: 12.5, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function AdminFinancial({ onNav }) {
  const [overview, setOverview] = aS(null);
  const [series, setSeries] = aS({ labels: [], deposits: [], profit: [] });
  const [gateways, setGateways] = aS([]);
  const [assets, setAssets] = aS([]);
  aE(() => {
    if (!window.AdminService) return;
    const load = async () => {
      try {
        const [ov, gs, gw, ab] = await Promise.all([
          window.AdminService.fetchOverview(),
          window.AdminService.fetchGrowthSeries(30),
          window.AdminService.fetchGatewayBreakdown(30),
          window.AdminService.fetchAssetBreakdown(30),
        ]);
        setOverview(ov); setSeries(gs); setGateways(gw); setAssets(ab);
      } catch (e) { console.warn("financial load", e); }
    };
    load();
    const unsub = window.AdminService.subscribeMany?.(["deposits", "payouts", "trades"], load, 2500);
    return unsub;
  }, []);
  const ov = overview || {};
  const deposits_month = ov.deposits_month || 0;
  const withdrawals_month = ov.withdrawals_month || 0;
  const net = ov.net_balance_in_platform || 0;

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Financeiro</h1>
          <div className="np-page-sub">Tesouraria, gateways e conciliação</div>
        </div>
        <div className="np-page-actions">
          <button className="np-btn np-btn-ghost" onClick={()=>onNav("deposits")}>{AI.deposit({ w: 14, h: 14 })} Depósitos</button>
          <button className="np-btn np-btn-ghost" onClick={()=>onNav("withdrawals")}>{AI.withdraw({ w: 14, h: 14 })} Saques</button>
        </div>
      </div>

      <div className="np-kpi-grid">
        <Kpi label="Saldo na plataforma" value={fmtMoney(net)} icon="wallet" tone="green"/>
        <Kpi label="Depósitos (mês)" value={fmtMoney(deposits_month)} delta={ov.dep_delta_pct} icon="deposit" tone="cyan"/>
        <Kpi label="Saques (mês)" value={fmtMoney(withdrawals_month)} icon="withdraw" tone="purple"/>
        <Kpi label="Comissões pagas (hoje)" value={fmtMoney(ov.commission_today)} icon="aff" tone="amber"/>
      </div>

      <div className="np-grid np-grid-2" style={{ marginBottom: 12 }}>
        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Depósitos vs Saques</div>
              <div className="np-card-sub">Últimos 30 dias</div>
            </div>
          </div>
          <DualLineChart series={series} height={240}/>
        </div>

        <div className="np-card">
          <div className="np-card-head">
            <div>
              <div className="np-card-title">Gateways</div>
              <div className="np-card-sub">Distribuição por método</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {gateways.length === 0 ? (
              <div className="np-empty" style={{ padding: 24 }}><p>Sem depósitos aprovados no período.</p></div>
            ) : gateways.map(g => (
              <div key={g.key || g.label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: g.color }}></span>
                    {g.label}
                  </span>
                  <span style={{ fontFamily: "var(--np-font-mono)", fontSize: 12 }}>{fmtMoney(g.amount)} <span style={{ color: "var(--np-text-faint)" }}>· {g.pct}%</span></span>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.04)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: g.pct + "%", height: "100%", background: g.color }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="np-grid np-grid-3">
        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Pendências financeiras</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <PendRow label="Depósitos pendentes" count={ov.deposits_pending} value={ov.deposits_pending_val} tone="amber" onClick={()=>onNav("deposits")}/>
            <PendRow label="Saques pendentes" count={ov.withdrawals_pending} value={ov.withdrawals_pending_val} tone="red" onClick={()=>onNav("withdrawals")}/>
            <PendRow label="KYC pendentes" count={ov.kyc_pending} tone="cyan" onClick={()=>onNav("kyc")}/>
          </div>
        </div>

        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Volume por classe</div>
          {assets.length === 0 ? (
            <div className="np-empty" style={{ padding: 24 }}><p>Sem operações no período.</p></div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {assets.map(s => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: s.color }}></div>
                  <div style={{ flex: 1, fontSize: 12 }}>{s.label}</div>
                  <div style={{ fontFamily: "var(--np-font-mono)", fontSize: 12 }}>{s.value}%</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="np-card">
          <div className="np-card-title" style={{ marginBottom: 12 }}>Resumo do mês</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <SumRow label="Depósitos" value={fmtMoney(deposits_month)} tone="#00d68f"/>
            <SumRow label="Saques" value={fmtMoney(withdrawals_month)} tone="#ff4d6d"/>
            <SumRow label="Líquido na plataforma" value={fmtMoney(net)} tone="#41d4ff"/>
            <SumRow label="Comissões hoje" value={fmtMoney(ov.commission_today)} tone="#8b5cf6"/>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   DEPOSITS / WITHDRAWALS — TX manager (shared)
   ============================================================ */
function TxManager({ kind = "deposits" }) {
  const isDep = kind === "deposits";
  const [list, setList] = aS([]);
  const [loading, setLoading] = aS(true);
  const [filter, setFilter] = aS("pending");
  const [q, setQ] = aS("");

  const load = async () => {
    setLoading(true);
    try {
      const data = window.AdminService
        ? await (isDep ? window.AdminService.fetchDeposits({ status: filter }) : window.AdminService.fetchPayouts({ status: filter }))
        : [];
      setList(data || []);
    } catch (e) { console.warn(e); }
    setLoading(false);
  };
  aE(() => { load(); }, [filter]);

  const approve = async (id) => {
    try {
      if (isDep) await window.AdminService?.setDepositStatus(id, "approved");
      else await window.AdminService?.setPayoutStatus(id, "paid");
      load();
    } catch (e) { alert(e.message); }
  };
  const reject = async (id) => {
    try {
      if (isDep) await window.AdminService?.setDepositStatus(id, "rejected");
      else await window.AdminService?.setPayoutStatus(id, "rejected");
      load();
    } catch (e) { alert(e.message); }
  };

  const filtered = list.filter(r => {
    if (!q) return true;
    const u = r.user || r.affiliate || {};
    return (u.email || u.full_name || "").toLowerCase().includes(q.toLowerCase());
  });

  const total = filtered.reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">{isDep ? "Depósitos" : "Saques"}</h1>
          <div className="np-page-sub">{fmtNum(filtered.length)} transações · {fmtMoney(total)} totalizando</div>
        </div>
        <div className="np-page-actions">
          <button className="np-btn np-btn-ghost" onClick={load}>{AI.refresh({ w: 14, h: 14 })} Atualizar</button>
          <button className="np-btn np-btn-ghost">{AI.download({ w: 14, h: 14 })} CSV</button>
        </div>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head">
          <div className="np-table-filters">
            <div className="np-tabs">
              {(isDep
                ? [["pending","Pendentes"],["approved","Aprovados"],["rejected","Rejeitados"],["","Todos"]]
                : [["pending","Pendentes"],["approved","Em análise"],["paid","Pagos"],["rejected","Rejeitados"],["","Todos"]]
              ).map(([k,l]) =>
                <button key={k} className={"np-tab " + (filter === k ? "active" : "")} onClick={()=>setFilter(k)}>{l}</button>
              )}
            </div>
            <div style={{ position: "relative", width: 240 }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--np-text-faint)" }}>{AI.search({ w: 14, h: 14 })}</span>
              <input className="np-input" style={{ paddingLeft: 32 }} placeholder="Buscar email…" value={q} onChange={e=>setQ(e.target.value)}/>
            </div>
          </div>
        </div>

        {loading ? <SkeletonRows n={6}/> : filtered.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-ic">{isDep ? AI.deposit({ w: 22, h: 22 }) : AI.withdraw({ w: 22, h: 22 })}</div>
            <h4>Nada por aqui</h4>
            <p>Quando houver {isDep ? "depósitos" : "saques"} {filter ? "com status '" + filter + "'" : ""}, eles aparecem aqui.</p>
          </div>
        ) : (
          <table className="np-table">
            <thead>
              <tr>
                <th>{isDep ? "Cliente" : "Afiliado"}</th>
                <th>Valor</th>
                <th>Método</th>
                <th>{isDep ? "" : "Destino"}</th>
                <th>Status</th>
                <th>{isDep ? "Data" : "Solicitado"}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const u = r.user || r.affiliate || {};
                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <div className="np-avatar" style={{ background: avatarBg(u.email || "x") }}>{initials(u.full_name || u.email)}</div>
                        <div style={{ minWidth: 0 }}>
                          <div className="np-cell-strong">{u.full_name || "—"}</div>
                          <div style={{ fontSize: 11.5, color: "var(--np-text-faint)" }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="np-cell-mono np-cell-strong">{fmtMoney(r.amount)}</td>
                    <td><span className="np-pill">{r.method || "—"}</span></td>
                    <td className="np-cell-mono" style={{ fontSize: 11.5, color: "var(--np-text-mute)", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.destination || ""}
                    </td>
                    <td>
                      <span className={"np-pill " + (r.status === "approved" || r.status === "paid" ? "np-pill-green" : r.status === "rejected" ? "np-pill-red" : "np-pill-amber")}>
                        <span className="np-pill-dot"></span> {r.status}
                      </span>
                    </td>
                    <td className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDate(r.created_at || r.requested_at)}</td>
                    <td>
                      {r.status === "pending" && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="np-btn np-btn-sm" style={{ background: "var(--np-green-soft)", color: "var(--np-green)", border: "1px solid rgba(0,214,143,0.22)" }} onClick={() => approve(r.id)}>
                            {AI.check({ w: 12, h: 12 })} Aprovar
                          </button>
                          <button className="np-btn np-btn-sm np-btn-danger" onClick={() => reject(r.id)}>
                            {AI.close({ w: 12, h: 12 })}
                          </button>
                        </div>
                      )}
                    </td>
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
   KYC REVIEW
   ============================================================ */
function AdminKYC() {
  const [list, setList] = aS([]);
  const [loading, setLoading] = aS(true);
  const [filter, setFilter] = aS("pending");

  const load = async () => {
    setLoading(true);
    try {
      const d = await window.AdminService?.fetchKyc({ status: filter });
      setList(d || []);
    } catch (e) {}
    setLoading(false);
  };
  aE(() => { load(); }, [filter]);

  const review = async (id, status) => {
    const notes = status === "rejected" ? (prompt("Motivo da rejeição:") || "—") : "Aprovado";
    try {
      await window.AdminService?.reviewKyc(id, status, notes);
      load();
    } catch (e) { alert(e.message); }
  };

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Verificação (KYC)</h1>
          <div className="np-page-sub">{list.length} documento(s) com status "{filter || 'todos'}"</div>
        </div>
      </div>

      <div className="np-table-wrap">
        <div className="np-table-head">
          <div className="np-tabs">
            {[["pending","Pendentes"],["approved","Aprovados"],["rejected","Rejeitados"],["","Todos"]].map(([k,l]) =>
              <button key={k} className={"np-tab " + (filter === k ? "active" : "")} onClick={()=>setFilter(k)}>{l}</button>
            )}
          </div>
        </div>

        {loading ? <SkeletonRows n={6}/> : list.length === 0 ? (
          <div className="np-empty">
            <div className="np-empty-ic">{AI.kyc({ w: 22, h: 22 })}</div>
            <h4>Sem documentos por revisar</h4>
            <p>Quando usuários submeterem KYC, eles aparecem aqui.</p>
          </div>
        ) : (
          <table className="np-table">
            <thead>
              <tr><th>Usuário</th><th>Documento</th><th>Status</th><th>Submetido</th><th></th></tr>
            </thead>
            <tbody>
              {list.map(k => {
                const u = k.user || {};
                return (
                  <tr key={k.id}>
                    <td>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <div className="np-avatar" style={{ background: avatarBg(u.email || "x") }}>{initials(u.full_name || u.email)}</div>
                        <div>
                          <div className="np-cell-strong">{u.full_name || "—"}</div>
                          <div style={{ fontSize: 11.5, color: "var(--np-text-faint)" }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="np-pill">{k.document_type}</span></td>
                    <td><span className={"np-pill " + (k.status === "approved" ? "np-pill-green" : k.status === "rejected" ? "np-pill-red" : "np-pill-amber")}>{k.status}</span></td>
                    <td className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDate(k.created_at)}</td>
                    <td>
                      {k.document_url && <a href={k.document_url} target="_blank" rel="noopener" className="np-btn np-btn-sm np-btn-ghost">{AI.eye({ w: 12, h: 12 })} Ver</a>}
                      {k.status === "pending" && (
                        <div style={{ display: "inline-flex", gap: 6, marginLeft: 6 }}>
                          <button className="np-btn np-btn-sm" style={{ background: "var(--np-green-soft)", color: "var(--np-green)" }} onClick={() => review(k.id, "approved")}>Aprovar</button>
                          <button className="np-btn np-btn-sm np-btn-danger" onClick={() => review(k.id, "rejected")}>Rejeitar</button>
                        </div>
                      )}
                    </td>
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

window.AdminFinancial = AdminFinancial;
window.AdminTxManager = TxManager;
window.AdminKYC = AdminKYC;
