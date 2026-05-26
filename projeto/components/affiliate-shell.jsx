// Affiliate portal — premium dark shell (sidebar + topbar), shared
// components and the main Dashboard. All data comes from AffiliateService
// (Supabase). No mock data.
const { useState: useS, useEffect: useE, useRef: useR, useMemo } = React;

/* =================== I18N (compact) =================== */
const AFF_LANGS = [
  { code: "pt", flag: "🇧🇷", label: "Português" },
  { code: "en", flag: "🇺🇸", label: "English" },
  { code: "es", flag: "🇪🇸", label: "Español" },
];
const AFF_I18N = {
  pt: {
    g_main: "Principal", g_mkt: "Marketing", g_fin: "Financeiro", g_acc: "Conta",
    nav_dashboard: "Dashboard", nav_referrals: "Indicados", nav_ranking: "Ranking & VIP",
    nav_links: "Links & Materiais", nav_postbacks: "Postbacks", nav_subaff: "Sub-afiliados",
    nav_payments: "Saques & Pagamentos", nav_settings: "Configurações",
    open_trader: "Trader Room", logout: "Sair",
    my_profile: "Meu perfil", payout_methods: "Métodos de pagamento", security: "Segurança",
    notifs: "Notificações", mark_all_read: "Marcar todas como lidas", no_notifs: "Sem notificações novas",
    balance: "Saldo", copy: "Copiar", copied: "Copiado",
    dash_title: "Dashboard", dash_sub: "Acompanhe suas campanhas em tempo real",
    kpi_clicks: "Cliques", kpi_leads: "Indicados", kpi_ftd: "Primeiros depósitos", kpi_commission: "Comissão no período",
    kpi_balance: "Saldo disponível", kpi_lifetime: "Comissão vitalícia", kpi_pending: "Saques pendentes", kpi_cr: "Taxa de conversão",
  },
  en: {
    g_main: "Main", g_mkt: "Marketing", g_fin: "Finance", g_acc: "Account",
    nav_dashboard: "Dashboard", nav_referrals: "Referrals", nav_ranking: "Ranking & VIP",
    nav_links: "Links & Assets", nav_postbacks: "Postbacks", nav_subaff: "Sub-affiliates",
    nav_payments: "Payouts", nav_settings: "Settings",
    open_trader: "Trader Room", logout: "Sign out",
    my_profile: "My profile", payout_methods: "Payout methods", security: "Security",
    notifs: "Notifications", mark_all_read: "Mark all as read", no_notifs: "No new notifications",
    balance: "Balance", copy: "Copy", copied: "Copied",
    dash_title: "Dashboard", dash_sub: "Track your campaigns in real time",
    kpi_clicks: "Clicks", kpi_leads: "Referrals", kpi_ftd: "First deposits", kpi_commission: "Commission (period)",
    kpi_balance: "Available balance", kpi_lifetime: "Lifetime commission", kpi_pending: "Pending payouts", kpi_cr: "Conversion rate",
  },
  es: {
    g_main: "Principal", g_mkt: "Marketing", g_fin: "Finanzas", g_acc: "Cuenta",
    nav_dashboard: "Panel", nav_referrals: "Referidos", nav_ranking: "Ranking & VIP",
    nav_links: "Enlaces y Materiales", nav_postbacks: "Postbacks", nav_subaff: "Sub-afiliados",
    nav_payments: "Pagos", nav_settings: "Configuración",
    open_trader: "Trader Room", logout: "Salir",
    my_profile: "Mi perfil", payout_methods: "Métodos de pago", security: "Seguridad",
    notifs: "Notificaciones", mark_all_read: "Marcar todas como leídas", no_notifs: "Sin notificaciones nuevas",
    balance: "Saldo", copy: "Copiar", copied: "Copiado",
    dash_title: "Panel", dash_sub: "Sigue tus campañas en tiempo real",
    kpi_clicks: "Clics", kpi_leads: "Referidos", kpi_ftd: "Primeros depósitos", kpi_commission: "Comisión (período)",
    kpi_balance: "Saldo disponible", kpi_lifetime: "Comisión total", kpi_pending: "Pagos pendientes", kpi_cr: "Tasa de conversión",
  },
};
window.AFF_LANGS = AFF_LANGS;
window.AFF_I18N = AFF_I18N;

function useAffLang() {
  const [lang, setLang] = useS(localStorage.getItem("nx_lang") || "pt");
  useE(() => {
    const h = (e) => setLang(e.detail);
    window.addEventListener("nx-lang-change", h);
    return () => window.removeEventListener("nx-lang-change", h);
  }, []);
  return [lang, AFF_I18N[lang] || AFF_I18N.pt];
}
window.useAffLang = useAffLang;

/* =================== HELPERS =================== */
function fmtMoney(n) {
  return "$" + (+n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtNum(n) { return (+n || 0).toLocaleString("pt-BR"); }
function affLink(profile, sub) {
  const code = profile?.affiliate_code || "";
  return `${window.location.origin}/?ref=${code}${sub ? "&sub=1" : ""}`;
}
function useCopy() {
  const [copied, setCopied] = useS(false);
  const copy = (text) => {
    try { navigator.clipboard?.writeText(text); } catch (e) {}
    setCopied(true); setTimeout(() => setCopied(false), 1600);
  };
  return [copied, copy];
}

/* =================== SHARED UI =================== */
function AffLogo() {
  return (
    <div className="aff-brand">
      <span className="aff-brand-mark"></span>
      FEROX
      <span className="aff-brand-tag">Afiliados</span>
    </div>
  );
}

function Badge({ children, tone = "gray" }) {
  return <span className={"aff-badge " + tone}>{children}</span>;
}

function QR({ text, size = 240 }) {
  const ref = useR(null);
  const [err, setErr] = useS(false);
  useE(() => {
    const el = ref.current; if (!el || !text) { setErr(true); return; }
    // Lazy-load qrcode library on first use, with multiple CDN fallbacks
    const loadQR = () => new Promise((resolve, reject) => {
      if (window.QRCode && window.QRCode.toCanvas) return resolve();
      if (window.__nx_qr_loading) return window.__nx_qr_loading.then(resolve, reject);
      window.__nx_qr_loading = new Promise((res, rej) => {
        const urls = [
          "https://unpkg.com/qrcode@1.5.3/build/qrcode.min.js",
          "https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js",
        ];
        let i = 0;
        const tryNext = () => {
          if (i >= urls.length) return rej(new Error("qrcode load failed"));
          const s = document.createElement("script");
          s.src = urls[i++]; s.async = true;
          s.onload = () => res();
          s.onerror = tryNext;
          document.head.appendChild(s);
        };
        tryNext();
      });
      window.__nx_qr_loading.then(resolve, reject);
    });
    setErr(false);
    loadQR().then(() => {
      try {
        window.QRCode.toCanvas(el, text, { width: size, margin: 1, color: { dark: "#03150e", light: "#ffffff" } },
          (e) => { if (e) setErr(true); });
      } catch (e) { setErr(true); }
    }).catch(() => setErr(true));
  }, [text, size]);
  if (err) return <div className="aff-qr-fallback">QR indisponível<br/>use o link ao lado</div>;
  return <canvas ref={ref}/>;
}

function Sparkline({ data = [], color = "var(--green)" }) {
  if (!data.length) return null;
  const w = 240, h = 38;
  const max = Math.max(...data, 1), min = Math.min(...data, 0);
  const r = (max - min) || 1;
  const xs = (i) => (i / Math.max(1, data.length - 1)) * w;
  const ys = (v) => h - ((v - min) / r) * (h - 4) - 2;
  const line = data.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(1)} ${ys(v).toFixed(1)}`).join(" ");
  const area = `${line} L ${w} ${h} L 0 ${h} Z`;
  return (
    <svg className="aff-kpi-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs><linearGradient id="aff-sp" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="#00d68f" stopOpacity="0.4"/>
        <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
      </linearGradient></defs>
      <path d={area} fill="url(#aff-sp)"/>
      <path d={line} fill="none" stroke={color} strokeWidth="1.6"/>
    </svg>
  );
}

function KpiCard({ label, value, icon, delta, deltaDir = "flat", glow, spark }) {
  return (
    <div className={"aff-kpi" + (glow ? " glow" : "")}>
      <div className="aff-kpi-head">
        {icon && <span className="aff-kpi-ic">{icon}</span>}
        <span className="aff-kpi-label">{label}</span>
      </div>
      <div className="aff-kpi-val">{value}</div>
      {delta != null && (
        <div className={"aff-kpi-delta " + deltaDir}>
          {deltaDir === "up" ? "↑" : deltaDir === "down" ? "↓" : "•"} {delta}
        </div>
      )}
      {spark && spark.length > 1 && <Sparkline data={spark}/>}
    </div>
  );
}

function ChartArea({ data, height = 220 }) {
  const series = (data && data.length)
    ? data.map(d => ({ v: +d.commission_total || 0, day: d.day }))
    : [];
  if (!series.length) return <div className="aff-empty">Sem dados no período. Compartilhe seu link para começar.</div>;
  const w = 1100, h = height, pad = { l: 44, r: 16, t: 12, b: 26 };
  const max = Math.max(...series.map(d => d.v), 1);
  const xs = (i) => pad.l + (i / Math.max(1, series.length - 1)) * (w - pad.l - pad.r);
  const ys = (v) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
  const line = series.map((d, i) => `${i ? "L" : "M"} ${xs(i).toFixed(1)} ${ys(d.v).toFixed(1)}`).join(" ");
  const area = `${line} L ${xs(series.length - 1)} ${h - pad.b} L ${xs(0)} ${h - pad.b} Z`;
  const last = series[series.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height }}>
      <defs>
        <linearGradient id="aff-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#00d68f" stopOpacity="0.28"/>
          <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id="aff-stroke" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#00d68f"/><stop offset="100%" stopColor="#41d4ff"/>
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((tg, i) => (
        <g key={i}>
          <line x1={pad.l} x2={w - pad.r} y1={pad.t + tg * (h - pad.t - pad.b)} y2={pad.t + tg * (h - pad.t - pad.b)} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5"/>
          <text x={pad.l - 8} y={pad.t + tg * (h - pad.t - pad.b) + 4} textAnchor="end" fontSize="11" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
            ${Math.round((1 - tg) * max)}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#aff-area)"/>
      <path d={line} fill="none" stroke="url(#aff-stroke)" strokeWidth="2.2"/>
      <circle cx={xs(series.length - 1)} cy={ys(last.v)} r="4" fill="#00d68f"/>
      <circle cx={xs(series.length - 1)} cy={ys(last.v)} r="9" fill="#00d68f" opacity="0.25"/>
    </svg>
  );
}

function Select({ value, onChange, options }) {
  return (
    <div style={{ position: "relative" }}>
      <select className="select" value={value} onChange={e => onChange && onChange(e.target.value)}
              style={{ appearance: "none", paddingRight: 36, height: 40 }}>
        {options.map(o => (typeof o === "object")
          ? <option key={o.v} value={o.v}>{o.l}</option>
          : <option key={o} value={o}>{o}</option>)}
      </select>
      <I.ChevronDown size={16} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }}/>
    </div>
  );
}

function DataTable({ columns, rows, totalsRow }) {
  return (
    <div className="aff-tablewrap">
      <table className="aff-table">
        <thead>
          <tr>{columns.map(c => <th key={c.key} style={{ textAlign: c.align || "left" }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map(c => (
                <td key={c.key} style={{ textAlign: c.align || "left" }}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
          {totalsRow && (
            <tr className="totals">
              {columns.map(c => (
                <td key={c.key} style={{ textAlign: c.align || "left" }}>{totalsRow[c.key] != null ? totalsRow[c.key] : ""}</td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* Affiliate link + QR (reused by Dashboard, Links, Sub-affiliates) */
function LinkCard({ profile, title, desc, sub }) {
  const link = affLink(profile, sub);
  const [copied, copy] = useCopy();
  return (
    <div className="aff-linkcard">
      <div>
        <h3>{title || "Seu link de afiliado"}</h3>
        <p>{desc || "Compartilhe e ganhe comissão vitalícia por cada trader que indicar."}</p>
        <div className="aff-link-row">
          <div className="aff-link-input" title={link}>{link}</div>
          <button className="btn btn-primary" style={{ minWidth: 120 }} onClick={() => copy(link)}>
            {copied ? <><I.Check size={15}/> Copiado</> : <><I.Copy size={15}/> Copiar link</>}
          </button>
        </div>
      </div>
      <div className="aff-qr"><QR text={link}/></div>
    </div>
  );
}

/* VIP / tier card driven by real profile.tier */
const TIERS = [
  { key: "standard", label: "Standard", pct: 30, next: 1000 },
  { key: "premium", label: "Premium", pct: 40, next: 10000 },
  { key: "vip", label: "VIP", pct: 50, next: null },
];
function VipCard({ profile }) {
  const tier = profile?.tier || "standard";
  const idx = Math.max(0, TIERS.findIndex(t => t.key === tier));
  const cur = TIERS[idx], nxt = TIERS[idx + 1];
  const lifetime = +profile?.lifetime_earnings || 0;
  const pct = nxt ? Math.min(100, (lifetime / cur.next) * 100) : 100;
  return (
    <div className="aff-vip">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span className={"aff-vip-tier aff-tier-" + cur.key}><I.Star size={13}/> {cur.label}</span>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "var(--text)" }}>{cur.pct}% <span style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>RevShare</span></span>
      </div>
      {nxt ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--text-muted)", marginBottom: 6 }}>
            <span>Progresso para {nxt.label} ({nxt.pct}%)</span>
            <span className="num">{fmtMoney(lifetime)} / {fmtMoney(cur.next)}</span>
          </div>
          <div className="aff-progress"><span style={{ width: pct + "%" }}/></div>
          <div style={{ fontSize: 12, color: "var(--text-subtle)", marginTop: 10 }}>
            Faltam {fmtMoney(Math.max(0, cur.next - lifetime))} em comissão vitalícia para subir de nível. A promoção é automática.
          </div>
        </>
      ) : (
        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Você está no nível máximo. Comissão de 50% sobre todos os depósitos indicados. 👑</div>
      )}
    </div>
  );
}

window.AffShared = { KpiCard, ChartArea, Select, DataTable, Badge, QR, LinkCard, VipCard, Sparkline, fmtMoney, fmtNum, affLink, useCopy };

/* =================== SIDEBAR =================== */
const NAV = (t) => ([
  { group: t.g_main, items: [
    { id: "stats.general", icon: <I.Chart size={18}/>, label: t.nav_dashboard },
    { id: "stats.users", icon: <I.Users size={18}/>, label: t.nav_referrals },
    { id: "ranking", icon: <I.Star size={18}/>, label: t.nav_ranking },
  ]},
  { group: t.g_mkt, items: [
    { id: "offers", icon: <I.Tag size={18}/>, label: t.nav_links },
    { id: "postbacks", icon: <I.Code size={18}/>, label: t.nav_postbacks },
    { id: "subaff", icon: <I.UserPlus size={18}/>, label: t.nav_subaff },
  ]},
  { group: t.g_fin, items: [
    { id: "payments", icon: <I.Wallet size={18}/>, label: t.nav_payments, badgeKey: "pending" },
  ]},
  { group: t.g_acc, items: [
    { id: "settings", icon: <I.Settings size={18}/>, label: t.nav_settings },
  ]},
]);

function AffSidebar({ active, onNav, onLogout, profile }) {
  const [lang, t] = useAffLang();
  const [open, setOpen] = useS(false);
  const [langOpen, setLangOpen] = useS(false);
  const [pendingCount, setPendingCount] = useS(0);
  const curLang = AFF_LANGS.find(l => l.code === lang) || AFF_LANGS[0];

  useE(() => {
    const toggle = () => setOpen(o => !o);
    const close = () => setOpen(false);
    window.addEventListener("aff-menu", toggle);
    window.addEventListener("aff-menu-close", close);
    return () => { window.removeEventListener("aff-menu", toggle); window.removeEventListener("aff-menu-close", close); };
  }, []);
  useE(() => { setOpen(false); }, [active]);

  // pending payouts badge (real)
  useE(() => {
    let alive = true;
    const load = () => window.AffiliateService?.fetchPayouts?.().then(ps => {
      if (alive) setPendingCount((ps || []).filter(p => p.status === "pending").length);
    });
    load();
    const unsub = window.AffiliateService?.subscribe?.((k) => { if (k === "payouts") load(); });
    return () => { alive = false; unsub && unsub(); };
  }, []);

  const isActive = (id) => active === id || active.startsWith(id + ".");

  return (
    <>
      <div className={"aff-overlay" + (open ? " open" : "")} onClick={() => setOpen(false)}/>
      <aside className={"aff-sidebar" + (open ? " open" : "")}>
        <div style={{ padding: "20px 18px 12px" }}><AffLogo/></div>

        <div style={{ padding: "0 14px 10px", position: "relative" }}>
          <button className="aff-lang-btn" onClick={() => setLangOpen(!langOpen)}>
            <span>{curLang.flag}</span>
            <span style={{ flex: 1, textAlign: "left" }}>{curLang.label}</span>
            <I.ChevronDown size={14}/>
          </button>
          {langOpen && <>
            <div onClick={() => setLangOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 50 }}/>
            <div className="aff-pop" style={{ position: "absolute", top: "calc(100% - 4px)", left: 14, right: 14 }}>
              {AFF_LANGS.map(l => (
                <button key={l.code} className={"aff-pop-item" + (lang === l.code ? " active" : "")}
                  onClick={() => { localStorage.setItem("nx_lang", l.code); setLangOpen(false); window.dispatchEvent(new CustomEvent("nx-lang-change", { detail: l.code })); }}>
                  <span style={{ fontSize: 16 }}>{l.flag}</span>
                  <span style={{ flex: 1, textAlign: "left", fontWeight: lang === l.code ? 600 : 400 }}>{l.label}</span>
                  {lang === l.code && <I.Check size={14} color="var(--green)"/>}
                </button>
              ))}
            </div>
          </>}
        </div>

        <nav className="aff-nav">
          {NAV(t).map((grp, gi) => (
            <div key={gi}>
              <div className="aff-nav-group-label">{grp.group}</div>
              {grp.items.map(it => (
                <button key={it.id} className={"aff-nav-item" + (isActive(it.id) ? " active" : "")} onClick={() => onNav(it.id)}>
                  <span className="aff-nav-ic">{it.icon}</span>
                  <span className="aff-nav-txt">{it.label}</span>
                  {it.badgeKey === "pending" && pendingCount > 0 && <span className="aff-nav-badge">{pendingCount}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="aff-side-foot">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div className="aff-avatar" style={{ width: 38, height: 38, fontSize: 14 }}>
              {(profile?.full_name || profile?.email || "??").trim().slice(0, 2).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile?.full_name || profile?.email?.split("@")[0] || "—"}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile?.email || ""}</div>
            </div>
          </div>
          <button className="aff-nav-item" style={{ color: "var(--text-muted)" }} onClick={onLogout}>
            <I.Logout size={16}/><span className="aff-nav-txt">{t.logout}</span>
          </button>
        </div>
      </aside>
    </>
  );
}

/* =================== TOPBAR =================== */
function AffTopbar({ onNav, profile }) {
  const [, t] = useAffLang();
  const [notifOpen, setNotifOpen] = useS(false);
  const [profileOpen, setProfileOpen] = useS(false);
  const [notifs, setNotifs] = useS([]);
  const [copied, copy] = useCopy();
  const unread = notifs.filter(n => !n.read).length;
  const link = affLink(profile);

  useE(() => {
    let alive = true;
    const load = () => window.AffiliateService?.fetchNotifications?.().then(n => { if (alive) setNotifs(n || []); });
    load();
    const unsub = window.AffiliateService?.subscribe?.(() => load());
    return () => { alive = false; unsub && unsub(); };
  }, []);

  const markAll = () => {
    window.AffiliateService?.markNotificationsRead?.();
    setNotifs(notifs.map(n => ({ ...n, read: true })));
  };
  const relTime = (iso) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "agora"; if (s < 3600) return Math.floor(s / 60) + "min";
    if (s < 86400) return Math.floor(s / 3600) + "h"; return Math.floor(s / 86400) + "d";
  };
  const notifColor = (ty) => ty === "money" ? "green" : ty === "user" ? "cyan" : ty === "ok" ? "green" : "gray";

  return (
    <header className="aff-topbar">
      <button className="aff-hamburger" onClick={() => window.dispatchEvent(new CustomEvent("aff-menu"))} aria-label="Menu"><I.Dots size={20}/></button>

      <button className="btn btn-primary" style={{ height: 38, marginRight: "auto" }} onClick={() => onNav("traderoom")}>
        <I.Play size={13} fill="currentColor"/> {t.open_trader}
      </button>

      <div className="aff-quicklink">
        <span className="url" title={link}>{link}</span>
        <button onClick={() => copy(link)}>{copied ? <><I.Check size={12}/> {t.copied}</> : <><I.Copy size={12}/> {t.copy}</>}</button>
      </div>

      <div className="aff-topbar-balance">
        <span className="lbl">{t.balance}</span>
        <span className="val num">{fmtMoney(profile?.balance)}</span>
      </div>

      <div style={{ position: "relative" }}>
        <button className="aff-icon-btn" onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}>
          <I.Bell size={19}/>
          {unread > 0 && <span className="aff-dot-badge">{unread}</span>}
        </button>
        {notifOpen && <>
          <div onClick={() => setNotifOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 50 }}/>
          <div className="aff-menu" style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 360 }}>
            <div style={{ padding: "13px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14 }}>{t.notifs}</strong>
              {unread > 0 && <button onClick={markAll} style={{ fontSize: 12, color: "var(--cyan)", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>{t.mark_all_read}</button>}
            </div>
            <div style={{ maxHeight: 400, overflowY: "auto" }}>
              {notifs.length === 0 ? (
                <div className="aff-empty" style={{ padding: 30 }}>{t.no_notifs}</div>
              ) : notifs.map(n => (
                <div key={n.id} style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, background: n.read ? "transparent" : "rgba(0,214,143,0.04)" }}>
                  <span className={"aff-kpi-ic"} style={{ width: 30, height: 30, flexShrink: 0 }}><I.Bell size={14}/></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: n.read ? 500 : 600, color: "var(--text)" }}>{n.title}</div>
                    {n.message && <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{n.message}</div>}
                    <div style={{ fontSize: 11, color: "var(--text-subtle)", marginTop: 4 }}>{relTime(n.created_at)}</div>
                  </div>
                  {!n.read && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--green)", flexShrink: 0, marginTop: 6 }}/>}
                </div>
              ))}
            </div>
          </div>
        </>}
      </div>

      <div style={{ position: "relative" }}>
        <button onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 9, background: "none", border: "none", cursor: "pointer" }}>
          <div className="aff-avatar" style={{ width: 36, height: 36, fontSize: 13 }}>{(profile?.full_name || profile?.email || "??").trim().slice(0, 2).toUpperCase()}</div>
          <div style={{ textAlign: "left", lineHeight: 1.2 }} className="aff-hide-sm">
            <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)" }}>{profile?.full_name || profile?.email?.split("@")[0] || "—"}</div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", textTransform: "capitalize" }}>{profile?.tier || "standard"}</div>
          </div>
          <I.ChevronDown size={14} color="var(--text-muted)"/>
        </button>
        {profileOpen && <>
          <div onClick={() => setProfileOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 50 }}/>
          <div className="aff-menu" style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 220, padding: 5 }}>
            {[
              { id: "settings.profile", icon: <I.Users size={15}/>, label: t.my_profile },
              { id: "settings.payout", icon: <I.Wallet size={15}/>, label: t.payout_methods },
              { id: "settings.security", icon: <I.Lock size={15}/>, label: t.security },
              ...((profile?.role === "admin" || profile?.role === "super_admin") ? [{ id: "admin", icon: <I.Settings size={15}/>, label: "Painel Admin" }] : []),
            ].map(it => (
              <button key={it.id} className="aff-pop-item" onClick={() => { onNav(it.id); setProfileOpen(false); }}>
                {it.icon}<span>{it.label}</span>
              </button>
            ))}
            <div style={{ height: 1, background: "var(--border)", margin: "5px 0" }}/>
            <button className="aff-pop-item" style={{ color: "var(--red)" }} onClick={() => { setProfileOpen(false); window.dispatchEvent(new CustomEvent("nx-logout")); }}>
              <I.Logout size={15}/><span>{t.logout}</span>
            </button>
          </div>
        </>}
      </div>
    </header>
  );
}

/* =================== DASHBOARD (stats.general) =================== */
function StatsGeneral({ profile }) {
  const [, t] = useAffLang();
  const [period, setPeriod] = useS(30);
  const [overview, setOverview] = useS(null);
  const [series, setSeries] = useS([]);
  const [rank, setRank] = useS(null);
  const [loading, setLoading] = useS(true);
  const [error, setError] = useS(null);

  useE(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true); setError(null);
        const svc = window.AffiliateService;
        if (!svc) throw new Error("Serviço indisponível");
        const [o, s, rk] = await Promise.all([
          svc.fetchOverview({ days: period }),
          svc.fetchDailySeries({ days: period }),
          svc.myRank().catch(() => null),
        ]);
        if (!active) return;
        setOverview(o); setSeries(s); setRank(rk); setLoading(false);
      } catch (e) { if (active) { setError(e?.message || "Erro ao carregar"); setLoading(false); } }
    };
    load();
    const unsub = window.AffiliateService?.subscribe?.((k) => {
      if (["deposits", "referrals", "profile", "payouts"].includes(k)) load();
    });
    return () => { active = false; unsub && unsub(); };
  }, [period]);

  const o = overview || {};
  const cr = o.clicks ? (o.referrals / o.clicks) * 100 : 0;
  const epc = o.clicks ? o.commission_total / o.clicks : 0;
  const spark = series.map(d => +d.commission_total || 0);
  const totalDeps = series.reduce((s, d) => s + (+d.deposits_volume || 0), 0);
  const periodLabel = period === 7 ? "7 dias" : period === 30 ? "30 dias" : period === 90 ? "90 dias" : "12 meses";

  const totalsRow = series.length ? {
    day: "Total",
    clicks: <span className="num">{fmtNum(series.reduce((s, d) => s + (+d.clicks || 0), 0))}</span>,
    registrations: <span className="num">{fmtNum(series.reduce((s, d) => s + (+d.registrations || 0), 0))}</span>,
    first_deposits: <span className="num">{fmtNum(series.reduce((s, d) => s + (+d.first_deposits || 0), 0))}</span>,
    deposits_volume: <span className="num">{fmtMoney(totalDeps)}</span>,
    commission_total: <span className="num" style={{ color: "var(--green)" }}>{fmtMoney(series.reduce((s, d) => s + (+d.commission_total || 0), 0))}</span>,
  } : null;

  return (
    <div className="aff-page">
      <h1 className="aff-page-title">{t.dash_title}</h1>
      <p className="aff-page-sub">{t.dash_sub}</p>

      {error && <div className="card" style={{ padding: 14, marginBottom: 16, background: "var(--red-soft)", borderColor: "var(--red)", color: "var(--red)", fontSize: 13 }}>{error}</div>}

      <LinkCard profile={profile}/>

      <div className="aff-kpis c4">
        {loading ? [0,1,2,3].map(i => <KpiSkeleton key={i}/>) : <>
          <KpiCard label={t.kpi_clicks} value={fmtNum(o.clicks)} icon={<I.TrendingUp size={16}/>} spark={spark}/>
          <KpiCard label={t.kpi_leads} value={fmtNum(o.referrals)} icon={<I.Users size={16}/>}/>
          <KpiCard label={t.kpi_ftd} value={fmtNum(o.ftds)} icon={<I.Zap size={16}/>}/>
          <KpiCard label={t.kpi_commission} value={fmtMoney(o.commission_total)} icon={<I.DollarSign size={16}/>} glow spark={spark}/>
        </>}
      </div>

      <div className="aff-grid-side" style={{ marginBottom: 22 }}>
        <div className="card" style={{ padding: 22 }}>
          <div className="aff-section-head" style={{ marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Comissão · {periodLabel}</div>
              <div className="num" style={{ fontSize: 24, fontWeight: 700, color: "var(--text)" }}>{fmtMoney(o.commission_total)}</div>
            </div>
            <div className="aff-seg">
              {[{ v: 7, l: "7D" }, { v: 30, l: "30D" }, { v: 90, l: "90D" }, { v: 365, l: "1A" }].map(p => (
                <button key={p.v} className={period === p.v ? "active" : ""} onClick={() => setPeriod(p.v)}>{p.l}</button>
              ))}
            </div>
          </div>
          {loading ? <div className="aff-skel" style={{ height: 220 }}/> : <ChartArea data={series}/>}
          <div style={{ display: "flex", gap: 28, marginTop: 14, flexWrap: "wrap", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <MiniStat label="Depósitos gerados" value={fmtMoney(totalDeps)}/>
            <MiniStat label="Ganho por clique (EPC)" value={fmtMoney(epc)}/>
            <MiniStat label="Conversão" value={cr.toFixed(1) + "%"}/>
          </div>
        </div>
        <div style={{ display: "grid", gap: 22, alignContent: "start" }}>
          <VipCard profile={profile}/>
          <div className="card" style={{ padding: 22 }}>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 6 }}>Ranking global</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, color: "var(--text)" }}>
                {rank?.position ? "#" + rank.position : "—"}
              </span>
              {rank?.total ? <span style={{ fontSize: 13, color: "var(--text-subtle)" }}>de {rank.total} afiliados</span> : null}
            </div>
            <button className="btn btn-outline" style={{ marginTop: 14, width: "100%", height: 38 }} onClick={() => window.dispatchEvent(new CustomEvent("nx-go-ranking"))}>Ver ranking completo</button>
          </div>
        </div>
      </div>

      <div className="aff-kpis c4">
        {loading ? [0,1,2,3].map(i => <KpiSkeleton key={i}/>) : <>
          <KpiCard label={t.kpi_balance} value={fmtMoney(profile?.balance)} icon={<I.Wallet size={16}/>}/>
          <KpiCard label={t.kpi_lifetime} value={fmtMoney(profile?.lifetime_earnings)} icon={<I.DollarSign size={16}/>}/>
          <KpiCard label={t.kpi_pending} value={fmtMoney(o.pending_payouts)} icon={<I.Clock size={16}/>}/>
          <KpiCard label="Total sacado" value={fmtMoney(o.lifetime_payouts)} icon={<I.Check size={16}/>}/>
        </>}
      </div>

      <div className="card" style={{ padding: 22 }}>
        <div className="aff-section-head" style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Atividade diária</h3>
          <div style={{ display: "flex", gap: 14, fontSize: 13, color: "var(--text-muted)", alignItems: "center" }}>
            <span>Exportar</span>
            <button onClick={() => exportCsv(series, "csv")} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--text)", background: "none", border: "none", cursor: "pointer" }}>.CSV <I.Download size={14}/></button>
          </div>
        </div>
        {loading ? <TableSkeleton rows={6}/> : series.length === 0 ? (
          <div className="aff-empty"><div className="aff-empty-ic"><I.Chart size={22}/></div>Nenhuma atividade no período. Compartilhe seu link de afiliado para começar a gerar comissões.</div>
        ) : (
          <DataTable
            columns={[
              { key: "day", label: "Data", render: r => new Date(r.day).toLocaleDateString("pt-BR") },
              { key: "clicks", label: "Cliques", align: "right", render: r => <span className="num">{r.clicks}</span> },
              { key: "registrations", label: "Indicados", align: "right", render: r => <span className="num">{r.registrations}</span> },
              { key: "first_deposits", label: "1º depósito", align: "right", render: r => <span className="num">{r.first_deposits}</span> },
              { key: "deposits_volume", label: "Depósitos", align: "right", render: r => <span className="num">{fmtMoney(r.deposits_volume)}</span> },
              { key: "commission_total", label: "Comissão", align: "right", render: r => <span className="num" style={{ color: +r.commission_total > 0 ? "var(--green)" : "var(--text-subtle)", fontWeight: 600 }}>{fmtMoney(r.commission_total)}</span> },
            ]}
            rows={series}
            totalsRow={totalsRow}
          />
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, color: "var(--text-subtle)", textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>
      <div className="num" style={{ fontSize: 17, fontWeight: 600, color: "var(--text)", marginTop: 3 }}>{value}</div>
    </div>
  );
}

function exportCsv(rows, format) {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map(r => headers.map(h => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `ferox-stats.${format}`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function KpiSkeleton() {
  return (
    <div className="aff-kpi">
      <div className="aff-skel" style={{ height: 14, width: "55%", marginBottom: 12 }}/>
      <div className="aff-skel" style={{ height: 26, width: "75%" }}/>
    </div>
  );
}
function TableSkeleton({ rows = 5 }) {
  return (
    <div>{Array.from({ length: rows }).map((_, i) => (
      <div key={i} style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 10, padding: "13px 0", borderBottom: "1px solid var(--border)" }}>
        {Array.from({ length: 6 }).map((_, j) => <div key={j} className="aff-skel" style={{ height: 14 }}/>)}
      </div>
    ))}</div>
  );
}

window.AffSidebar = AffSidebar;
window.AffTopbar = AffTopbar;
window.StatsGeneral = StatsGeneral;
window.AffShared.KpiSkeleton = KpiSkeleton;
window.AffShared.TableSkeleton = TableSkeleton;
window.AffShared.exportCsv = exportCsv;
window.AffShared.MiniStat = MiniStat;
