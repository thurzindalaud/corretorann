/* ============================================================
   FEROX — Player auth (login / register)
   Uses window.NX.signInEmail / signUpEmail.
   ============================================================ */

const { useState: paS, useEffect: paE } = React;

// Country list (short)
const PL_COUNTRIES = [
  { c: "BR", n: "Brasil" }, { c: "PT", n: "Portugal" }, { c: "AR", n: "Argentina" },
  { c: "MX", n: "México" }, { c: "CL", n: "Chile" }, { c: "CO", n: "Colômbia" },
  { c: "ES", n: "Espanha" }, { c: "US", n: "Estados Unidos" }, { c: "OT", n: "Outro" },
];

/* Fake live trades feed (premium social proof) */
const LIVE_FEED = [
  { n: "Lucas",   pair: "BTC/USD",   pnl: "+$ 1.247", c: "linear-gradient(135deg,#00d68f,#00b878)" },
  { n: "Carol",   pair: "EUR/USD",   pnl: "+$ 386",   c: "linear-gradient(135deg,#41d4ff,#1a8fcc)" },
  { n: "Rafael",  pair: "GBP/JPY",   pnl: "+$ 2.118", c: "linear-gradient(135deg,#8b5cf6,#6d3fd1)" },
  { n: "Diego",   pair: "XAU/USD",   pnl: "+$ 642",   c: "linear-gradient(135deg,#f5b94a,#d99a2a)" },
  { n: "Patrícia",pair: "SOL/USD",   pnl: "+$ 894",   c: "linear-gradient(135deg,#ff4d6d,#cc2e50)" },
  { n: "Bianca",  pair: "ETH/USD",   pnl: "+$ 1.518", c: "linear-gradient(135deg,#00d68f,#00b878)" },
];

function LiveFeed() {
  const [items, setItems] = paS(() => LIVE_FEED.slice(0, 4));
  paE(() => {
    let i = 4;
    const id = setInterval(() => {
      setItems(prev => {
        const next = LIVE_FEED[i % LIVE_FEED.length];
        i++;
        return [next, ...prev.slice(0, 3)];
      });
    }, 4200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="pl-feed">
      <div className="pl-feed-title"><span className="pl-feed-dot"></span> Operações ao vivo</div>
      {items.map((it, k) => (
        <div className="pl-feed-item" key={it.n + k} style={{ animationDelay: `${k * 60}ms` }}>
          <div className="pl-feed-avatar" style={{ background: it.c }}>{it.n.charAt(0)}</div>
          <div>
            <div className="pl-feed-name">{it.n} {it.n.length > 5 ? "" : "."}</div>
            <div className="pl-feed-sub">{it.pair} · agora</div>
          </div>
          <div className="pl-feed-pnl">{it.pnl}</div>
        </div>
      ))}
    </div>
  );
}

function AuthSide() {
  return (
    <div className="pl-auth-side">
      <div className="pl-auth-side-head">
        <a href="index.html" className="pl-logo">
          <span className="pl-logo-mark"></span> FEROX
        </a>
        <h2>O mercado global,<br/><em>na velocidade da luz.</em></h2>
        <p>Junte-se a mais de 847 mil traders que operam forex, cripto e commodities com execução em 38ms.</p>
      </div>
      <LiveFeed/>
      <div className="pl-auth-side-foot">
        <span className="pl-trust"><span className="pl-trust-strong">$2.4B+</span> volume</span>
        <span className="pl-trust"><span className="pl-trust-strong">200+</span> ativos</span>
        <span className="pl-trust"><span className="pl-trust-strong">142</span> países</span>
      </div>
    </div>
  );
}

/* ===== LOGIN ===== */
function PlayerLogin({ onSuccess, onGoRegister, onGoForgot }) {
  const [email, setEmail] = paS("");
  const [pwd, setPwd] = paS("");
  const [busy, setBusy] = paS(false);
  const [err, setErr] = paS(null);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const { session } = await window.NX.signInEmail({ email, password: pwd });
      onSuccess(session);
    } catch (ex) {
      const m = ex?.message || "Erro ao entrar";
      setErr(m.includes("Invalid") ? "Email ou senha incorretos." : m);
    }
    setBusy(false);
  };

  return (
    <div className="pl-auth">
      <AuthSide/>
      <div className="pl-auth-form">
        <div className="pl-form-head">
          <div className="pl-form-eyebrow">Entrar</div>
          <h1>Bem-vindo de volta.</h1>
          <p>Acesse sua conta para continuar operando.</p>
        </div>

        {err && <div className="pl-err">{err}</div>}

        <form onSubmit={submit}>
          <div className="pl-field">
            <label className="pl-label">Email</label>
            <input className="pl-input" type="email" value={email}
                   onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoFocus/>
          </div>
          <div className="pl-field">
            <label className="pl-label" style={{ display: "flex", justifyContent: "space-between" }}>
              Senha <span className="pl-link" onClick={onGoForgot}>Esqueci minha senha</span>
            </label>
            <input className="pl-input" type="password" value={pwd}
                   onChange={e=>setPwd(e.target.value)} placeholder="••••••••" required/>
          </div>
          <button type="submit" className="pl-btn pl-btn-primary pl-btn-block"
                  disabled={busy || !email || !pwd}>
            {busy ? <><span className="pl-loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Entrando…</> : "Entrar"}
          </button>
        </form>

        <div className="pl-form-foot">
          Ainda não tem conta? <span className="pl-link" onClick={onGoRegister}>Criar conta grátis</span>
        </div>

        <div className="pl-aff-link">
          <span>É <strong>afiliado</strong> da Ferox?</span>
          <a href="Ferox.html">Acessar painel →</a>
        </div>
      </div>
    </div>
  );
}

/* ===== REGISTER ===== */
function PlayerRegister({ onSuccess, onGoLogin }) {
  const [fullName, setFullName] = paS("");
  const [email, setEmail] = paS("");
  const [pwd, setPwd] = paS("");
  const [country, setCountry] = paS("BR");
  const [agreed, setAgreed] = paS(false);
  const [busy, setBusy] = paS(false);
  const [err, setErr] = paS(null);

  // Password strength (4 segments)
  const strength = (() => {
    let s = 0;
    if (pwd.length >= 6) s++;
    if (pwd.length >= 10) s++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s++;
    if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) s++;
    return s;
  })();
  const strengthLabels = ["Fraca", "Razoável", "Boa", "Forte", "Muito forte"];
  const strengthColors = ["var(--pl-red)", "var(--pl-amber)", "var(--pl-cyan)", "var(--pl-green)", "var(--pl-green)"];

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !agreed) return;
    setBusy(true); setErr(null);
    try {
      const data = await window.NX.signUpEmail({ email, password: pwd, fullName, country });
      // After signup the session is set automatically. Mark onboarding pending.
      try { localStorage.removeItem("nx_onb_done"); } catch (e) {}
      onSuccess(data.session);
    } catch (ex) {
      const m = ex?.message || "Erro ao criar conta";
      setErr(
        m.includes("already") ? "Este email já está cadastrado. Faça login." :
        m.includes("confirmation") ? "Conta criada — mas precisamos confirmar seu email. Verifique sua caixa de entrada."
        : m
      );
    }
    setBusy(false);
  };

  return (
    <div className="pl-auth">
      <AuthSide/>
      <div className="pl-auth-form">
        <div className="pl-form-head">
          <div className="pl-form-eyebrow">Criar conta</div>
          <h1>Comece em 60 segundos.</h1>
          <p>Demo gratuita com $50.000. Sem cartão de crédito.</p>
        </div>

        {err && <div className="pl-err">{err}</div>}

        <form onSubmit={submit}>
          <div className="pl-field">
            <label className="pl-label">Nome completo</label>
            <input className="pl-input" type="text" value={fullName}
                   onChange={e=>setFullName(e.target.value)} placeholder="Seu nome" required autoFocus/>
          </div>
          <div className="pl-row">
            <div className="pl-field">
              <label className="pl-label">Email</label>
              <input className="pl-input" type="email" value={email}
                     onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required/>
            </div>
            <div className="pl-field">
              <label className="pl-label">País</label>
              <select className="pl-input" value={country} onChange={e=>setCountry(e.target.value)}>
                {PL_COUNTRIES.map(c => <option key={c.c} value={c.c}>{c.n}</option>)}
              </select>
            </div>
          </div>
          <div className="pl-field">
            <label className="pl-label">Senha</label>
            <input className="pl-input" type="password" value={pwd}
                   onChange={e=>setPwd(e.target.value)} placeholder="Mínimo 6 caracteres" minLength="6" required/>
            {pwd && (
              <>
                <div className="pl-strength">
                  {[0,1,2,3].map(i => (
                    <div key={i} className="pl-strength-seg"
                         style={{ background: i < strength ? strengthColors[strength-1] : "var(--pl-border-strong)" }}></div>
                  ))}
                </div>
                <div className="pl-strength-hint" style={{ color: strengthColors[Math.max(0, strength-1)] }}>
                  Força: {strengthLabels[Math.max(0, strength-1)]}
                </div>
              </>
            )}
          </div>

          <div className="pl-check-row">
            <input type="checkbox" id="pl-agree" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/>
            <label htmlFor="pl-agree">
              Confirmo ter 18 anos ou mais e concordo com os <a href="#">Termos de Uso</a> e a <a href="#">Política de Privacidade</a>.
            </label>
          </div>

          <button type="submit" className="pl-btn pl-btn-primary pl-btn-block"
                  disabled={busy || !email || !pwd || !fullName || !agreed}>
            {busy ? <><span className="pl-loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Criando conta…</> : "Criar conta grátis"}
          </button>
        </form>

        <div className="pl-form-foot">
          Já tem conta? <span className="pl-link" onClick={onGoLogin}>Entrar</span>
        </div>

        <div className="pl-aff-link">
          <span>Quer ganhar <strong>RevShare de até 70%</strong> indicando traders?</span>
          <a href="Ferox.html">Programa de afiliados →</a>
        </div>
      </div>
    </div>
  );
}

/* ===== FORGOT ===== */
function PlayerForgot({ onGoLogin }) {
  const [email, setEmail] = paS("");
  const [busy, setBusy] = paS(false);
  const [sent, setSent] = paS(false);
  const [err, setErr] = paS(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await window.NX.resetPassword(email);
      setSent(true);
    } catch (ex) {
      setErr(ex?.message || "Erro ao enviar email");
    }
    setBusy(false);
  };

  return (
    <div className="pl-auth">
      <AuthSide/>
      <div className="pl-auth-form">
        <div className="pl-form-head">
          <div className="pl-form-eyebrow">Recuperar senha</div>
          <h1>Esqueceu a senha?</h1>
          <p>Vamos enviar um link para você criar uma nova.</p>
        </div>

        {sent ? (
          <>
            <div className="pl-err" style={{ background: "rgba(0,214,143,0.08)", borderColor: "rgba(0,214,143,0.22)", color: "var(--pl-green)" }}>
              ✓ Email enviado para <strong>{email}</strong>. Confira sua caixa de entrada.
            </div>
            <button onClick={onGoLogin} className="pl-btn pl-btn-ghost pl-btn-block">Voltar para login</button>
          </>
        ) : (
          <form onSubmit={submit}>
            {err && <div className="pl-err">{err}</div>}
            <div className="pl-field">
              <label className="pl-label">Email da conta</label>
              <input className="pl-input" type="email" value={email}
                     onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoFocus/>
            </div>
            <button type="submit" className="pl-btn pl-btn-primary pl-btn-block" disabled={busy || !email}>
              {busy ? "Enviando…" : "Enviar link de recuperação"}
            </button>
          </form>
        )}

        <div className="pl-form-foot">
          <span className="pl-link" onClick={onGoLogin}>← Voltar para login</span>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { PlayerLogin, PlayerRegister, PlayerForgot });
