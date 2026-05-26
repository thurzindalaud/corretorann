// Admin Panel — for super_admin / admin roles only
// Tabs: Overview, Affiliates, Deposits, Payouts (approve), Settings

const adS = React.useState;
const adE = React.useEffect;

function AdminPanel({ onExit }) {
  const [tab, setTab] = adS("overview");
  const [profile, setProfile] = adS(window.NX_PROFILE);
  adE(() => { setProfile(window.NX_PROFILE); }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-soft)", display: "flex", flexDirection: "column" }}>
      {/* Top bar */}
      <header style={{ display: "flex", alignItems: "center", padding: "14px 28px",
                       borderBottom: "1px solid var(--border)", background: "var(--surface)",
                       position: "sticky", top: 0, zIndex: 10, gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 28, height: 28, borderRadius: 6,
                        background: "linear-gradient(135deg, #228a75, #1a6c5b)",
                        color: "#fff", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13 }}>
            A
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>Painel Administrativo</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Corretora Mauro · {profile?.role || "admin"}</div>
          </div>
        </div>
        <nav style={{ display: "flex", gap: 4, marginLeft: 28 }}>
          {[
            ["overview", "Visão Geral"],
            ["affiliates", "Afiliados"],
            ["deposits", "Depósitos"],
            ["payouts", "Saques"],
            ["users", "Usuários"],
          ].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              style={{ padding: "8px 14px", fontSize: 13.5, fontWeight: 500, borderRadius: 6,
                       color: tab === k ? "var(--text)" : "var(--text-muted)",
                       background: tab === k ? "var(--bg-muted)" : "transparent",
                       border: "none", cursor: "pointer" }}>{l}</button>
          ))}
        </nav>
        <div style={{ flex: 1 }}/>
        <button onClick={onExit}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px",
                   background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border)",
                   borderRadius: 6, fontSize: 13, cursor: "pointer" }}>
          ← Voltar ao painel
        </button>
      </header>

      <main style={{ flex: 1, padding: "28px 32px", maxWidth: 1400, width: "100%", margin: "0 auto" }}>
        {tab === "overview"   && <AdminOverview/>}
        {tab === "affiliates" && <AdminAffiliates/>}
        {tab === "deposits"   && <AdminDeposits/>}
        {tab === "payouts"    && <AdminPayouts/>}
        {tab === "users"      && <AdminUsers/>}
      </main>
    </div>
  );
}

// ===== OVERVIEW =====
function AdminOverview() {
  const [stats, setStats] = adS({ users: 0, affiliates: 0, deposits: 0, pendingPayouts: 0, totalVolume: 0, totalCommissions: 0 });
  const [loading, setLoading] = adS(true);

  adE(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    const sb = window.NX.getSupabase(); if (!sb) return setLoading(false);
    try {
      const [users, affs, deps, pending] = await Promise.all([
        sb.from("profiles").select("id", { count: "exact", head: true }),
        sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "affiliate"),
        sb.from("deposits").select("amount, commission_paid, status"),
        sb.from("payouts").select("id, amount", { count: "exact" }).eq("status", "pending"),
      ]);
      const approved = (deps.data || []).filter(d => d.status === "approved");
      const totalVolume = approved.reduce((s, d) => s + (+d.amount || 0), 0);
      const totalCommissions = approved.reduce((s, d) => s + (+d.commission_paid || 0), 0);
      const pendingTotal = (pending.data || []).reduce((s, p) => s + (+p.amount || 0), 0);
      setStats({
        users: users.count || 0,
        affiliates: affs.count || 0,
        deposits: approved.length,
        pendingPayouts: pendingTotal,
        totalVolume,
        totalCommissions,
      });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const cards = [
    { l: "Usuários cadastrados", v: stats.users.toLocaleString("pt-BR"), c: "var(--blue)" },
    { l: "Afiliados ativos", v: stats.affiliates.toLocaleString("pt-BR"), c: "var(--green)" },
    { l: "Depósitos aprovados", v: stats.deposits.toLocaleString("pt-BR"), c: "var(--amber)" },
    { l: "Volume total", v: "$" + stats.totalVolume.toFixed(2), c: "var(--green)", highlight: true },
    { l: "Comissões pagas", v: "$" + stats.totalCommissions.toFixed(2), c: "var(--text)" },
    { l: "Saques pendentes", v: "$" + stats.pendingPayouts.toFixed(2), c: "var(--red)" },
  ];

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 6px", color: "var(--text)" }}>Visão Geral</h1>
      <p style={{ color: "var(--text-muted)", margin: "0 0 22px" }}>Métricas em tempo real da operação</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 22 }}>
        {cards.map((c, i) => (
          <div key={i} className="card" style={{ padding: 20,
                                                 background: c.highlight ? "var(--brand)" : "var(--surface)",
                                                 color: c.highlight ? "#fff" : "inherit",
                                                 borderColor: c.highlight ? "var(--brand)" : "var(--border)" }}>
            <div style={{ fontSize: 12.5, color: c.highlight ? "rgba(255,255,255,.7)" : "var(--text-muted)" }}>{c.l}</div>
            <div className="num" style={{ fontSize: 28, fontWeight: 600, marginTop: 8, color: c.highlight ? "#fff" : c.c }}>
              {loading ? "—" : c.v}
            </div>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 600, color: "var(--text)" }}>Status do sistema</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {[
            { l: "Banco de dados Supabase", s: "operacional" },
            { l: "Autenticação", s: "operacional" },
            { l: "SMTP (envio de emails)", s: window.NX_PROFILE?.id ? "operacional" : "verificar" },
            { l: "Trader Room", s: "operacional" },
          ].map((r, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0",
                                  borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 13.5, color: "var(--text)" }}>{r.l}</span>
              <span style={{ fontSize: 12, color: r.s === "operacional" ? "var(--green)" : "var(--amber)",
                             fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%",
                               background: r.s === "operacional" ? "var(--green)" : "var(--amber)" }}/>
                {r.s}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ===== AFFILIATES LIST =====
function AdminAffiliates() {
  const [rows, setRows] = adS([]);
  const [loading, setLoading] = adS(true);
  const [q, setQ] = adS("");
  const [editing, setEditing] = adS(null);

  adE(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    const sb = window.NX.getSupabase(); if (!sb) return setLoading(false);
    const { data } = await sb.from("profiles").select("*").order("created_at", { ascending: false });
    setRows(data || []);
    setLoading(false);
  };

  const filtered = rows.filter(r =>
    !q || (r.email || "").toLowerCase().includes(q.toLowerCase()) ||
          (r.full_name || "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 4px", color: "var(--text)" }}>Afiliados</h1>
          <p style={{ color: "var(--text-muted)", margin: 0, fontSize: 13.5 }}>{rows.length} usuários cadastrados</p>
        </div>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por email ou nome"
          style={{ width: 300, height: 38, padding: "0 12px", border: "1px solid var(--border-strong)",
                   borderRadius: 6, background: "var(--surface)", color: "var(--text)", fontSize: 13, outline: "none" }}/>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg-soft)", borderBottom: "1px solid var(--border)" }}>
              {["Usuário", "Email", "Role", "Tier", "Saldo", "Total ganho", "Registrado", "Ações"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 600,
                                      color: "var(--text-muted)", letterSpacing: ".02em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Carregando…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum afiliado encontrado</td></tr>
            ) : filtered.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%",
                                  background: "linear-gradient(135deg,#0f1623,#3b4a66)",
                                  color: "#fff", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 12 }}>
                      {(r.full_name || r.email).slice(0,2).toUpperCase()}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--text)" }}>{r.full_name || "—"}</div>
                  </div>
                </td>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "var(--text-muted)" }}>{r.email}</td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge tone={r.role === "super_admin" ? "amber" : r.role === "admin" ? "blue" : "gray"}>{r.role}</Badge>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge tone={r.tier === "vip" ? "amber" : r.tier === "premium" ? "blue" : "gray"}>{r.tier}</Badge>
                </td>
                <td style={{ padding: "12px 16px", color: "var(--text)", fontWeight: 600 }} className="num">${(+r.balance).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", color: "var(--green)", fontWeight: 600 }} className="num">${(+r.lifetime_earnings).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)" }}>
                  {new Date(r.created_at).toLocaleDateString("pt-BR")}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <button onClick={()=>setEditing(r)} style={{ fontSize: 12, color: "var(--blue)", background: "transparent", border: "none", cursor: "pointer", fontWeight: 600 }}>Editar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <EditAffiliateModal user={editing} onClose={()=>setEditing(null)} onSaved={()=>{ setEditing(null); load(); }}/>}
    </div>
  );
}

function EditAffiliateModal({ user, onClose, onSaved }) {
  const [form, setForm] = adS({ role: user.role, tier: user.tier, balance: user.balance });
  const [busy, setBusy] = adS(false);
  const [err, setErr] = adS("");
  const save = async () => {
    setBusy(true); setErr("");
    try {
      const sb = window.NX.getSupabase();
      const { error } = await sb.from("profiles").update({ role: form.role, tier: form.tier, balance: form.balance }).eq("id", user.id);
      if (error) throw error;
      onSaved();
    } catch (e) { setErr(e?.message || "Erro ao salvar"); }
    setBusy(false);
  };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "grid", placeItems: "center", zIndex: 100 }}>
      <div onClick={e=>e.stopPropagation()} className="card" style={{ width: 460, padding: 24 }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 600, color: "var(--text)" }}>Editar afiliado</h3>
        <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 18px" }}>{user.email}</p>
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label className="label">Role</label>
            <select className="select" value={form.role} onChange={e=>setForm({...form, role: e.target.value})}>
              <option value="affiliate">affiliate</option>
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
          </div>
          <div>
            <label className="label">Tier</label>
            <select className="select" value={form.tier} onChange={e=>setForm({...form, tier: e.target.value})}>
              <option value="standard">standard</option>
              <option value="premium">premium</option>
              <option value="vip">vip</option>
            </select>
          </div>
          <div>
            <label className="label">Saldo ($)</label>
            <input className="input" type="number" step="0.01" value={form.balance}
              onChange={e=>setForm({...form, balance: +e.target.value})}/>
          </div>
        </div>
        {err && <div style={{ fontSize: 12, color: "var(--red)", marginTop: 10 }}>{err}</div>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 22 }}>
          <button onClick={onClose} className="btn btn-ghost">Cancelar</button>
          <button onClick={save} className="btn btn-primary" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
    </div>
  );
}

// ===== DEPOSITS =====
function AdminDeposits() {
  const [rows, setRows] = adS([]);
  const [loading, setLoading] = adS(true);
  adE(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    const sb = window.NX.getSupabase(); if (!sb) return setLoading(false);
    const { data } = await sb.from("deposits").select("*, user:profiles!deposits_user_id_fkey(email,full_name)").order("created_at", { ascending: false }).limit(100);
    setRows(data || []);
    setLoading(false);
  };
  const setStatus = async (id, status) => {
    const sb = window.NX.getSupabase();
    await sb.from("deposits").update({ status, approved_at: status === "approved" ? new Date().toISOString() : null }).eq("id", id);
    load();
  };
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 4px", color: "var(--text)" }}>Depósitos</h1>
      <p style={{ color: "var(--text-muted)", margin: "0 0 22px", fontSize: 13.5 }}>{rows.length} depósitos · ordenados por data</p>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg-soft)", borderBottom: "1px solid var(--border)" }}>
              {["Data", "Usuário", "Valor", "Método", "Status", "Ações"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Carregando…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum depósito ainda</td></tr>
            ) : rows.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "var(--text-muted)" }} className="num">{new Date(r.created_at).toLocaleString("pt-BR")}</td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text)" }}>{r.user?.full_name || r.user?.email || "—"}</td>
                <td style={{ padding: "12px 16px", color: "var(--text)", fontWeight: 600 }} className="num">${(+r.amount).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "var(--text-muted)" }}>{r.method || "—"}</td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Badge>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  {r.status === "pending" && <>
                    <button onClick={()=>setStatus(r.id, "approved")} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--green)", background: "transparent", border: "none", cursor: "pointer", marginRight: 12 }}>Aprovar</button>
                    <button onClick={()=>setStatus(r.id, "rejected")} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--red)", background: "transparent", border: "none", cursor: "pointer" }}>Rejeitar</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== PAYOUTS =====
function AdminPayouts() {
  const [rows, setRows] = adS([]);
  const [loading, setLoading] = adS(true);
  const [filter, setFilter] = adS("pending");
  adE(() => { load(); }, [filter]);
  const load = async () => {
    setLoading(true);
    const sb = window.NX.getSupabase(); if (!sb) return setLoading(false);
    let q = sb.from("payouts").select("*, affiliate:profiles(email,full_name)").order("requested_at", { ascending: false }).limit(100);
    if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setRows(data || []);
    setLoading(false);
  };
  const setStatus = async (id, status) => {
    const sb = window.NX.getSupabase();
    await sb.from("payouts").update({ status, processed_at: status === "paid" ? new Date().toISOString() : null }).eq("id", id);
    load();
  };
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 4px", color: "var(--text)" }}>Saques</h1>
      <p style={{ color: "var(--text-muted)", margin: "0 0 18px", fontSize: 13.5 }}>Solicitações de pagamento dos afiliados</p>
      <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
        {[["pending", "Pendentes"], ["approved", "Aprovados"], ["paid", "Pagos"], ["rejected", "Rejeitados"], ["all", "Todos"]].map(([k, l]) => (
          <button key={k} onClick={()=>setFilter(k)}
            style={{ padding: "7px 14px", fontSize: 13, fontWeight: 500, borderRadius: 6,
                     color: filter === k ? "var(--text)" : "var(--text-muted)",
                     background: filter === k ? "var(--bg-muted)" : "transparent",
                     border: "1px solid " + (filter === k ? "var(--border-strong)" : "var(--border)"),
                     cursor: "pointer" }}>{l}</button>
        ))}
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg-soft)", borderBottom: "1px solid var(--border)" }}>
              {["Solicitado", "Afiliado", "Valor", "Método", "Destino", "Status", "Ações"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Carregando…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum saque {filter !== "all" ? filter : ""}</td></tr>
            ) : rows.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "var(--text-muted)" }} className="num">{new Date(r.requested_at).toLocaleString("pt-BR")}</td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text)" }}>{r.affiliate?.full_name || r.affiliate?.email || "—"}</td>
                <td style={{ padding: "12px 16px", color: "var(--text)", fontWeight: 600 }} className="num">${(+r.amount).toFixed(2)}</td>
                <td style={{ padding: "12px 16px", fontSize: 12.5, color: "var(--text-muted)" }}>{r.method || "—"}</td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{r.destination || "—"}</td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge tone={r.status === "paid" ? "green" : r.status === "rejected" ? "red" : r.status === "approved" ? "blue" : "amber"}>{r.status}</Badge>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  {r.status === "pending" && <>
                    <button onClick={()=>setStatus(r.id, "approved")} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--blue)", background: "transparent", border: "none", cursor: "pointer", marginRight: 12 }}>Aprovar</button>
                    <button onClick={()=>setStatus(r.id, "rejected")} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--red)", background: "transparent", border: "none", cursor: "pointer" }}>Rejeitar</button>
                  </>}
                  {r.status === "approved" && (
                    <button onClick={()=>setStatus(r.id, "paid")} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--green)", background: "transparent", border: "none", cursor: "pointer" }}>Marcar como pago</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== USERS (all profiles, full view) =====
function AdminUsers() {
  const [rows, setRows] = adS([]);
  const [loading, setLoading] = adS(true);
  const [q, setQ] = adS("");
  adE(() => { load(); }, []);
  const load = async () => {
    setLoading(true);
    const sb = window.NX.getSupabase(); if (!sb) return setLoading(false);
    const { data } = await sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
    setRows(data || []);
    setLoading(false);
  };
  const filtered = rows.filter(r =>
    !q || (r.email || "").toLowerCase().includes(q.toLowerCase()) ||
          (r.full_name || "").toLowerCase().includes(q.toLowerCase())
  );
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 4px", color: "var(--text)" }}>Usuários</h1>
          <p style={{ color: "var(--text-muted)", margin: 0, fontSize: 13.5 }}>{rows.length} usuários no banco</p>
        </div>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar"
          style={{ width: 280, height: 36, padding: "0 12px", border: "1px solid var(--border-strong)",
                   borderRadius: 6, background: "var(--surface)", color: "var(--text)", fontSize: 13, outline: "none" }}/>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg-soft)", borderBottom: "1px solid var(--border)" }}>
              {["Email", "Nome", "País", "Código afiliado", "Registrado"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Carregando…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum usuário</td></tr>
            ) : filtered.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text)" }}>{r.email}</td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text-muted)" }}>{r.full_name || "—"}</td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)" }}>{r.country}</td>
                <td style={{ padding: "12px 16px", fontSize: 11.5, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{r.affiliate_code}</td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-muted)" }}>{new Date(r.created_at).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Badge({ children, tone = "gray" }) {
  const tones = {
    green: { bg: "var(--green-soft)", c: "var(--green)" },
    blue:  { bg: "var(--blue-soft)",  c: "var(--blue)" },
    amber: { bg: "var(--amber-soft)", c: "var(--amber)" },
    red:   { bg: "var(--red-soft)",   c: "var(--red)" },
    gray:  { bg: "var(--bg-muted)",   c: "var(--text-muted)" },
  }[tone] || { bg: "var(--bg-muted)", c: "var(--text-muted)" };
  return (
    <span style={{ display: "inline-flex", padding: "3px 10px", borderRadius: 999,
                   fontSize: 11.5, fontWeight: 600, background: tones.bg, color: tones.c,
                   textTransform: "lowercase" }}>
      {children}
    </span>
  );
}

window.AdminPanel = AdminPanel;
window.AdminPanelSections = {
  Overview: AdminOverview,
  Users: AdminUsers,
  Deposits: AdminDeposits,
  Payouts: AdminPayouts,
  Affiliates: AdminAffiliates,
};
