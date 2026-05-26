/* ============================================================
   FEROX · ADMIN — Shell (sidebar + topbar + command palette + drawer)
   ============================================================ */

const { useState: aS, useEffect: aE, useMemo: aM, useRef: aR, useCallback: aC } = React;

// Navigation structure
const ADMIN_NAV = [
  { group: "Visão geral", items: [
    { id: "dashboard",   t: "Dashboard",     ic: "grid" },
    { id: "operations",  t: "Operações",     ic: "activity", badge: { v: "LIVE", cls: "green" } },
    { id: "ai",          t: "IA Analytics",  ic: "ai" },
  ]},
  { group: "Pessoas", items: [
    { id: "users",       t: "Usuários",      ic: "users" },
    { id: "crm",         t: "CRM",           ic: "crm" },
    { id: "kyc",         t: "KYC",           ic: "kyc" },
    { id: "tickets",     t: "Tickets",       ic: "ticket" },
  ]},
  { group: "Financeiro", items: [
    { id: "financial",   t: "Financeiro",    ic: "wallet" },
    { id: "deposits",    t: "Depósitos",     ic: "deposit", badge: { v: "12", cls: "amber" } },
    { id: "withdrawals", t: "Saques",        ic: "withdraw", badge: { v: "8", cls: "amber" } },
    { id: "risk",        t: "Risk",          ic: "risk" },
  ]},
  { group: "Crescimento", items: [
    { id: "affiliates",  t: "Afiliados",     ic: "aff" },
    { id: "marketing",   t: "Marketing",     ic: "marketing" },
    { id: "notifs",      t: "Notificações",  ic: "bell" },
  ]},
  { group: "Sistema", items: [
    { id: "compliance",  t: "Compliance",    ic: "compliance" },
    { id: "security",    t: "Segurança",     ic: "security" },
    { id: "logs",        t: "Logs",          ic: "logs" },
    { id: "api",         t: "API",           ic: "api" },
    { id: "settings",    t: "Configurações", ic: "settings" },
  ]},
];

function Sidebar({ active, onNav, collapsed, onToggleCollapse }) {
  return (
    <aside className="np-sidebar">
      <div className="np-sidebar-head">
        <div className="np-logo-mark"></div>
        <div className="np-logo-text">
          FEROX
          <small>ADMIN</small>
        </div>
        <button className="np-sidebar-collapse" onClick={onToggleCollapse}
                title={collapsed ? "Expandir" : "Recolher"}>
          {collapsed ? AI.chevR({ w: 16, h: 16 }) : AI.chevL({ w: 16, h: 16 })}
        </button>
      </div>

      <nav className="np-nav">
        {ADMIN_NAV.map(grp => (
          <div key={grp.group}>
            <div className="np-nav-section-label">{grp.group}</div>
            {grp.items.map(it => (
              <button key={it.id}
                      className={"np-nav-item " + (active === it.id ? "active" : "")}
                      onClick={() => onNav(it.id)}
                      title={collapsed ? it.t : ""}>
                <span className="np-nav-ic">{AI[it.ic]({ w: 18, h: 18 })}</span>
                <span className="np-nav-label">{it.t}</span>
                {it.badge && (
                  <span className={"np-nav-badge " + (it.badge.cls || "")}>{it.badge.v}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="np-sidebar-foot">
        <div className="np-sidebar-status">
          <div className="np-sidebar-status-line">
            <span className="np-status-dot"></span> Sistema online · 99.98%
          </div>
          <div className="np-sidebar-status-line" style={{ color: "var(--np-text-faint)", marginTop: 2 }}>
            us-east-1 · 38ms latência
          </div>
        </div>
      </div>
    </aside>
  );
}

/* ============================================================
   TOPBAR
   ============================================================ */
function Topbar({ profile, onOpenPalette, onLogout }) {
  const [theme, setTheme] = aS(localStorage.getItem("nx_admin_theme") || "dark");
  const [notifs, setNotifs] = aS([]);
  const [notifOpen, setNotifOpen] = aS(false);
  const [profileOpen, setProfileOpen] = aS(false);
  const [stats, setStats] = aS({ online: 0, today_dep: 0, today_dep_delta: 0 });

  aE(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("nx_admin_theme", theme);
  }, [theme]);

  aE(() => {
    let mounted = true;
    (async () => {
      try {
        const ov = window.AdminService ? await window.AdminService.fetchOverview() : null;
        if (mounted && ov) {
          setStats({
            online: ov.users_total || 0,
            today_dep: ov.deposits_today || 0,
            today_dep_delta: ov.dep_delta_pct || 0,
          });
        }
      } catch (e) {}
      // Notifications: fetch broadcasts + pending items
      try {
        const sb = window.NX?.getSupabase?.();
        if (sb) {
          const [{ data: deps }, { data: ws }] = await Promise.all([
            sb.from("deposits").select("id, amount, created_at").eq("status", "pending").order("created_at", { ascending: false }).limit(3),
            sb.from("payouts").select("id, amount, requested_at").eq("status", "pending").order("requested_at", { ascending: false }).limit(3),
          ]);
          const items = [];
          (deps || []).forEach(d => items.push({
            t: `Depósito de ${fmtMoney(d.amount)} aguarda aprovação`, time: d.created_at, type: "dep",
          }));
          (ws || []).forEach(w => items.push({
            t: `Saque de ${fmtMoney(w.amount)} aguarda aprovação`, time: w.requested_at, type: "wd",
          }));
          items.sort((a, b) => new Date(b.time) - new Date(a.time));
          if (mounted) setNotifs(items.slice(0, 8));
        }
      } catch (e) {}
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <header className="np-topbar">
      <div className="np-search">
        <span className="np-search-ic">{AI.search({ w: 16, h: 16 })}</span>
        <input placeholder="Buscar usuários, ordens, transações…" onFocus={onOpenPalette}/>
        <span className="np-search-kbd">⌘K</span>
      </div>

      <div className="np-tb-spacer"></div>

      <div className="np-tb-stats">
        <div className="np-tb-stat">
          <div className="np-tb-stat-lbl">Usuários online</div>
          <div className="np-tb-stat-val">
            <span className="np-status-dot"></span> {fmtNum(stats.online)}
          </div>
        </div>
        <div className="np-tb-stat">
          <div className="np-tb-stat-lbl">Depósitos hoje</div>
          <div className="np-tb-stat-val">
            {fmtMoney(stats.today_dep)}
            <span className={stats.today_dep_delta >= 0 ? "up" : "dn"} style={{ fontSize: 11 }}>
              {fmtPct(stats.today_dep_delta)}
            </span>
          </div>
        </div>
      </div>

      <div className="np-tb-divider"></div>

      <button className="np-icon-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "Tema claro" : "Tema escuro"}>
        {theme === "dark" ? AI.sun() : AI.moon()}
      </button>

      <div style={{ position: "relative" }}>
        <button className="np-icon-btn" onClick={() => setNotifOpen(v => !v)} title="Notificações">
          {AI.bell2()}
          {notifs.length > 0 && <span className="badge"></span>}
        </button>
        {notifOpen && (
          <NotificationsPanel notifs={notifs} onClose={() => setNotifOpen(false)}/>
        )}
      </div>

      <div className="np-tb-divider"></div>

      <div style={{ position: "relative" }}>
        <button className="np-tb-profile" onClick={() => setProfileOpen(v => !v)}>
          <div className="np-tb-avatar">{initials(profile?.full_name || profile?.email)}</div>
          <div>
            <div className="np-tb-prof-name">{(profile?.full_name || "").split(" ")[0] || "Admin"}</div>
            <div className="np-tb-prof-role">{profile?.role || "admin"}</div>
          </div>
          {AI.chevD({ w: 14, h: 14 })}
        </button>
        {profileOpen && <ProfileMenu profile={profile} onLogout={onLogout} onClose={() => setProfileOpen(false)}/>}
      </div>
    </header>
  );
}

function NotificationsPanel({ notifs, onClose }) {
  aE(() => {
    const h = (e) => { if (!e.target.closest?.("[data-notifs]")) onClose(); };
    setTimeout(() => document.addEventListener("click", h), 0);
    return () => document.removeEventListener("click", h);
  }, []);
  return (
    <div data-notifs style={{
      position: "absolute", top: "calc(100% + 8px)", right: 0, width: 360,
      background: "var(--np-bg-2)", border: "1px solid var(--np-border-2)",
      borderRadius: 12, padding: 10, zIndex: 30,
      boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
    }}>
      <div style={{ padding: "8px 10px 12px", display: "flex", justifyContent: "space-between" }}>
        <div style={{ fontWeight: 600, fontSize: 13.5 }}>Notificações</div>
        <span className="np-pill">{notifs.length}</span>
      </div>
      {notifs.length === 0 ? (
        <div style={{ padding: 30, textAlign: "center", fontSize: 12.5, color: "var(--np-text-mute)" }}>
          Nenhuma pendência. Tudo em ordem. ✓
        </div>
      ) : notifs.map((n, i) => (
        <div key={i} className="np-feed-item" style={{ padding: "10px 10px", borderRadius: 8 }}>
          <div className="np-feed-ic" style={{
            background: n.type === "wd" ? "var(--np-red-soft)" : "var(--np-amber-soft)",
            color: n.type === "wd" ? "var(--np-red)" : "var(--np-amber)",
          }}>{n.type === "wd" ? AI.withdraw({ w: 16, h: 16 }) : AI.deposit({ w: 16, h: 16 })}</div>
          <div className="np-feed-text">
            <div style={{ fontSize: 12.5, fontWeight: 500 }}>{n.t}</div>
            <div style={{ fontSize: 11, color: "var(--np-text-faint)" }}>{fmtAgo(n.time)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProfileMenu({ profile, onLogout, onClose }) {
  aE(() => {
    const h = (e) => { if (!e.target.closest?.("[data-prof]")) onClose(); };
    setTimeout(() => document.addEventListener("click", h), 0);
    return () => document.removeEventListener("click", h);
  }, []);
  return (
    <div data-prof style={{
      position: "absolute", top: "calc(100% + 8px)", right: 0, width: 240,
      background: "var(--np-bg-2)", border: "1px solid var(--np-border-2)",
      borderRadius: 12, padding: 6, zIndex: 30,
      boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
    }}>
      <div style={{ padding: 12, display: "flex", gap: 10, alignItems: "center" }}>
        <div className="np-avatar" style={{ background: avatarBg(profile?.email || "x") }}>
          {initials(profile?.full_name || profile?.email)}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {profile?.full_name || "Admin"}
          </div>
          <div style={{ fontSize: 11, color: "var(--np-text-faint)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {profile?.email}
          </div>
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--np-border)", paddingTop: 6 }}>
        <button className="np-palette-item" style={{ width: "100%" }} onClick={() => window.location.href = "Ferox.html"}>
          {AI.globe({ w: 16, h: 16 })} Voltar ao app
        </button>
        <button className="np-palette-item" style={{ width: "100%", color: "var(--np-red)" }} onClick={onLogout}>
          {AI.block({ w: 16, h: 16 })} Sair
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   COMMAND PALETTE
   ============================================================ */
function CommandPalette({ open, onClose, onNav }) {
  const [q, setQ] = aS("");
  const [sel, setSel] = aS(0);
  const inputRef = aR(null);

  const items = aM(() => {
    const list = [];
    ADMIN_NAV.forEach(grp => grp.items.forEach(it => list.push({ ...it, group: grp.group })));
    list.push(
      { id: "act:export", t: "Exportar dados (CSV)", ic: "download", group: "Ações" },
      { id: "act:broadcast", t: "Enviar broadcast", ic: "bell", group: "Ações" },
      { id: "act:refresh", t: "Atualizar dados", ic: "refresh", group: "Ações" },
    );
    if (!q.trim()) return list;
    const Q = q.toLowerCase();
    return list.filter(x => x.t.toLowerCase().includes(Q));
  }, [q]);

  aE(() => {
    if (open) {
      setQ(""); setSel(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  aE(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") { e.preventDefault(); setSel(s => Math.min(items.length - 1, s + 1)); }
      else if (e.key === "ArrowUp")   { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
      else if (e.key === "Enter")     {
        e.preventDefault();
        const it = items[sel]; if (it) { onNav(it.id); onClose(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, sel, onClose, onNav]);

  if (!open) return null;

  // Group items
  const groups = {};
  items.forEach((it, i) => {
    (groups[it.group] = groups[it.group] || []).push({ ...it, _idx: i });
  });

  return (
    <div className="np-palette-back" onClick={onClose}>
      <div className="np-palette" onClick={e => e.stopPropagation()}>
        <input ref={inputRef} className="np-palette-input"
               placeholder="Buscar comandos, páginas, ações…"
               value={q} onChange={e => { setQ(e.target.value); setSel(0); }}/>
        <div className="np-palette-list">
          {items.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "var(--np-text-mute)" }}>
              Nada encontrado para "{q}"
            </div>
          ) : Object.entries(groups).map(([g, list]) => (
            <div key={g}>
              <div className="np-palette-group-label">{g}</div>
              {list.map(it => (
                <button key={it.id}
                        className={"np-palette-item " + (it._idx === sel ? "active" : "")}
                        onClick={() => { onNav(it.id); onClose(); }}>
                  <span className="np-palette-item-ic">{AI[it.ic]?.({ w: 18, h: 18 })}</span>
                  {it.t}
                  {it._idx === 0 && <span className="np-palette-item-kbd">↵</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.AdminSidebar = Sidebar;
window.AdminTopbar = Topbar;
window.AdminPalette = CommandPalette;
