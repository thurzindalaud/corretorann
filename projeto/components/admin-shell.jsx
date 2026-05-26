// components/admin-shell.jsx
// Standalone admin portal shell: sidebar + routing. Reuses existing AdminPanel sections.

const aS = React.useState;
const aE = React.useEffect;

const ADMIN_NAV = [
  { id: "overview",   label: "Visão Geral",   icon: "📊" },
  { id: "users",      label: "Usuários",      icon: "👥" },
  { id: "financial",  label: "Financeiro",    icon: "💳", group: "Financeiro" },
  { id: "deposits",   label: "Depósitos",     icon: "↓",  sub: "financial" },
  { id: "payouts",    label: "Saques",        icon: "↑",  sub: "financial" },
  { id: "affiliates", label: "Afiliados",     icon: "🤝" },
  { id: "operations", label: "Operações",     icon: "📈" },
  { id: "kyc",        label: "KYC",           icon: "🪪" },
  { id: "broadcast",  label: "Notificações",  icon: "📢" },
  { id: "settings",   label: "Configurações", icon: "⚙️" },
  { id: "logs",       label: "Auditoria",     icon: "📜" },
];

function AdminShell({ profile, onLogout }) {
  const [active, setActive] = aS(localStorage.getItem("nx_admin_route") || "overview");
  const [theme, setTheme] = aS(localStorage.getItem("nx_admin_theme") || "dark");

  aE(() => { localStorage.setItem("nx_admin_route", active); }, [active]);
  aE(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("nx_admin_theme", theme);
  }, [theme]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)", color: "var(--text)" }}>
      {/* Sidebar */}
      <aside style={{
        width: 248, background: "var(--surface)", borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column", height: "100vh", position: "sticky", top: 0,
      }}>
        <div style={{ padding: "20px 18px 14px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid var(--border)" }}>
          <div style={{ width: 30, height: 30, borderRadius: 7,
                        background: "linear-gradient(135deg, #228a75, #1a6c5b)",
                        color: "#fff", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 14 }}>A</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".05em" }}>FEROX · ADMIN</div>
            <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{profile?.role}</div>
          </div>
        </div>

        <nav style={{ flex: 1, overflowY: "auto", padding: "10px 10px" }}>
          {ADMIN_NAV.map(it => {
            const isActive = active === it.id;
            return (
              <button key={it.id} onClick={() => setActive(it.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 12, width: "100%",
                  padding: "10px 12px", borderRadius: 8, marginBottom: 2,
                  fontSize: 13.5, fontWeight: isActive ? 600 : 400,
                  color: isActive ? "var(--text)" : "var(--text-muted)",
                  background: isActive ? "var(--bg-muted)" : "transparent",
                  border: "none", cursor: "pointer", textAlign: "left",
                }}>
                <span style={{ fontSize: 14, width: 16, textAlign: "center" }}>{it.icon}</span>
                <span style={{ flex: 1 }}>{it.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ borderTop: "1px solid var(--border)", padding: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 4px" }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%",
                          background: "linear-gradient(135deg,#0f1623,#3b4a66)",
                          color: "#fff", display: "grid", placeItems: "center",
                          fontWeight: 600, fontSize: 12 }}>
              {(profile?.full_name || profile?.email || "??").slice(0,2).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {profile?.full_name || profile?.email?.split("@")[0]}
              </div>
              <div style={{ fontSize: 10.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {profile?.email}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "Modo claro" : "Modo escuro"}
              style={{ flex: 1, padding: "8px 0", fontSize: 11, color: "var(--text-muted)",
                       background: "var(--bg-muted)", border: "none", borderRadius: 6, cursor: "pointer" }}>
              {theme === "dark" ? "☀ Claro" : "🌙 Escuro"}
            </button>
            <button onClick={onLogout}
              style={{ flex: 1, padding: "8px 0", fontSize: 11, color: "var(--red)",
                       background: "var(--bg-muted)", border: "none", borderRadius: 6, cursor: "pointer" }}>
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, padding: "28px 32px", overflow: "auto" }}>
        <AdminContent active={active} profile={profile}/>
      </main>
    </div>
  );
}

function AdminContent({ active, profile }) {
  // Reuse sections from the existing admin-panel.jsx
  const AP = window.AdminPanelSections || {};

  // Lazy require — until turn 3 builds these out, fall back to placeholders
  switch (active) {
    case "overview":   return AP.Overview     ? <AP.Overview/>     : <Placeholder title="Visão Geral"/>;
    case "users":      return AP.Users        ? <AP.Users/>        : <Placeholder title="Usuários"/>;
    case "deposits":   return AP.Deposits     ? <AP.Deposits/>     : <Placeholder title="Depósitos"/>;
    case "payouts":    return AP.Payouts      ? <AP.Payouts/>      : <Placeholder title="Saques"/>;
    case "affiliates": return AP.Affiliates   ? <AP.Affiliates/>   : <Placeholder title="Afiliados"/>;
    case "operations": return AP.Operations ? <AP.Operations/> : <ComingSoon title="Operações realtime" desc="Trades sendo executados agora, lucro/prejuízo da casa, filtros por ativo." />;
    case "kyc":        return AP.Kyc        ? <AP.Kyc/>        : <ComingSoon title="Verificação KYC" desc="Aprovar/rejeitar documentos enviados pelos usuários." />;
    case "broadcast":  return AP.Broadcast  ? <AP.Broadcast/>  : <ComingSoon title="Notificações em massa" desc="Enviar mensagem para todos os usuários, afiliados ou VIPs." />;
    case "settings":   return AP.Settings   ? <AP.Settings/>   : <ComingSoon title="Configurações da plataforma" desc="Min depósito, max trade, payout padrão, abrir/fechar cadastros." />;
    case "logs":       return AP.Logs       ? <AP.Logs/>       : <ComingSoon title="Logs de auditoria" desc="Toda ação financeira de admin é registrada aqui." />;
    case "financial":  return <Placeholder title="Financeiro"/>;
    default:           return <Placeholder title="Em construção"/>;
  }
}

function Placeholder({ title }) {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 6px" }}>{title}</h1>
      <p style={{ color: "var(--text-muted)", margin: 0 }}>Seção disponível.</p>
    </div>
  );
}
function ComingSoon({ title, desc }) {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: "0 0 6px" }}>{title}</h1>
      <p style={{ color: "var(--text-muted)", margin: "0 0 22px", maxWidth: 640, lineHeight: 1.55 }}>{desc}</p>
      <div className="card" style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🚧</div>
        <div style={{ fontSize: 13 }}>Esta seção será construída no próximo turno.</div>
        <div style={{ fontSize: 11.5, marginTop: 6, color: "var(--text-subtle)" }}>
          Backend (SQL + RPCs) já está pronto.
        </div>
      </div>
    </div>
  );
}

window.AdminShell = AdminShell;
