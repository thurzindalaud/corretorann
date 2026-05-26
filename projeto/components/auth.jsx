// Affiliate auth screens — Login, Register, Forgot, EmailConfirm
// Premium dark redesign matching landing.css aesthetic (.pl-* class system).
// Loaded in Ferox.html. Exposes window.AuthScreens.

const Lucide = window.Lucide || {};

function AffLogo({ size = 30 }) {
  return (
    <a href="index.html" style={{ display: "inline-flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
      <span style={{
        width: size, height: size, borderRadius: size * 0.28,
        background: "var(--ferox-mark) center/contain no-repeat",
        boxShadow: "var(--ferox-mark-glow)",
        display: "inline-block", flexShrink: 0,
      }}/>
      <span style={{
        fontFamily: '"Inter Tight","Inter",sans-serif',
        fontWeight: 700, fontSize: size * 0.6, letterSpacing: "-0.01em",
        color: "var(--pl-text)",
      }}>FEROX</span>
    </a>
  );
}

function AuthSideAff() {
  // Live affiliate earnings feed — premium social proof
  const items = [
    { n: "Rafael",   c: "linear-gradient(135deg,#8b5cf6,#6d3fd1)", pair: "Comissão FTD",     v: "+$ 218" },
    { n: "Carolina", c: "linear-gradient(135deg,#41d4ff,#1a8fcc)", pair: "Comissão RevShare", v: "+$ 642" },
    { n: "Diego",    c: "linear-gradient(135deg,#f5b94a,#d99a2a)", pair: "Comissão FTD",     v: "+$ 89"  },
    { n: "Bianca",   c: "linear-gradient(135deg,#00d68f,#00b878)", pair: "Comissão RevShare", v: "+$ 318" },
  ];
  return (
    <div className="pl-auth-side">
      <div className="pl-auth-side-head">
        <AffLogo size={32}/>
        <h2 style={{ marginTop: 28 }}>
          Promova a Ferox.<br/><em>Construa renda recorrente.</em>
        </h2>
        <p>
          Programa de afiliados com RevShare vitalício de até 70%, painel completo
          em tempo real e pagamentos sem burocracia.
        </p>
      </div>

      <div className="pl-feed">
        <div className="pl-feed-title"><span className="pl-feed-dot"></span> Comissões em tempo real</div>
        {items.map((it, k) => (
          <div className="pl-feed-item" key={k} style={{ animationDelay: `${k * 80}ms` }}>
            <div className="pl-feed-avatar" style={{ background: it.c }}>{it.n.charAt(0)}</div>
            <div>
              <div className="pl-feed-name">{it.n}</div>
              <div className="pl-feed-sub">{it.pair} · agora</div>
            </div>
            <div className="pl-feed-pnl">{it.v}</div>
          </div>
        ))}
      </div>

      <div className="pl-auth-side-foot">
        <span className="pl-trust"><span className="pl-trust-strong">70%</span> RevShare</span>
        <span className="pl-trust"><span className="pl-trust-strong">2 níveis</span> sub-aff</span>
        <span className="pl-trust"><span className="pl-trust-strong">$20</span> min. saque</span>
      </div>
    </div>
  );
}

function Shell({ children }) {
  return (
    <div className="pl-root">
      <div className="pl-amb"></div>
      <div className="pl-grid"></div>
      <header className="pl-topbar">
        <AffLogo/>
        <a href="index.html" className="pl-topbar-back">← Voltar para o site</a>
      </header>
      <main className="pl-main">
        <div className="pl-auth">
          <AuthSideAff/>
          <div className="pl-auth-form">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function PasswordField({ value, onChange, placeholder, id, autoComplete }) {
  const [show, setShow] = React.useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input id={id} className="pl-input" type={show ? "text" : "password"}
             value={value} onChange={onChange} placeholder={placeholder}
             autoComplete={autoComplete} required
             style={{ paddingRight: 44 }}/>
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar" : "Mostrar"}
              style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                       padding: 6, color: "var(--pl-text-subtle)",
                       background: "none", border: "none", cursor: "pointer" }}>
        {show ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>
          </svg>
        )}
      </button>
    </div>
  );
}

/* ===================== LOGIN ===================== */
function LoginScreen({ onLogin, onGoRegister, onGoForgot }) {
  const [email, setEmail] = React.useState("");
  const [pwd, setPwd] = React.useState("");
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const valid = email.includes("@") && pwd.length >= 4;

  const submit = async (e) => {
    e.preventDefault(); if (!valid || busy) return;
    setBusy(true); setErr("");
    try {
      await window.NX.signInEmail({ email, password: pwd });
      onLogin();
    } catch (ex) {
      const m = ex?.message || "Erro ao entrar";
      setErr(m.toLowerCase().includes("invalid") ? "Email ou senha incorretos." : m);
    } finally { setBusy(false); }
  };

  return (
    <Shell>
      <div className="pl-form-head">
        <div className="pl-form-eyebrow">Painel de afiliados</div>
        <h1>Entrar no painel.</h1>
        <p>Acesse sua conta de afiliado para ver comissões, indicações e métricas em tempo real.</p>
      </div>

      {err && <div className="pl-err">{err}</div>}

      <form onSubmit={submit}>
        <div className="pl-field">
          <label className="pl-label" htmlFor="aff-email">Email</label>
          <input id="aff-email" className="pl-input" type="email" value={email}
                 onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" autoFocus required/>
        </div>
        <div className="pl-field">
          <label className="pl-label" htmlFor="aff-pwd" style={{ display: "flex", justifyContent: "space-between" }}>
            Senha
            <span className="pl-link" onClick={onGoForgot}>Esqueci minha senha</span>
          </label>
          <PasswordField id="aff-pwd" value={pwd} onChange={e => setPwd(e.target.value)}
                         placeholder="••••••••" autoComplete="current-password"/>
        </div>
        <button type="submit" className="pl-btn pl-btn-primary pl-btn-block" disabled={!valid || busy}>
          {busy ? (
            <><span className="pl-loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Entrando…</>
          ) : "Entrar no painel"}
        </button>
      </form>

      <div className="pl-form-foot">
        Não tem uma conta de afiliado?{" "}
        <span className="pl-link" onClick={onGoRegister}>Cadastre-se agora</span>
      </div>

      <div className="pl-aff-link">
        <span>É <strong>jogador</strong> ou quer abrir uma conta para operar?</span>
        <a href="play.html">Acessar plataforma →</a>
      </div>
    </Shell>
  );
}

/* ===================== REGISTER ===================== */
function RegisterScreen({ onRegister, onGoLogin }) {
  const [form, setForm] = React.useState({ name: "", email: "", pwd: "", country: "BR", agree: false });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sentEmail, setSentEmail] = React.useState(null);
  const valid = form.name.length > 1 && form.email.includes("@") && form.pwd.length >= 6 && form.agree;

  // Password strength bar
  const strength = (() => {
    let s = 0;
    if (form.pwd.length >= 6) s++;
    if (form.pwd.length >= 10) s++;
    if (/[A-Z]/.test(form.pwd) && /[a-z]/.test(form.pwd)) s++;
    if (/\d/.test(form.pwd) && /[^A-Za-z0-9]/.test(form.pwd)) s++;
    return s;
  })();
  const sLabels = ["Fraca", "Razoável", "Boa", "Forte", "Muito forte"];
  const sColors = ["var(--pl-red)", "var(--pl-amber)", "var(--pl-cyan)", "var(--pl-green)", "var(--pl-green)"];

  const submit = async (e) => {
    e.preventDefault(); if (!valid || busy) return;
    setBusy(true); setErr("");
    try {
      await window.NX.signUpEmail({ email: form.email, password: form.pwd, fullName: form.name, country: form.country });
      setSentEmail(form.email);
    } catch (ex) {
      const m = ex?.message || "Erro ao criar conta";
      setErr(
        m.toLowerCase().includes("already") || m.toLowerCase().includes("registered")
          ? "Este email já está cadastrado. Faça login." : m
      );
    } finally { setBusy(false); }
  };

  if (sentEmail) return <EmailConfirmScreen email={sentEmail} onGoLogin={onGoLogin}/>;

  return (
    <Shell>
      <div className="pl-form-head">
        <div className="pl-form-eyebrow">Cadastro de afiliado</div>
        <h1>Comece a ganhar agora.</h1>
        <p>Receba até <strong style={{ color: "var(--pl-green)" }}>70% de RevShare vitalício</strong> sobre cada trader que indicar.</p>
      </div>

      {err && <div className="pl-err">{err}</div>}

      <form onSubmit={submit}>
        <div className="pl-field">
          <label className="pl-label">Nome completo</label>
          <input className="pl-input" value={form.name} onChange={e => set("name", e.target.value)} placeholder="Seu nome" required autoFocus/>
        </div>
        <div className="pl-row">
          <div className="pl-field">
            <label className="pl-label">Email</label>
            <input className="pl-input" type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="seu@email.com" required/>
          </div>
          <div className="pl-field">
            <label className="pl-label">País</label>
            <select className="pl-input" value={form.country} onChange={e => set("country", e.target.value)}>
              <option value="BR">Brasil</option>
              <option value="PT">Portugal</option>
              <option value="ES">Espanha</option>
              <option value="MX">México</option>
              <option value="AR">Argentina</option>
              <option value="CL">Chile</option>
              <option value="CO">Colômbia</option>
              <option value="OT">Outro</option>
            </select>
          </div>
        </div>
        <div className="pl-field">
          <label className="pl-label">Senha</label>
          <PasswordField value={form.pwd} onChange={e => set("pwd", e.target.value)}
                         placeholder="Mínimo 6 caracteres" autoComplete="new-password"/>
          {form.pwd && (
            <>
              <div className="pl-strength">
                {[0,1,2,3].map(i => (
                  <div key={i} className="pl-strength-seg"
                       style={{ background: i < strength ? sColors[strength-1] : "var(--pl-border-strong)" }}/>
                ))}
              </div>
              <div className="pl-strength-hint" style={{ color: sColors[Math.max(0, strength-1)] }}>
                Força: {sLabels[Math.max(0, strength-1)]}
              </div>
            </>
          )}
        </div>

        <div className="pl-check-row">
          <input type="checkbox" id="aff-agree" checked={form.agree} onChange={e => set("agree", e.target.checked)}/>
          <label htmlFor="aff-agree">
            Tenho 18+ anos e concordo com os <a href="#" onClick={e=>e.preventDefault()}>Termos de Uso</a> e a <a href="#" onClick={e=>e.preventDefault()}>Política de Privacidade</a>.
          </label>
        </div>

        <button type="submit" className="pl-btn pl-btn-primary pl-btn-block" disabled={!valid || busy}>
          {busy ? (
            <><span className="pl-loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Criando conta…</>
          ) : "Criar conta de afiliado"}
        </button>
      </form>

      <div className="pl-form-foot">
        Já tem uma conta? <span className="pl-link" onClick={onGoLogin}>Entrar</span>
      </div>

      <div className="pl-aff-link">
        <span>Quer <strong>operar</strong> em vez de afiliar?</span>
        <a href="play.html">Abrir conta na plataforma →</a>
      </div>
    </Shell>
  );
}

/* ===================== FORGOT ===================== */
function ForgotScreen({ onGoLogin }) {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!email.includes("@") || busy) return;
    setBusy(true); setErr("");
    try {
      await window.NX.resetPassword(email);
      setSent(true);
    } catch (ex) {
      setErr(ex?.message || "Erro ao enviar email");
    } finally { setBusy(false); }
  };

  return (
    <Shell>
      <div className="pl-form-head">
        <div className="pl-form-eyebrow">Recuperar senha</div>
        <h1>Esqueceu sua senha?</h1>
        <p>Vamos enviar um link de recuperação para o seu e-mail.</p>
      </div>

      {sent ? (
        <>
          <div className="pl-err" style={{
            background: "rgba(0,214,143,0.08)", borderColor: "rgba(0,214,143,0.22)",
            color: "var(--pl-green)"
          }}>
            ✓ Email enviado para <strong>{email}</strong>. Confira sua caixa de entrada.
          </div>
          <button onClick={onGoLogin} className="pl-btn pl-btn-ghost pl-btn-block">
            Voltar para o login
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          {err && <div className="pl-err">{err}</div>}
          <div className="pl-field">
            <label className="pl-label">Email da conta</label>
            <input className="pl-input" type="email" value={email}
                   onChange={e => setEmail(e.target.value)} placeholder="seu@email.com"
                   required autoFocus/>
          </div>
          <button type="submit" className="pl-btn pl-btn-primary pl-btn-block"
                  disabled={busy || !email.includes("@")}>
            {busy ? "Enviando…" : "Enviar link de recuperação"}
          </button>
        </form>
      )}

      <div className="pl-form-foot">
        <span className="pl-link" onClick={onGoLogin}>← Voltar para login</span>
      </div>
    </Shell>
  );
}

/* ===================== EMAIL CONFIRM ===================== */
function EmailConfirmScreen({ email, onGoLogin }) {
  const [resent, setResent] = React.useState(false);
  const [resending, setResending] = React.useState(false);

  React.useEffect(() => {
    if (!resent) return;
    const id = setTimeout(() => setResent(false), 4000);
    return () => clearTimeout(id);
  }, [resent]);

  const resend = async () => {
    setResending(true);
    try {
      const sb = window.NX.getSupabase();
      if (sb) await sb.auth.resend({ type: "signup", email });
      setResent(true);
    } catch (e) { /* swallow */ }
    setResending(false);
  };

  return (
    <Shell>
      <div style={{ textAlign: "center" }}>
        <div className="pl-success-ic" style={{ margin: "0 auto 24px" }}>
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
        </div>

        <div className="pl-form-eyebrow" style={{ marginBottom: 10 }}>Quase lá</div>
        <h1 style={{ fontFamily: '"Inter Tight","Inter",sans-serif', fontSize: 28, fontWeight: 700,
                     letterSpacing: "-0.025em", lineHeight: 1.1, margin: "0 0 14px",
                     color: "var(--pl-text)" }}>
          Confirme seu email.
        </h1>
        <p style={{ fontSize: 14.5, color: "var(--pl-text-muted)", lineHeight: 1.6, margin: "0 0 28px" }}>
          Enviamos um link de confirmação para<br/>
          <strong style={{ color: "var(--pl-text)" }}>{email}</strong>
        </p>
        <p style={{ fontSize: 13, color: "var(--pl-text-subtle)", lineHeight: 1.55, margin: "0 0 28px" }}>
          Abra seu email e clique no link para ativar sua conta.
          Não esqueça de verificar a pasta de spam.
        </p>

        {resent && (
          <div className="pl-err" style={{
            background: "rgba(0,214,143,0.08)", borderColor: "rgba(0,214,143,0.22)",
            color: "var(--pl-green)"
          }}>
            ✓ Email reenviado
          </div>
        )}

        <button onClick={resend} disabled={resending}
                className="pl-btn pl-btn-ghost pl-btn-block"
                style={{ marginBottom: 10 }}>
          {resending ? "Enviando…" : "Reenviar email de confirmação"}
        </button>
        <button onClick={onGoLogin} className="pl-btn pl-btn-primary pl-btn-block">
          Ir para o login
        </button>
      </div>
    </Shell>
  );
}

window.AuthScreens = { LoginScreen, RegisterScreen, ForgotScreen, EmailConfirmScreen, Logo: AffLogo };
