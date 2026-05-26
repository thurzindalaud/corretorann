/* ============================================================
   FEROX · ADMIN — Users page + CRM drawer
   ============================================================ */

function AdminUsers({ onNav }) {
  const [users, setUsers] = aS([]);
  const [loading, setLoading] = aS(true);
  const [q, setQ] = aS("");
  const [status, setStatus] = aS("");
  const [roleF, setRoleF] = aS("");
  const [tier, setTier] = aS("");
  const [active, setActive] = aS(null);

  aE(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      let list = [];
      try {
        if (window.AdminService) {
          list = await window.AdminService.fetchUsers({ limit: 200 });
        } else {
          const sb = window.NX?.getSupabase?.();
          if (sb) {
            const { data } = await sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
            list = data || [];
          }
        }
      } catch (e) { console.warn("users fetch", e); }
      if (mounted) { setUsers(list); setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = aM(() => {
    return users.filter(u => {
      if (q && !((u.email || "") + (u.full_name || "")).toLowerCase().includes(q.toLowerCase())) return false;
      if (status && u.status !== status) return false;
      if (roleF && u.role !== roleF) return false;
      if (tier && u.tier !== tier) return false;
      return true;
    });
  }, [users, q, status, roleF, tier]);

  const stats = aM(() => {
    const total = filtered.length;
    const totalBal = filtered.reduce((s, u) => s + (Number(u.balance) || 0), 0);
    const ftd = filtered.filter(u => (Number(u.balance) || 0) > 0).length;
    const blocked = filtered.filter(u => u.status === "blocked").length;
    return { total, totalBal, ftd, blocked };
  }, [filtered]);

  const exportCsv = () => {
    const cols = ["id","full_name","email","country","tier","status","balance","lifetime_earnings","role","created_at"];
    const csv = [cols.join(","), ...filtered.map(u => cols.map(k => JSON.stringify(u[k] ?? "")).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "ferox-usuarios.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="np-page-head">
        <div>
          <h1 className="np-page-title">Usuários</h1>
          <div className="np-page-sub">{fmtNum(filtered.length)} usuários · {fmtMoney(stats.totalBal)} em saldos</div>
        </div>
        <div className="np-page-actions">
          <button className="np-btn np-btn-ghost" onClick={exportCsv} disabled={!filtered.length}>{AI.download({ w: 14, h: 14 })} CSV</button>
        </div>
      </div>

      {/* Mini KPIs */}
      <div className="np-kpi-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        <Kpi label="Total filtrado" value={fmtNum(stats.total)} icon="users" tone="green"/>
        <Kpi label="Saldo somado" value={fmtMoney(stats.totalBal)} icon="wallet" tone="cyan"/>
        <Kpi label="Com depósito (FTD)" value={fmtNum(stats.ftd)} icon="check" tone="green"/>
        <Kpi label="Bloqueados" value={fmtNum(stats.blocked)} icon="block" tone="red"/>
      </div>

      {/* Table */}
      <div className="np-table-wrap">
        <div className="np-table-head">
          <div className="np-table-filters">
            <div style={{ position: "relative", width: 280 }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--np-text-faint)" }}>
                {AI.search({ w: 14, h: 14 })}
              </span>
              <input className="np-input" style={{ paddingLeft: 32 }} placeholder="Buscar nome ou email…" value={q} onChange={e=>setQ(e.target.value)}/>
            </div>
            <select className="np-input" style={{ width: 130 }} value={status} onChange={e=>setStatus(e.target.value)}>
              <option value="">Status</option>
              <option value="active">Ativo</option>
              <option value="blocked">Bloqueado</option>
              <option value="pending">Pendente</option>
            </select>
            <select className="np-input" style={{ width: 130 }} value={roleF} onChange={e=>setRoleF(e.target.value)}>
              <option value="">Função</option>
              <option value="affiliate">Afiliado</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
            <select className="np-input" style={{ width: 130 }} value={tier} onChange={e=>setTier(e.target.value)}>
              <option value="">Tier</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="vip">VIP</option>
            </select>
          </div>
          <div style={{ fontSize: 11.5, color: "var(--np-text-mute)" }}>
            {filtered.length} de {users.length}
          </div>
        </div>

        <div style={{ maxHeight: 600, overflowY: "auto" }}>
          {loading ? (
            <SkeletonRows n={8}/>
          ) : filtered.length === 0 ? (
            <div className="np-empty">
              <div className="np-empty-ic">{AI.users({ w: 24, h: 24 })}</div>
              <h4>Nenhum usuário encontrado</h4>
              <p>Ajuste os filtros ou aguarde novos cadastros.</p>
            </div>
          ) : (
            <table className="np-table">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>País</th>
                  <th>Tier</th>
                  <th>Saldo</th>
                  <th>Vitalício</th>
                  <th>Status</th>
                  <th>Risco</th>
                  <th>Cadastro</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => <UserRow key={u.id} u={u} onClick={() => setActive(u)}/>)}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {active && <CrmDrawer user={active} onClose={() => setActive(null)} onUpdate={(p) => {
        setUsers(list => list.map(u => u.id === active.id ? { ...u, ...p } : u));
        setActive(a => ({ ...a, ...p }));
      }}/>}
    </div>
  );
}

function UserRow({ u, onClick }) {
  const risk = riskFor(u);
  return (
    <tr onClick={onClick}>
      <td>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="np-avatar" style={{ background: avatarBg(u.email || u.id || "x") }}>{initials(u.full_name || u.email)}</div>
          <div style={{ minWidth: 0 }}>
            <div className="np-cell-strong" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {u.full_name || "—"}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--np-text-faint)", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {u.email}
            </div>
          </div>
        </div>
      </td>
      <td className="np-cell-mono">{u.country || "—"}</td>
      <td>
        <span className={"np-pill " + (u.tier === "vip" ? "np-pill-amber" : u.tier === "premium" ? "np-pill-cyan" : "")}>
          {u.tier || "standard"}
        </span>
      </td>
      <td className="np-cell-mono np-cell-strong">{fmtMoney(u.balance)}</td>
      <td className="np-cell-mono" style={{ color: "var(--np-green)" }}>{fmtMoney(u.lifetime_earnings || 0)}</td>
      <td>
        <span className={"np-pill " + (u.status === "blocked" ? "np-pill-red" : u.status === "pending" ? "np-pill-amber" : "np-pill-green")}>
          <span className="np-pill-dot"></span>
          {u.status === "blocked" ? "bloqueado" : u.status === "pending" ? "pendente" : "ativo"}
        </span>
      </td>
      <td>
        <span className={"np-pill " + risk.cls}>{risk.label}</span>
      </td>
      <td className="np-cell-mono" style={{ color: "var(--np-text-mute)" }}>{fmtDateShort(u.created_at)}</td>
      <td>
        <button className="np-icon-btn" onClick={(e) => { e.stopPropagation(); onClick(); }}>
          {AI.chevR({ w: 16, h: 16 })}
        </button>
      </td>
    </tr>
  );
}

function riskFor(u) {
  // Simple heuristic risk score for display
  const bal = Number(u.balance) || 0;
  const life = Number(u.lifetime_earnings) || 0;
  if (u.status === "blocked") return { label: "bloqueado", cls: "np-pill-red" };
  if (bal > 10000 && life < 100) return { label: "alto", cls: "np-pill-red" };
  if (bal > 1000) return { label: "médio", cls: "np-pill-amber" };
  return { label: "baixo", cls: "np-pill-green" };
}

function SkeletonRows({ n = 8 }) {
  return (
    <div style={{ padding: 18 }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--np-border)" }}>
          <div className="np-skel" style={{ width: 32, height: 32, borderRadius: 16 }}></div>
          <div className="np-skel" style={{ flex: 1, height: 14 }}></div>
          <div className="np-skel" style={{ width: 80, height: 14 }}></div>
          <div className="np-skel" style={{ width: 60, height: 14 }}></div>
          <div className="np-skel" style={{ width: 90, height: 14 }}></div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   CRM DRAWER — full user details
   ============================================================ */
function CrmDrawer({ user, onClose, onUpdate }) {
  const [tab, setTab] = aS("overview");
  const [trades, setTrades] = aS([]);
  const [deposits, setDeposits] = aS([]);
  const [payouts, setPayouts] = aS([]);
  const [loading, setLoading] = aS(true);
  const [busy, setBusy] = aS(false);
  const [msg, setMsg] = aS(null);

  aE(() => {
    let mounted = true;
    (async () => {
      try {
        const sb = window.NX?.getSupabase?.();
        if (sb) {
          const [t, d, p] = await Promise.all([
            sb.from("trades").select("*").eq("user_id", user.id).order("closed_at", { ascending: false }).limit(15),
            sb.from("deposits").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(15),
            sb.from("payouts").select("*").eq("affiliate_id", user.id).order("requested_at", { ascending: false }).limit(15),
          ]);
          if (mounted) {
            setTrades(t.data || []);
            setDeposits(d.data || []);
            setPayouts(p.data || []);
          }
        }
      } catch (e) {}
      if (mounted) setLoading(false);
    })();
    return () => { mounted = false; };
  }, [user.id]);

  const flash = (txt) => { setMsg(txt); setTimeout(() => setMsg(null), 2500); };

  const adjustBalance = async () => {
    const v = prompt("Valor a creditar/debitar (ex: 50 ou -25):");
    if (!v) return;
    const reason = prompt("Motivo do ajuste:") || "Ajuste manual";
    setBusy(true);
    try {
      if (window.AdminService) await window.AdminService.adjustBalance(user.id, parseFloat(v), reason);
      onUpdate({ balance: (Number(user.balance) || 0) + parseFloat(v) });
      flash("Saldo ajustado em " + v);
    } catch (e) { alert(e.message); }
    setBusy(false);
  };

  const setStatus = async (newStatus) => {
    const reason = newStatus === "blocked" ? (prompt("Motivo do bloqueio:") || "—") : "—";
    setBusy(true);
    try {
      if (window.AdminService) await window.AdminService.setUserStatus(user.id, newStatus, reason);
      onUpdate({ status: newStatus });
      flash("Status atualizado para " + newStatus);
    } catch (e) { alert(e.message); }
    setBusy(false);
  };

  const totalDeposits = deposits.filter(d => d.status === "approved").reduce((s, d) => s + Number(d.amount), 0);
  const winRate = trades.length ? trades.filter(t => t.status === "won").length / trades.length * 100 : 0;
  const totalProfit = trades.reduce((s, t) => s + (Number(t.profit) || 0), 0);

  return (
    <>
      <div className="np-drawer-back" onClick={onClose}/>
      <aside className="np-drawer" onClick={e => e.stopPropagation()}>
        <div className="np-drawer-head">
          <div className="np-avatar lg" style={{ background: avatarBg(user.email || "x") }}>
            {initials(user.full_name || user.email)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "var(--np-font-display)", fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em" }}>
              {user.full_name || "—"}
            </div>
            <div style={{ fontSize: 12, color: "var(--np-text-mute)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user.email}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <span className={"np-pill " + (user.status === "blocked" ? "np-pill-red" : "np-pill-green")}>
                <span className="np-pill-dot"></span> {user.status || "ativo"}
              </span>
              <span className="np-pill">{user.country || "BR"}</span>
              <span className={"np-pill " + (user.tier === "vip" ? "np-pill-amber" : "np-pill-cyan")}>{user.tier || "standard"}</span>
            </div>
          </div>
          <button className="np-drawer-close" onClick={onClose}>{AI.close({ w: 18, h: 18 })}</button>
        </div>

        {msg && (
          <div style={{ padding: "10px 24px", background: "var(--np-green-soft)", color: "var(--np-green)", fontSize: 13, borderBottom: "1px solid rgba(0,214,143,0.2)" }}>
            ✓ {msg}
          </div>
        )}

        <div style={{ padding: "16px 24px 0", borderBottom: "1px solid var(--np-border)" }}>
          <div className="np-tabs" style={{ marginBottom: -1 }}>
            {[
              ["overview","Visão"],
              ["trades","Operações"],
              ["deposits","Depósitos"],
              ["payouts","Saques"],
              ["activity","Atividade"],
            ].map(([k,l]) => (
              <button key={k} className={"np-tab " + (tab === k ? "active" : "")} onClick={()=>setTab(k)}>{l}</button>
            ))}
          </div>
        </div>

        <div className="np-drawer-body">
          {tab === "overview" && (
            <>
              <div className="np-drawer-section">
                <div className="np-drawer-section-title">Atalhos</div>
                <div className="np-actions-row">
                  <button className="np-act-btn" onClick={adjustBalance} disabled={busy}>
                    <div className="np-act-btn-t">💰 Ajustar saldo</div>
                    <div className="np-act-btn-s">Creditar ou debitar</div>
                  </button>
                  {user.status === "blocked" ? (
                    <button className="np-act-btn" onClick={()=>setStatus("active")} disabled={busy}>
                      <div className="np-act-btn-t" style={{ color: "var(--np-green)" }}>✓ Desbloquear</div>
                      <div className="np-act-btn-s">Restaurar acesso</div>
                    </button>
                  ) : (
                    <button className="np-act-btn" onClick={()=>setStatus("blocked")} disabled={busy}>
                      <div className="np-act-btn-t" style={{ color: "var(--np-red)" }}>⛔ Bloquear</div>
                      <div className="np-act-btn-s">Suspender conta</div>
                    </button>
                  )}
                  <button className="np-act-btn">
                    <div className="np-act-btn-t">📧 Enviar email</div>
                    <div className="np-act-btn-s">Mensagem direta</div>
                  </button>
                  <button className="np-act-btn">
                    <div className="np-act-btn-t">🏷️ Adicionar tag</div>
                    <div className="np-act-btn-s">Marcar perfil</div>
                  </button>
                </div>
              </div>

              <div className="np-drawer-section">
                <div className="np-drawer-section-title">Indicadores</div>
                <div className="np-stat-row">
                  <div className="np-mini">
                    <div className="np-mini-lbl">Saldo atual</div>
                    <div className="np-mini-val">{fmtMoney(user.balance)}</div>
                  </div>
                  <div className="np-mini">
                    <div className="np-mini-lbl">Total depositado</div>
                    <div className="np-mini-val" style={{ color: "var(--np-cyan)" }}>{fmtMoney(totalDeposits)}</div>
                  </div>
                  <div className="np-mini">
                    <div className="np-mini-lbl">Vitalício (afiliado)</div>
                    <div className="np-mini-val" style={{ color: "var(--np-green)" }}>{fmtMoney(user.lifetime_earnings || 0)}</div>
                  </div>
                  <div className="np-mini">
                    <div className="np-mini-lbl">Operações</div>
                    <div className="np-mini-val">{trades.length}</div>
                  </div>
                  <div className="np-mini">
                    <div className="np-mini-lbl">Win rate</div>
                    <div className="np-mini-val" style={{ color: winRate >= 50 ? "var(--np-green)" : "var(--np-red)" }}>
                      {winRate.toFixed(1)}%
                    </div>
                  </div>
                  <div className="np-mini">
                    <div className="np-mini-lbl">P&amp;L total</div>
                    <div className="np-mini-val" style={{ color: totalProfit >= 0 ? "var(--np-green)" : "var(--np-red)" }}>
                      {fmtMoney(totalProfit)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="np-drawer-section">
                <div className="np-drawer-section-title">Perfil</div>
                <InfoRow label="ID" value={user.id} mono/>
                <InfoRow label="Código de afiliado" value={user.affiliate_code} mono/>
                <InfoRow label="Função" value={user.role}/>
                <InfoRow label="Cadastrado em" value={fmtDate(user.created_at)}/>
                <InfoRow label="Última atualização" value={fmtDate(user.updated_at)}/>
                <InfoRow label="Método de pagamento" value={user.payout_method || "Não definido"}/>
              </div>
            </>
          )}

          {tab === "trades" && (
            <MiniTable
              data={trades} loading={loading} emptyLabel="Nenhuma operação"
              cols={[
                { t: "Ativo", r: t => <span className="np-cell-strong">{t.asset}</span> },
                { t: "Direção", r: t => <span className={"np-pill " + (t.direction === "up" ? "np-pill-green" : "np-pill-red")}>
                  {t.direction === "up" ? "↑" : "↓"} {t.direction}
                </span> },
                { t: "Valor", r: t => <span className="np-cell-mono">{fmtMoney(t.amount)}</span> },
                { t: "Resultado", r: t => <span className="np-cell-mono" style={{ color: t.status === "won" ? "var(--np-green)" : "var(--np-red)" }}>
                  {t.status === "won" ? "+" : ""}{fmtMoney(t.profit)}
                </span> },
                { t: "Quando", r: t => <span className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDateShort(t.closed_at)}</span> },
              ]}
            />
          )}

          {tab === "deposits" && (
            <MiniTable
              data={deposits} loading={loading} emptyLabel="Sem depósitos ainda"
              cols={[
                { t: "Valor", r: d => <span className="np-cell-mono np-cell-strong">{fmtMoney(d.amount)}</span> },
                { t: "Método", r: d => d.method || "—" },
                { t: "Status", r: d => <span className={"np-pill " + (d.status === "approved" ? "np-pill-green" : d.status === "rejected" ? "np-pill-red" : "np-pill-amber")}>{d.status}</span> },
                { t: "Comissão", r: d => <span className="np-cell-mono">{fmtMoney(d.commission_paid)}</span> },
                { t: "Data", r: d => <span className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDateShort(d.created_at)}</span> },
              ]}
            />
          )}

          {tab === "payouts" && (
            <MiniTable
              data={payouts} loading={loading} emptyLabel="Sem solicitações de saque"
              cols={[
                { t: "Valor", r: p => <span className="np-cell-mono np-cell-strong">{fmtMoney(p.amount)}</span> },
                { t: "Método", r: p => p.method || "—" },
                { t: "Status", r: p => <span className={"np-pill " + (p.status === "paid" ? "np-pill-green" : p.status === "rejected" ? "np-pill-red" : "np-pill-amber")}>{p.status}</span> },
                { t: "Destino", r: p => <span className="np-cell-mono" style={{ fontSize: 11 }}>{p.destination?.slice(0, 24) || "—"}</span> },
                { t: "Solicitado", r: p => <span className="np-cell-mono" style={{ color: "var(--np-text-faint)" }}>{fmtDateShort(p.requested_at)}</span> },
              ]}
            />
          )}

          {tab === "activity" && (
            <div className="np-drawer-section">
              <div className="np-drawer-section-title">Linha do tempo</div>
              {[
                { ic: "user", t: "Conta criada", s: fmtDate(user.created_at), c: "green" },
                { ic: "wallet", t: "Primeiro depósito", s: deposits[0] ? fmtDate(deposits[0].created_at) : "Pendente", c: "cyan" },
                { ic: "activity", t: trades.length + " operações realizadas", s: trades[0] ? fmtAgo(trades[0].closed_at) : "—", c: "purple" },
                { ic: "globe", t: "Último acesso", s: fmtAgo(user.updated_at), c: "amber" },
              ].map((it, i) => (
                <div key={i} className="np-feed-item">
                  <div className="np-feed-ic" style={{ background: `var(--np-${it.c}-soft)`, color: `var(--np-${it.c})` }}>
                    {AI[it.ic]({ w: 14, h: 14 })}
                  </div>
                  <div className="np-feed-text">
                    <div style={{ fontSize: 13 }}>{it.t}</div>
                    <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>{it.s}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--np-border)", fontSize: 13 }}>
      <span style={{ color: "var(--np-text-mute)" }}>{label}</span>
      <span className={mono ? "np-cell-mono" : ""} style={{ color: "var(--np-text)", textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "60%", fontSize: mono ? 11.5 : 13 }}>
        {value || "—"}
      </span>
    </div>
  );
}

function MiniTable({ data, loading, cols, emptyLabel }) {
  if (loading) return <SkeletonRows n={4}/>;
  if (!data?.length) return (
    <div className="np-empty"><div className="np-empty-ic">{AI.info({ w: 22, h: 22 })}</div><h4>{emptyLabel}</h4></div>
  );
  return (
    <table className="np-table">
      <thead>
        <tr>{cols.map(c => <th key={c.t}>{c.t}</th>)}</tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i}>{cols.map(c => <td key={c.t}>{c.r(row)}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}


window.AdminUsers = AdminUsers;
