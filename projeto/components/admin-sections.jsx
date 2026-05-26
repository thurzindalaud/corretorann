// components/admin-sections.jsx
// New admin sections: Operations, KYC, Broadcast, Settings, Audit Logs.
// All consume window.AdminService (loaded from services/admin-service.js).

const sS = React.useState;
const sE = React.useEffect;
const sM = React.useMemo;

// --------- Shared helpers ---------
function fmtTime(ts) { return ts ? new Date(ts).toLocaleString("pt-BR") : "—"; }
function Pill({ children, tone = "gray" }) {
  const m = {
    green: { bg: "var(--green-soft)", c: "var(--green)" },
    blue:  { bg: "var(--blue-soft)",  c: "var(--blue)" },
    amber: { bg: "var(--amber-soft)", c: "var(--amber)" },
    red:   { bg: "var(--red-soft)",   c: "var(--red)" },
    gray:  { bg: "var(--bg-muted)",   c: "var(--text-muted)" },
  }[tone] || { bg: "var(--bg-muted)", c: "var(--text-muted)" };
  return <span style={{ display: "inline-flex", padding: "2px 9px", borderRadius: 999,
                        fontSize: 11, fontWeight: 600, background: m.bg, color: m.c }}>{children}</span>;
}
function Toast({ msg, tone = "ok", onDone }) {
  sE(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, padding: "10px 16px",
                  background: tone === "ok" ? "var(--green)" : "var(--red)", color: "#fff",
                  borderRadius: 8, fontSize: 13, fontWeight: 600, zIndex: 200,
                  boxShadow: "0 8px 24px rgba(0,0,0,.3)" }}>
      {msg}
    </div>
  );
}
function SkRow({ cols = 6 }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols},1fr)`, gap: 10, padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
      {Array.from({length: cols}).map((_,i) => <div key={i} style={{ height: 14, background: "var(--bg-muted)", borderRadius: 4 }}/>)}
    </div>
  );
}
function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18, gap: 16 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 4px", color: "var(--text)" }}>{title}</h1>
        {subtitle && <p style={{ color: "var(--text-muted)", margin: 0, fontSize: 13.5 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// =====================================================================
// OPERATIONS — realtime trades + house P&L
// =====================================================================
function AdminOperations() {
  const [rows, setRows] = sS(null);
  const [filter, setFilter] = sS("all"); // all | won | lost
  const [err, setErr] = sS(null);

  const load = async () => {
    try {
      const data = await window.AdminService.fetchTrades({ limit: 200 });
      setRows(data);
    } catch (e) { setErr(e?.message || "Erro"); }
  };
  sE(() => {
    load();
    const unsub = window.AdminService?.subscribe?.("trades", load);
    const id = setInterval(load, 30000); // poll backup every 30s
    return () => { unsub && unsub(); clearInterval(id); };
  }, []);

  const filtered = (rows || []).filter(r => filter === "all" ? true : r.status === filter);
  const housePnl = (rows || []).reduce((s,t) => {
    if (t.status === "lost") return s + +t.amount;
    if (t.status === "won")  return s - +(t.profit || 0);
    return s;
  }, 0);
  const totalVol = (rows || []).reduce((s,t) => s + +t.amount, 0);

  return (
    <div>
      <PageHeader title="Operações" subtitle="Trades fechados — atualizados em tempo real"/>
      {err && <div className="card" style={{ padding: 12, marginBottom: 14, background: "var(--red-soft)", color: "var(--red)", fontSize: 13 }}>{err}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 18 }}>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Volume total</div>
          <div className="num" style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>${totalVol.toFixed(2)}</div>
        </div>
        <div className="card" style={{ padding: 18, background: housePnl >= 0 ? "var(--green-soft)" : "var(--red-soft)" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Lucro da casa</div>
          <div className="num" style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: housePnl >= 0 ? "var(--green)" : "var(--red)" }}>
            {housePnl >= 0 ? "+" : ""}${housePnl.toFixed(2)}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Total de operações</div>
          <div className="num" style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>{rows?.length ?? "—"}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {[["all","Todas"],["won","Ganhas"],["lost","Perdidas"]].map(([k,l]) => (
          <button key={k} onClick={()=>setFilter(k)}
            style={{ padding: "6px 14px", fontSize: 12.5, fontWeight: 500, borderRadius: 6,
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
              {["Quando","Usuário","Ativo","Dir","Valor","Entrada","Fech.","Resultado"].map(h =>
                <th key={h} style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows === null ? Array.from({length: 6}).map((_,i) => <tr key={i}><td colSpan={8} style={{ padding: 0 }}><SkRow cols={8}/></td></tr>)
             : filtered.length === 0 ? <tr><td colSpan={8} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Sem operações</td></tr>
             : filtered.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px", fontSize: 12, color: "var(--text-muted)" }} className="num">{fmtTime(r.closed_at)}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5 }}>{r.user?.full_name || r.user?.email || "—"}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5, fontWeight: 500 }}>{r.asset}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5, color: r.direction === "up" ? "var(--green)" : "var(--red)", fontWeight: 600 }}>{r.direction === "up" ? "▲" : "▼"}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5 }} className="num">${(+r.amount).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", fontSize: 11.5, color: "var(--text-muted)" }} className="num">{(+r.entry_price).toFixed(5)}</td>
                <td style={{ padding: "11px 14px", fontSize: 11.5, color: "var(--text-muted)" }} className="num">{(+r.close_price).toFixed(5)}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5, fontWeight: 700, color: r.status === "won" ? "var(--green)" : "var(--red)" }} className="num">
                  {r.status === "won" ? "+" : ""}{(+r.profit).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =====================================================================
// KYC — review submitted documents
// =====================================================================
function AdminKyc() {
  const [rows, setRows] = sS(null);
  const [filter, setFilter] = sS("pending");
  const [toast, setToast] = sS(null);

  const load = async () => {
    const data = await window.AdminService.fetchKyc({ status: filter });
    setRows(data);
  };
  sE(() => { load(); }, [filter]);

  const review = async (id, status) => {
    const reason = status === "rejected" ? (prompt("Motivo da rejeição (opcional):") || "") : "";
    try {
      await window.AdminService.reviewKyc(id, status, reason);
      setToast({ msg: status === "approved" ? "Aprovado" : "Rejeitado", tone: "ok" });
      load();
    } catch (e) { setToast({ msg: e?.message || "Erro", tone: "err" }); }
  };

  return (
    <div>
      <PageHeader title="Verificação KYC" subtitle="Aprovar documentos enviados pelos usuários"/>
      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {[["pending","Pendentes"],["approved","Aprovados"],["rejected","Rejeitados"]].map(([k,l]) => (
          <button key={k} onClick={()=>setFilter(k)}
            style={{ padding: "6px 14px", fontSize: 12.5, fontWeight: 500, borderRadius: 6,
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
              {["Enviado","Usuário","Documento","Status","Ações"].map(h =>
                <th key={h} style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows === null ? Array.from({length: 4}).map((_,i) => <tr key={i}><td colSpan={5}><SkRow cols={5}/></td></tr>)
             : rows.length === 0 ? <tr><td colSpan={5} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum documento {filter === "pending" ? "pendente" : filter === "approved" ? "aprovado" : "rejeitado"}</td></tr>
             : rows.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px", fontSize: 12, color: "var(--text-muted)" }} className="num">{fmtTime(r.created_at)}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5 }}>{r.user?.full_name || r.user?.email || "—"}</td>
                <td style={{ padding: "11px 14px", fontSize: 12.5 }}>{r.document_type}{r.document_url && <a href={r.document_url} target="_blank" rel="noopener" style={{ marginLeft: 8, fontSize: 11, color: "var(--blue)" }}>ver →</a>}</td>
                <td style={{ padding: "11px 14px" }}><Pill tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Pill></td>
                <td style={{ padding: "11px 14px" }}>
                  {r.status === "pending" && (<>
                    <button onClick={()=>review(r.id, "approved")} style={{ fontSize: 11.5, color: "var(--green)", fontWeight: 600, background: "transparent", border: "none", cursor: "pointer", marginRight: 10 }}>Aprovar</button>
                    <button onClick={()=>review(r.id, "rejected")} style={{ fontSize: 11.5, color: "var(--red)", fontWeight: 600, background: "transparent", border: "none", cursor: "pointer" }}>Rejeitar</button>
                  </>)}
                  {r.status !== "pending" && r.reviewed_at && <span style={{ fontSize: 11, color: "var(--text-muted)" }}>por {r.reviewed_by ? "admin" : "—"} · {fmtTime(r.reviewed_at)}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {toast && <Toast {...toast} onDone={()=>setToast(null)}/>}
    </div>
  );
}

// =====================================================================
// BROADCAST — send notification to many users
// =====================================================================
function AdminBroadcast() {
  const [title, setTitle] = sS("");
  const [body, setBody] = sS("");
  const [audience, setAudience] = sS("all");
  const [busy, setBusy] = sS(false);
  const [history, setHistory] = sS(null);
  const [toast, setToast] = sS(null);

  const load = async () => setHistory(await window.AdminService.fetchBroadcasts(30));
  sE(() => { load(); }, []);

  const send = async () => {
    if (!title.trim() || !body.trim()) { setToast({ msg: "Preencha título e mensagem", tone: "err" }); return; }
    if (!confirm(`Enviar para "${audience}"? Esta ação não pode ser desfeita.`)) return;
    setBusy(true);
    try {
      await window.AdminService.sendBroadcast({ title, body, audience });
      setTitle(""); setBody("");
      setToast({ msg: "Notificação enviada", tone: "ok" });
      load();
    } catch (e) { setToast({ msg: e?.message || "Erro", tone: "err" }); }
    setBusy(false);
  };

  return (
    <div>
      <PageHeader title="Notificações em massa" subtitle="Mensagem entregue como notificação interna a todos do público selecionado"/>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18 }}>
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "var(--text)" }}>Compor</h3>
          <label className="label">Público</label>
          <select className="select" value={audience} onChange={e=>setAudience(e.target.value)} style={{ marginBottom: 14 }}>
            <option value="all">Todos usuários</option>
            <option value="affiliates">Apenas afiliados</option>
            <option value="vip">Apenas VIPs</option>
          </select>
          <label className="label">Título</label>
          <input className="input" value={title} onChange={e=>setTitle(e.target.value)} maxLength={80} placeholder="Promoção de boas-vindas" style={{ marginBottom: 14 }}/>
          <label className="label">Mensagem</label>
          <textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={500} rows={5}
            placeholder="Texto que será exibido no painel de notificações dos usuários"
            style={{ width: "100%", padding: "10px 12px", border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 13, background: "var(--surface)", color: "var(--text)", resize: "vertical", fontFamily: "inherit" }}/>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{body.length}/500</div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
            <button onClick={send} disabled={busy} className="btn btn-primary">
              {busy ? "Enviando…" : "Enviar agora"}
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "var(--text)" }}>Histórico</h3>
          {history === null ? Array.from({length: 3}).map((_,i) => <SkRow key={i} cols={1}/>)
           : history.length === 0 ? <div style={{ padding: 20, textAlign: "center", color: "var(--text-muted)", fontSize: 12 }}>Sem broadcasts</div>
           : history.map(b => (
            <div key={b.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{b.title}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2, lineHeight: 1.4 }}>{b.body}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                <Pill tone="blue">{b.audience}</Pill>
                <span style={{ fontSize: 10.5, color: "var(--text-subtle)" }}>{fmtTime(b.sent_at)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {toast && <Toast {...toast} onDone={()=>setToast(null)}/>}
    </div>
  );
}

// =====================================================================
// SETTINGS — platform key/value config
// =====================================================================
function AdminSettings() {
  const [settings, setSettings] = sS(null);
  const [edits, setEdits] = sS({});
  const [saving, setSaving] = sS({});
  const [toast, setToast] = sS(null);

  const load = async () => {
    const s = await window.AdminService.fetchSettings();
    setSettings(s);
    setEdits({});
  };
  sE(() => { load(); }, []);

  const save = async (key) => {
    const raw = edits[key];
    let value;
    try { value = JSON.parse(raw); } catch { value = raw; }
    setSaving(s => ({ ...s, [key]: true }));
    try {
      await window.AdminService.setSetting(key, value);
      setToast({ msg: `${key} atualizado`, tone: "ok" });
      load();
    } catch (e) { setToast({ msg: e?.message || "Erro", tone: "err" }); }
    setSaving(s => ({ ...s, [key]: false }));
  };

  const items = settings ? Object.values(settings) : [];

  return (
    <div>
      <PageHeader title="Configurações da plataforma" subtitle="Valores aplicados em toda a corretora. Alterações são auditadas."/>
      {settings === null ? <div className="card" style={{ padding: 20 }}>{Array.from({length: 4}).map((_,i) => <SkRow key={i} cols={3}/>)}</div>
       : items.length === 0 ? <div className="card" style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhuma configuração</div>
       : <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {items.map(s => {
          const current = JSON.stringify(s.value);
          const edited = (edits[s.key] !== undefined) ? edits[s.key] : current;
          const dirty = edited !== current;
          return (
            <div key={s.key} style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)",
                                      display: "grid", gridTemplateColumns: "240px 1fr auto", gap: 14, alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }} className="num">{s.key}</div>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 3 }}>{s.description}</div>
              </div>
              <input className="input" value={edited} onChange={e => setEdits(p => ({ ...p, [s.key]: e.target.value }))}
                style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}/>
              <button onClick={()=>save(s.key)} disabled={!dirty || saving[s.key]}
                style={{ padding: "8px 14px", fontSize: 12, fontWeight: 600, borderRadius: 6,
                         background: dirty ? "var(--brand)" : "var(--bg-muted)",
                         color: dirty ? "var(--brand-fg)" : "var(--text-muted)",
                         border: "none", cursor: dirty ? "pointer" : "not-allowed", whiteSpace: "nowrap" }}>
                {saving[s.key] ? "…" : "Salvar"}
              </button>
            </div>
          );
        })}
      </div>}
      {toast && <Toast {...toast} onDone={()=>setToast(null)}/>}
    </div>
  );
}

// =====================================================================
// LOGS — audit trail
// =====================================================================
function AdminLogs() {
  const [rows, setRows] = sS(null);
  const [filter, setFilter] = sS("");

  const load = async () => setRows(await window.AdminService.fetchLogs({ action: filter || undefined, limit: 200 }));
  sE(() => { load(); }, [filter]);

  const ACTIONS = ["", "adjust_balance", "set_user_status", "set_user_tags", "broadcast", "set_setting", "review_kyc"];

  return (
    <div>
      <PageHeader title="Logs de auditoria"
        subtitle="Toda ação administrativa registrada com diff e timestamp"
        action={
          <select className="select" value={filter} onChange={e => setFilter(e.target.value)} style={{ width: 220 }}>
            {ACTIONS.map(a => <option key={a} value={a}>{a || "Todas ações"}</option>)}
          </select>
        }/>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg-soft)", borderBottom: "1px solid var(--border)" }}>
              {["Quando","Admin","Ação","Alvo","Diff"].map(h =>
                <th key={h} style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)" }}>{h}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows === null ? Array.from({length: 6}).map((_,i) => <tr key={i}><td colSpan={5}><SkRow cols={5}/></td></tr>)
             : rows.length === 0 ? <tr><td colSpan={5} style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>Nenhum log</td></tr>
             : rows.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--border)", verticalAlign: "top" }}>
                <td style={{ padding: "11px 14px", fontSize: 11.5, color: "var(--text-muted)" }} className="num">{fmtTime(r.created_at)}</td>
                <td style={{ padding: "11px 14px", fontSize: 12 }}>{r.actor_email || "—"}</td>
                <td style={{ padding: "11px 14px" }}><Pill tone="blue">{r.action}</Pill></td>
                <td style={{ padding: "11px 14px", fontSize: 11.5, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  {r.target_type ? `${r.target_type}:${(r.target_id || "").slice(0, 12)}` : "—"}
                </td>
                <td style={{ padding: "11px 14px", fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)", maxWidth: 380, wordBreak: "break-all" }}>
                  {r.diff ? JSON.stringify(r.diff) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Register on the existing AdminPanelSections registry consumed by admin-shell.jsx
window.AdminPanelSections = Object.assign(window.AdminPanelSections || {}, {
  Operations: AdminOperations,
  Kyc:        AdminKyc,
  Broadcast:  AdminBroadcast,
  Settings:   AdminSettings,
  Logs:       AdminLogs,
});
