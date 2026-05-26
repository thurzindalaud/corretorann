// Affiliate portal — sections (all wired to AffiliateService / Supabase).
const { useState: uS, useEffect: uE, useRef: uR } = React;
const { KpiCard, ChartArea, Select, DataTable, Badge, QR, LinkCard, VipCard,
        fmtMoney, fmtNum, affLink, useCopy, KpiSkeleton, TableSkeleton, MiniStat } = window.AffShared;
const SVC = () => window.AffiliateService;

/* ---------- shared bits ---------- */
function PageHead({ title, sub, right }) {
  return (
    <div className="aff-section-head">
      <div>
        <h1 className="aff-page-title">{title}</h1>
        {sub && <p className="aff-page-sub" style={{ margin: 0 }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}
function Empty({ icon, children }) {
  return <div className="aff-empty"><div className="aff-empty-ic">{icon}</div>{children}</div>;
}
function Toast({ msg, tone = "green" }) {
  if (!msg) return null;
  return <div className={"aff-badge " + tone} style={{ padding: "8px 14px", borderRadius: 9 }}><I.Check size={14}/> {msg}</div>;
}
const REF_STATUS = {
  registered: ["gray", "Registrado"], ftd: ["cyan", "1º depósito"],
  active: ["green", "Ativo"], inactive: ["gray", "Inativo"], blocked: ["red", "Bloqueado"],
};
const PAY_STATUS = {
  pending: ["amber", "Em análise"], approved: ["cyan", "Aprovado"],
  paid: ["green", "Pago"], rejected: ["red", "Rejeitado"],
};

/* ====================== INDICADOS (stats.users) ====================== */
function StatsByUsers() {
  const [rows, setRows] = uS(null);
  uE(() => {
    let alive = true;
    const load = () => SVC()?.fetchReferrals({ limit: 200 }).then(r => { if (alive) setRows(r || []); });
    load();
    const unsub = SVC()?.subscribe?.((k) => { if (["referrals", "deposits"].includes(k)) load(); });
    return () => { alive = false; unsub && unsub(); };
  }, []);

  const loading = rows === null;
  const list = rows || [];
  const active = list.filter(r => r.status === "active" || r.status === "ftd").length;
  const commission = list.reduce((s, r) => s + (+r.lifetime_commission || 0), 0);

  return (
    <div className="aff-page">
      <PageHead title="Indicados" sub="Desempenho individual de cada usuário que você indicou."/>
      <div className="aff-kpis c3">
        {loading ? [0,1,2].map(i => <KpiSkeleton key={i}/>) : <>
          <KpiCard label="Total de indicados" value={fmtNum(list.length)} icon={<I.Users size={16}/>}/>
          <KpiCard label="Ativos / depositantes" value={fmtNum(active)} icon={<I.Zap size={16}/>}/>
          <KpiCard label="Comissão gerada" value={fmtMoney(commission)} icon={<I.DollarSign size={16}/>} glow/>
        </>}
      </div>
      <div className="card" style={{ padding: 22 }}>
        {loading ? <TableSkeleton rows={6}/> : list.length === 0 ? (
          <Empty icon={<I.Users size={22}/>}>Nenhum indicado ainda. Divulgue seu link de afiliado para começar.</Empty>
        ) : (
          <DataTable
            columns={[
              { key: "user", label: "Usuário", render: r => (
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="aff-avatar" style={{ width: 32, height: 32, fontSize: 12 }}>{(r.profile?.full_name || r.profile?.email || "U").slice(0,2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.profile?.full_name || "—"}</div>
                    <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>{r.profile?.email || "—"}</div>
                  </div>
                </div>
              )},
              { key: "country", label: "País", render: r => <Badge tone="gray">{r.profile?.country || "—"}</Badge> },
              { key: "status", label: "Status", render: r => { const s = REF_STATUS[r.status] || ["gray", r.status]; return <Badge tone={s[0]}>{s[1]}</Badge>; } },
              { key: "total_deposits", label: "Depósitos", align: "right", render: r => <span className="num">{fmtMoney(r.total_deposits)}</span> },
              { key: "lifetime_commission", label: "Sua comissão", align: "right", render: r => <span className="num" style={{ color: "var(--green)", fontWeight: 600 }}>{fmtMoney(r.lifetime_commission)}</span> },
              { key: "created_at", label: "Cadastro", align: "right", render: r => <span style={{ color: "var(--text-muted)" }}>{new Date(r.created_at).toLocaleDateString("pt-BR")}</span> },
            ]}
            rows={list}
          />
        )}
      </div>
    </div>
  );
}

/* ====================== LINKS & MATERIAIS (offers) ====================== */
const TIER_INFO = [
  { label: "Standard", pct: "30%", tone: "gray", note: "Nível inicial" },
  { label: "Premium", pct: "40%", tone: "cyan", note: "$1.000 em comissão vitalícia" },
  { label: "VIP", pct: "50%", tone: "amber", note: "$10.000 em comissão vitalícia" },
];
function Offers({ profile }) {
  const [campaign, setCampaign] = uS("");
  const base = affLink(profile);
  const link = campaign ? `${base}&src=${encodeURIComponent(campaign.trim().replace(/\s+/g, "_"))}` : base;
  const [copied, copy] = useCopy();
  const htmlSnippet = `<a href="${link}" target="_blank" rel="noopener">Aprenda análise de mercado na Ferox — ambiente de simulação</a>`;
  const [cHtml, copyHtml] = useCopy();

  return (
    <div className="aff-page">
      <PageHead title="Links & Materiais" sub="Gere links rastreáveis com a sua tag e copie materiais prontos para divulgar."/>
      <LinkCard profile={profile}/>

      <div className="aff-grid-2" style={{ marginBottom: 22 }}>
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Link de campanha</h3>
          <p className="aff-muted" style={{ margin: "0 0 14px", fontSize: 13.5 }}>Adicione uma origem (ex.: <span className="aff-mono">instagram</span>) para separar o tráfego no relatório.</p>
          <label className="label">Origem / campanha</label>
          <input className="input" placeholder="instagram, youtube, telegram…" value={campaign} onChange={e => setCampaign(e.target.value)}/>
          <div className="aff-link-input" style={{ marginTop: 14, height: "auto", padding: "12px 14px", whiteSpace: "normal", wordBreak: "break-all" }}>{link}</div>
          <button className="btn btn-primary" style={{ marginTop: 12, width: "100%", height: 42 }} onClick={() => copy(link)}>
            {copied ? <><I.Check size={15}/> Copiado</> : <><I.Copy size={15}/> Copiar link de campanha</>}
          </button>
        </div>

        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Material pronto (HTML)</h3>
          <p className="aff-muted" style={{ margin: "0 0 14px", fontSize: 13.5 }}>Cole no seu site ou blog. O link já vem com a sua tag de afiliado.</p>
          <div className="aff-link-input aff-mono" style={{ height: "auto", padding: "12px 14px", whiteSpace: "normal", wordBreak: "break-all", color: "var(--text-muted)", fontSize: 12 }}>{htmlSnippet}</div>
          <button className="btn btn-outline" style={{ marginTop: 12, width: "100%", height: 42 }} onClick={() => copyHtml(htmlSnippet)}>
            {cHtml ? <><I.Check size={15}/> Copiado</> : <><I.Code size={15}/> Copiar código HTML</>}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Comissão por nível (RevShare)</h3>
        <p className="aff-muted" style={{ margin: "0 0 18px", fontSize: 13.5 }}>Você ganha uma porcentagem vitalícia de cada depósito dos seus indicados. Quanto mais volume, maior o nível.</p>
        <div className="aff-kpis c3" style={{ marginBottom: 0 }}>
          {TIER_INFO.map((t, i) => (
            <div key={i} className="aff-kpi" style={{ borderColor: profile?.tier === t.label.toLowerCase() ? "rgba(0,214,143,0.4)" : "var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <Badge tone={t.tone}><I.Star size={12}/> {t.label}</Badge>
                {profile?.tier === t.label.toLowerCase() && <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 700 }}>SEU NÍVEL</span>}
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, color: "var(--text)" }}>{t.pct}</div>
              <div style={{ fontSize: 12.5, color: "var(--text-subtle)", marginTop: 4 }}>{t.note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ====================== SAQUES & PAGAMENTOS (payments) ====================== */
function Payments({ profile }) {
  const [payouts, setPayouts] = uS(null);
  const [showModal, setShowModal] = uS(false);

  const load = () => SVC()?.fetchPayouts().then(p => setPayouts(p || []));
  uE(() => {
    load();
    const unsub = SVC()?.subscribe?.((k) => { if (k === "payouts" || k === "profile") load(); });
    return () => { unsub && unsub(); };
  }, []);

  const loading = payouts === null;
  const list = payouts || [];
  const pending = list.filter(p => p.status === "pending").reduce((s, p) => s + +p.amount, 0);
  const paid = list.filter(p => p.status === "paid").reduce((s, p) => s + +p.amount, 0);
  const balance = +profile?.balance || 0;

  return (
    <div className="aff-page">
      <PageHead title="Saques & Pagamentos" sub="Solicite saques e acompanhe seu histórico." right={
        <button className="btn btn-primary" style={{ height: 42 }} disabled={balance <= 0} onClick={() => setShowModal(true)}>
          <I.Wallet size={15}/> Solicitar saque
        </button>
      }/>
      <div className="aff-kpis c4">
        <KpiCard label="Saldo disponível" value={fmtMoney(balance)} icon={<I.Wallet size={16}/>} glow/>
        <KpiCard label="Comissão vitalícia" value={fmtMoney(profile?.lifetime_earnings)} icon={<I.DollarSign size={16}/>}/>
        <KpiCard label="Saques pendentes" value={fmtMoney(pending)} icon={<I.Clock size={16}/>}/>
        <KpiCard label="Total sacado" value={fmtMoney(paid)} icon={<I.Check size={16}/>}/>
      </div>
      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 16 }}>Histórico de saques</h3>
        {loading ? <TableSkeleton rows={5}/> : list.length === 0 ? (
          <Empty icon={<I.Wallet size={22}/>}>Nenhum saque ainda. Quando tiver saldo, solicite seu primeiro pagamento.</Empty>
        ) : (
          <DataTable
            columns={[
              { key: "requested_at", label: "Data", render: r => new Date(r.requested_at).toLocaleDateString("pt-BR") },
              { key: "amount", label: "Valor", align: "right", render: r => <span className="num" style={{ fontWeight: 600 }}>{fmtMoney(r.amount)}</span> },
              { key: "method", label: "Método", render: r => r.method || "—" },
              { key: "destination", label: "Destino", render: r => <span className="aff-mono" style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{r.destination || "—"}</span> },
              { key: "status", label: "Status", align: "right", render: r => { const s = PAY_STATUS[r.status] || ["gray", r.status]; return <Badge tone={s[0]}>{s[1]}</Badge>; } },
            ]}
            rows={list}
          />
        )}
      </div>
      {showModal && <WithdrawModal balance={balance} profile={profile} onClose={() => setShowModal(false)} onDone={() => { setShowModal(false); load(); }}/>}
    </div>
  );
}

function WithdrawModal({ balance, profile, onClose, onDone }) {
  const [amount, setAmount] = uS("");
  const [method, setMethod] = uS(profile?.payout_method || "Pix");
  const [destination, setDestination] = uS(profile?.payout_address || "");
  const [busy, setBusy] = uS(false);
  const [err, setErr] = uS(null);
  const amt = parseFloat(amount) || 0;
  const invalid = amt <= 0 || amt > balance || !destination.trim();

  const submit = async () => {
    if (invalid) return;
    setBusy(true); setErr(null);
    try {
      await SVC().requestPayout({ amount: amt, method, destination: destination.trim() });
      onDone();
    } catch (e) { setErr(e?.message || "Erro ao solicitar saque"); setBusy(false); }
  };

  return (
    <div className="aff-modal-overlay" onClick={onClose}>
      <div className="aff-modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h3>Solicitar saque</h3>
          <button className="aff-icon-btn" onClick={onClose}><I.X size={18}/></button>
        </div>
        <div style={{ background: "var(--green-soft)", border: "1px solid rgba(0,214,143,0.25)", borderRadius: 10, padding: "12px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Saldo disponível</span>
          <span className="num" style={{ fontSize: 18, fontWeight: 700, color: "var(--green)" }}>{fmtMoney(balance)}</span>
        </div>
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label className="label">Valor (USD)</label>
            <input className="input" type="number" min="0" max={balance} placeholder="0,00" value={amount} onChange={e => setAmount(e.target.value)}/>
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              {[0.25, 0.5, 1].map(f => <button key={f} className="btn btn-outline" style={{ height: 30, fontSize: 12, flex: 1 }} onClick={() => setAmount((balance * f).toFixed(2))}>{f === 1 ? "Tudo" : (f * 100) + "%"}</button>)}
            </div>
          </div>
          <div><label className="label">Método</label><Select value={method} onChange={setMethod} options={["Pix", "USDT TRC20", "USDT ERC20", "Transferência bancária"]}/></div>
          <div><label className="label">Destino (chave Pix / carteira / conta)</label><input className="input" placeholder="chave, endereço ou conta" value={destination} onChange={e => setDestination(e.target.value)}/></div>
        </div>
        {amt > balance && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 10 }}>Valor acima do saldo disponível.</div>}
        {err && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 10 }}>{err}</div>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={invalid || busy} onClick={submit}>{busy ? "Enviando…" : "Confirmar saque"}</button>
        </div>
      </div>
    </div>
  );
}

/* ====================== SUB-AFILIADOS (subaff) ====================== */
function SubAffiliates({ profile }) {
  return (
    <div className="aff-page">
      <PageHead title="Sub-afiliados" sub="Convide outros afiliados e ganhe um percentual sobre o que eles geram."/>
      <LinkCard profile={profile} sub
        title="Seu link de convite para afiliados"
        desc="Quem se cadastrar por este link entra como seu sub-afiliado. Você passa a receber uma comissão extra sobre a produção dele."/>
      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Como funciona</h3>
        <div style={{ display: "grid", gap: 14 }}>
          {[
            ["1", "Compartilhe o link de convite", "Envie para criadores, traders e media buyers que queiram virar afiliados."],
            ["2", "Eles se cadastram e divulgam", "Cada novo afiliado entra vinculado a você automaticamente."],
            ["3", "Você ganha sobre a produção deles", "Uma comissão extra é creditada no seu saldo conforme a configuração do programa."],
          ].map(([n, t, d]) => (
            <div key={n} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center", background: "var(--green-soft)", color: "var(--green)", fontFamily: "var(--font-display)", fontWeight: 700 }}>{n}</div>
              <div><div style={{ fontWeight: 600, fontSize: 14 }}>{t}</div><div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>{d}</div></div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, fontSize: 12.5, color: "var(--text-subtle)", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
          O percentual de sub-afiliado é definido pela administração do programa. Assim que houver sub-afiliados vinculados, eles aparecerão aqui.
        </div>
      </div>
    </div>
  );
}

/* ====================== RANKING & VIP (ranking) ====================== */
function Ranking({ profile }) {
  const [data, setData] = uS(null);
  uE(() => { SVC()?.myRank().then(setData).catch(() => setData({ board: [], position: null, total: 0 })); }, []);
  const loading = data === null;
  const board = data?.board || [];
  const me = profile?.id;
  const podium = board.slice(0, 3);

  return (
    <div className="aff-page">
      <PageHead title="Ranking & VIP" sub="Sua posição entre os afiliados da Ferox e seus benefícios de nível."/>
      <div className="aff-grid-side" style={{ marginBottom: 22 }}>
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ margin: "0 0 18px", fontSize: 16 }}>Pódio</h3>
          {loading ? <TableSkeleton rows={3}/> : podium.length === 0 ? (
            <Empty icon={<I.Star size={22}/>}>O ranking aparece quando houver comissões registradas.</Empty>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, alignItems: "end" }}>
              {[1, 0, 2].map(pos => { const r = podium[pos]; if (!r) return <div key={pos}/>;
                const heights = { 0: 130, 1: 100, 2: 84 }; const medal = { 0: "🥇", 1: "🥈", 2: "🥉" };
                return (
                  <div key={pos} style={{ textAlign: "center" }}>
                    <div className="aff-avatar" style={{ width: 46, height: 46, fontSize: 16, margin: "0 auto 8px" }}>{(r.full_name || "A").slice(0,2).toUpperCase()}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.full_name || "Afiliado"}</div>
                    <div className="num" style={{ fontSize: 12.5, color: "var(--green)", marginBottom: 8 }}>{fmtMoney(r.commission_paid_total)}</div>
                    <div style={{ height: heights[pos], borderRadius: "10px 10px 0 0", background: "linear-gradient(180deg, rgba(0,214,143,0.25), rgba(0,214,143,0.05))", border: "1px solid rgba(0,214,143,0.25)", borderBottom: "none", display: "grid", placeItems: "center", fontSize: 26 }}>{medal[pos]}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div style={{ display: "grid", gap: 22, alignContent: "start" }}>
          <div className="card" style={{ padding: 22, textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Sua posição</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 44, fontWeight: 700, color: "var(--text)", margin: "4px 0" }}>{data?.position ? "#" + data.position : "—"}</div>
            <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>{data?.total ? `entre ${data.total} afiliados` : "sem ranking ainda"}</div>
          </div>
          <VipCard profile={profile}/>
        </div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 16 }}>Top 100 afiliados</h3>
        {loading ? <TableSkeleton rows={6}/> : board.length === 0 ? (
          <Empty icon={<I.Star size={22}/>}>Ainda não há dados de ranking.</Empty>
        ) : (
          <DataTable
            columns={[
              { key: "pos", label: "#", render: (r) => <span className="num" style={{ color: "var(--text-muted)" }}>{board.indexOf(r) + 1}</span> },
              { key: "name", label: "Afiliado", render: r => (
                <span style={{ fontWeight: r.id === me ? 700 : 500, color: r.id === me ? "var(--green)" : "var(--text)" }}>
                  {(r.full_name || "Afiliado")}{r.id === me ? " (você)" : ""}
                </span>
              )},
              { key: "tier", label: "Nível", render: r => <Badge tone={r.tier === "vip" ? "amber" : r.tier === "premium" ? "cyan" : "gray"}>{r.tier || "standard"}</Badge> },
              { key: "active_referrals", label: "Ativos", align: "right", render: r => <span className="num">{fmtNum(r.active_referrals)}</span> },
              { key: "total_referrals", label: "Indicados", align: "right", render: r => <span className="num">{fmtNum(r.total_referrals)}</span> },
              { key: "commission_paid_total", label: "Comissão", align: "right", render: r => <span className="num" style={{ color: "var(--green)", fontWeight: 600 }}>{fmtMoney(r.commission_paid_total)}</span> },
            ]}
            rows={board}
          />
        )}
      </div>
    </div>
  );
}

/* ====================== POSTBACKS ====================== */
const PB_EVENTS = { registration: "Registro", first_deposit: "1º depósito", deposit: "Depósito", withdrawal: "Saque" };
function Postbacks() {
  const [rows, setRows] = uS(null);
  const [showModal, setShowModal] = uS(false);
  const load = () => SVC()?.fetchPostbacks().then(p => setRows(p || []));
  uE(() => { load(); }, []);
  const loading = rows === null;
  const list = rows || [];

  const toggle = async (r) => { await SVC().setPostbackActive(r.id, !r.active); load(); };
  const remove = async (r) => { if (confirm("Excluir este postback?")) { await SVC().deletePostback(r.id); load(); } };

  return (
    <div className="aff-page">
      <PageHead title="Postbacks" sub="Configure URLs S2S para receber eventos de conversão em tempo real." right={
        <button className="btn btn-primary" style={{ height: 42 }} onClick={() => setShowModal(true)}><I.Plus size={15}/> Novo postback</button>
      }/>
      <div className="card" style={{ padding: 16, marginBottom: 16, background: "var(--cyan-soft)", borderColor: "rgba(65,212,255,0.3)" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <I.Help size={18} style={{ color: "var(--cyan)", marginTop: 2, flexShrink: 0 }}/>
          <div style={{ fontSize: 13.5, color: "var(--text)" }}>
            Use os macros{" "}
            {["{clickid}", "{amount}", "{userid}", "{geo}"].map(m => (
              <code key={m} style={{ background: "rgba(0,0,0,0.3)", padding: "1px 6px", borderRadius: 4, margin: "0 2px", fontSize: 12, color: "var(--cyan)" }}>{m}</code>
            ))} para receber dados dinâmicos em cada evento.
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: 22 }}>
        {loading ? <TableSkeleton rows={4}/> : list.length === 0 ? (
          <Empty icon={<I.Code size={22}/>}>Nenhum postback configurado. Crie um para integrar seu tracker.</Empty>
        ) : (
          <DataTable
            columns={[
              { key: "event", label: "Evento", render: r => <Badge tone="cyan">{PB_EVENTS[r.event] || r.event}</Badge> },
              { key: "method", label: "Método", render: r => <span className="aff-mono" style={{ fontSize: 12.5 }}>{r.method}</span> },
              { key: "url", label: "URL", render: r => <code style={{ fontSize: 12, color: "var(--text-muted)", wordBreak: "break-all" }}>{r.url}</code> },
              { key: "active", label: "Status", render: r => <Badge tone={r.active ? "green" : "gray"}>{r.active ? "Ativo" : "Pausado"}</Badge> },
              { key: "act", label: "", align: "right", render: r => (
                <div style={{ display: "inline-flex", gap: 6 }}>
                  <button className="btn btn-outline" style={{ height: 30, fontSize: 12, padding: "0 10px" }} onClick={() => toggle(r)}>{r.active ? "Pausar" : "Ativar"}</button>
                  <button className="aff-icon-btn" style={{ width: 30, height: 30, color: "var(--red)" }} onClick={() => remove(r)}><I.X size={15}/></button>
                </div>
              )},
            ]}
            rows={list}
          />
        )}
      </div>
      {showModal && <PostbackModal onClose={() => setShowModal(false)} onDone={() => { setShowModal(false); load(); }}/>}
    </div>
  );
}

function PostbackModal({ onClose, onDone }) {
  const [event, setEvent] = uS("registration");
  const [url, setUrl] = uS("");
  const [method, setMethod] = uS("GET");
  const [busy, setBusy] = uS(false);
  const [err, setErr] = uS(null);
  const valid = /^https?:\/\/.+/.test(url.trim());

  const submit = async () => {
    if (!valid) return;
    setBusy(true); setErr(null);
    try { await SVC().createPostback({ event, url: url.trim(), method }); onDone(); }
    catch (e) { setErr(e?.message || "Erro ao criar postback"); setBusy(false); }
  };
  return (
    <div className="aff-modal-overlay" onClick={onClose}>
      <div className="aff-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h3>Novo postback</h3>
          <button className="aff-icon-btn" onClick={onClose}><I.X size={18}/></button>
        </div>
        <div style={{ display: "grid", gap: 14 }}>
          <div><label className="label">Evento</label><Select value={event} onChange={setEvent} options={Object.entries(PB_EVENTS).map(([v, l]) => ({ v, l }))}/></div>
          <div><label className="label">URL do postback</label><input className="input" placeholder="https://seutracker.com/postback?clickid={clickid}" value={url} onChange={e => setUrl(e.target.value)}/></div>
          <div><label className="label">Método</label><Select value={method} onChange={setMethod} options={["GET", "POST"]}/></div>
        </div>
        {url && !valid && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 10 }}>Informe uma URL válida (http/https).</div>}
        {err && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 10 }}>{err}</div>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!valid || busy} onClick={submit}>{busy ? "Criando…" : "Criar postback"}</button>
        </div>
      </div>
    </div>
  );
}

/* ====================== CONFIGURAÇÕES (settings) ====================== */
function Settings({ subView, profile }) {
  const [tab, setTab] = uS(subView || "profile");
  uE(() => { if (subView) setTab(subView); }, [subView]);
  const TABS = [["profile", "Perfil"], ["payout", "Métodos de pagamento"], ["security", "Segurança"], ["api", "API & Código"]];
  return (
    <div className="aff-page" style={{ maxWidth: 920 }}>
      <h1 className="aff-page-title">Configurações da conta</h1>
      <p className="aff-page-sub">Gerencie seu perfil, pagamentos e segurança.</p>
      <div className="aff-tabs">
        {TABS.map(([k, l]) => <button key={k} className={"aff-tab" + (tab === k ? " active" : "")} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "profile" && <ProfilePane profile={profile}/>}
      {tab === "payout" && <PayoutPane profile={profile}/>}
      {tab === "security" && <SecurityPane/>}
      {tab === "api" && <ApiPane profile={profile}/>}
    </div>
  );
}

function ProfilePane({ profile }) {
  const [name, setName] = uS(profile?.full_name || "");
  const [country, setCountry] = uS(profile?.country || "BR");
  const [busy, setBusy] = uS(false);
  const [msg, setMsg] = uS(null);
  const save = async () => {
    setBusy(true); setMsg(null);
    try { await SVC().updateProfile({ full_name: name, country }); setMsg("Perfil salvo"); }
    catch (e) { setMsg(e?.message || "Erro ao salvar"); }
    setBusy(false);
  };
  return (
    <div className="card" style={{ padding: 28 }}>
      <div style={{ display: "flex", gap: 18, alignItems: "center", marginBottom: 26 }}>
        <div className="aff-avatar" style={{ width: 68, height: 68, fontSize: 24 }}>{(name || profile?.email || "U").slice(0,2).toUpperCase()}</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{name || profile?.email?.split("@")[0]}</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", textTransform: "capitalize" }}>Afiliado {profile?.tier || "standard"}</div>
        </div>
      </div>
      <div className="aff-grid-2">
        <div><label className="label">Nome completo</label><input className="input" value={name} onChange={e => setName(e.target.value)}/></div>
        <div><label className="label">Email</label><input className="input" value={profile?.email || ""} readOnly style={{ opacity: 0.6 }}/></div>
        <div><label className="label">País</label><Select value={country} onChange={setCountry} options={["BR", "PT", "ES", "MX", "AR", "CL", "CO", "US"]}/></div>
        <div><label className="label">Código de afiliado</label><input className="input aff-mono" value={profile?.affiliate_code || ""} readOnly style={{ opacity: 0.7 }}/></div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24, alignItems: "center" }}>
        <Toast msg={msg}/>
        <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? "Salvando…" : "Salvar alterações"}</button>
      </div>
    </div>
  );
}

function PayoutPane({ profile }) {
  const [method, setMethod] = uS(profile?.payout_method || "Pix");
  const [address, setAddress] = uS(profile?.payout_address || "");
  const [busy, setBusy] = uS(false);
  const [msg, setMsg] = uS(null);
  const save = async () => {
    setBusy(true); setMsg(null);
    try { await SVC().updateProfile({ payout_method: method, payout_address: address.trim() }); setMsg("Método salvo"); }
    catch (e) { setMsg(e?.message || "Erro ao salvar"); }
    setBusy(false);
  };
  return (
    <div className="card" style={{ padding: 28 }}>
      <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Método de pagamento padrão</h3>
      <p className="aff-muted" style={{ margin: "0 0 18px", fontSize: 13.5 }}>Usado para pré-preencher seus saques. Você pode alterá-lo a cada solicitação.</p>
      <div className="aff-grid-2">
        <div><label className="label">Método</label><Select value={method} onChange={setMethod} options={["Pix", "USDT TRC20", "USDT ERC20", "Transferência bancária"]}/></div>
        <div><label className="label">Destino (chave / carteira / conta)</label><input className="input" placeholder="chave Pix, endereço da carteira…" value={address} onChange={e => setAddress(e.target.value)}/></div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24, alignItems: "center" }}>
        <Toast msg={msg}/>
        <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? "Salvando…" : "Salvar método"}</button>
      </div>
    </div>
  );
}

function SecurityPane() {
  const [pw, setPw] = uS("");
  const [confirm, setConfirm] = uS("");
  const [busy, setBusy] = uS(false);
  const [msg, setMsg] = uS(null);
  const [tone, setTone] = uS("green");
  const valid = pw.length >= 8 && pw === confirm;
  const change = async () => {
    if (!valid) return;
    setBusy(true); setMsg(null);
    try { await SVC().changePassword(pw); setMsg("Senha alterada"); setTone("green"); setPw(""); setConfirm(""); }
    catch (e) { setMsg(e?.message || "Erro ao alterar senha"); setTone("red"); }
    setBusy(false);
  };
  return (
    <div className="card" style={{ padding: 28 }}>
      <h3 style={{ margin: "0 0 18px", fontSize: 16 }}>Alterar senha</h3>
      <div style={{ display: "grid", gap: 14, maxWidth: 460 }}>
        <div><label className="label">Nova senha</label><input className="input" type="password" placeholder="Mínimo 8 caracteres" value={pw} onChange={e => setPw(e.target.value)}/></div>
        <div><label className="label">Confirmar nova senha</label><input className="input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}/></div>
        {confirm && pw !== confirm && <div style={{ color: "var(--red)", fontSize: 12.5 }}>As senhas não coincidem.</div>}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 18, alignItems: "center" }}>
        <button className="btn btn-primary" disabled={!valid || busy} onClick={change}>{busy ? "Alterando…" : "Alterar senha"}</button>
        <Toast msg={msg} tone={tone}/>
      </div>
    </div>
  );
}

function ApiPane({ profile }) {
  const link = affLink(profile);
  const [c1, copy1] = useCopy();
  const [c2, copy2] = useCopy();
  return (
    <div className="card" style={{ padding: 28 }}>
      <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Seu código e link de afiliado</h3>
      <p className="aff-muted" style={{ margin: "0 0 18px", fontSize: 13.5 }}>Use seu código para montar links em qualquer canal. O rastreio de cliques e cadastros é automático.</p>
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="label">Código de afiliado</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input className="input aff-mono" value={profile?.affiliate_code || ""} readOnly/>
            <button className="btn btn-outline" style={{ height: 40 }} onClick={() => copy1(profile?.affiliate_code || "")}>{c1 ? <I.Check size={14}/> : <I.Copy size={14}/>}</button>
          </div>
        </div>
        <div>
          <label className="label">Link base</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input className="input aff-mono" value={link} readOnly/>
            <button className="btn btn-outline" style={{ height: 40 }} onClick={() => copy2(link)}>{c2 ? <I.Check size={14}/> : <I.Copy size={14}/>}</button>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 18, fontSize: 12.5, color: "var(--text-subtle)", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
        Precisa de acesso programático (API REST / chaves)? Fale com o suporte para liberar no seu plano.
      </div>
    </div>
  );
}

window.AffSections = { StatsByUsers, Offers, Payments, SubAffiliates, Ranking, Postbacks, Settings, Badge };
