/* ============================================================
   FEROX — Player onboarding wizard
   Step 1: Profile (phone, experience)
   Step 2: Trading goals
   Step 3: Account type (Demo / Real)
   Step 4 (real path): Deposit
   Step 5: Success → trader room
   ============================================================ */

const { useState: poS, useEffect: poE, useMemo: poM } = React;

const poIco = {
  rocket: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 4l6 6-7 11-9-2 1-9 9-6zM12 12l-2 2"/></svg>,
  candle: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="7" width="4" height="10" rx="1"/><path d="M6 3v18"/><rect x="12" y="9" width="4" height="6" rx="1"/><path d="M14 3v18"/></svg>,
  trophy: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 4h10v5a5 5 0 01-10 0V4zM4 5h3v3a2 2 0 01-3 0V5zM17 5h3v3a2 2 0 01-3 0V5zM10 15h4v3h-4zM8 21h8"/></svg>,
  graph:  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 17l5-5 4 4 8-9"/></svg>,
  shield: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z"/></svg>,
  bolt:   <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>,
  wallet: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M17 15h2"/></svg>,
  play:   <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>,
  check:  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7"/></svg>,
  lock:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>,
  clock:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
};

const STEPS = ["Perfil", "Objetivo", "Conta", "Pronto"];

function Progress({ step, total }) {
  return (
    <div className="pl-onb-progress">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={"pl-onb-progress-bar " + (i < step ? "done" : i === step ? "cur" : "")}></div>
      ))}
    </div>
  );
}

/* ============================================================
   STEP 1 — PROFILE  (phone + experience)
   ============================================================ */
function StepProfile({ profile, data, setData, next }) {
  const [phone, setPhone] = poS(data.phone || "");
  const [experience, setExperience] = poS(data.experience || "");

  const canContinue = experience !== "";

  const submit = (e) => {
    e.preventDefault();
    if (!canContinue) return;
    setData(d => ({ ...d, phone, experience }));
    next();
  };

  return (
    <form onSubmit={submit}>
      <div className="pl-onb-step-label">Passo 1 de 4 · Perfil</div>
      <h2>Olá, <em>{profile?.full_name?.split(" ")[0] || "trader"}</em>. Vamos te conhecer.</h2>
      <p className="pl-onb-lead">
        Em apenas algumas perguntas vamos personalizar sua experiência. Tudo é opcional — exceto o nível de experiência.
      </p>

      <div className="pl-field">
        <label className="pl-label">Telefone (opcional)</label>
        <input className="pl-input" type="tel" value={phone}
               onChange={e=>setPhone(e.target.value)} placeholder="+55 (11) 99999-9999"/>
      </div>

      <div className="pl-field">
        <label className="pl-label">Qual é o seu nível como trader?</label>
        <div className="pl-opts" style={{ marginTop: 8 }}>
          {[
            { v: "novato",        ic: poIco.play,   t: "Sou novato",
              s: "Nunca operei no mercado. Quero aprender com calma." },
            { v: "intermediario", ic: poIco.candle, t: "Tenho alguma experiência",
              s: "Já operei em outras plataformas e conheço o básico." },
            { v: "avancado",      ic: poIco.trophy, t: "Sou trader avançado",
              s: "Opero diariamente e busco execução rápida e payouts altos." },
          ].map(o => (
            <button type="button" key={o.v}
                    className={"pl-opt " + (experience === o.v ? "sel" : "")}
                    onClick={()=>setExperience(o.v)}>
              <div className="pl-opt-ic" style={{
                background: experience === o.v ? "linear-gradient(135deg, rgba(0,214,143,0.2), rgba(0,214,143,0.04))" : "rgba(255,255,255,0.04)",
                color: experience === o.v ? "var(--pl-green)" : "var(--pl-text-muted)",
                border: "1px solid " + (experience === o.v ? "rgba(0,214,143,0.3)" : "var(--pl-border-strong)"),
              }}>{o.ic}</div>
              <div className="pl-opt-body">
                <div className="pl-opt-title">{o.t}</div>
                <p className="pl-opt-sub">{o.s}</p>
              </div>
              <div className="pl-opt-check">{poIco.check}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="pl-onb-nav">
        <span></span>
        <button type="submit" className="pl-btn pl-btn-primary" disabled={!canContinue}>
          Continuar →
        </button>
      </div>
    </form>
  );
}

/* ============================================================
   STEP 2 — GOAL
   ============================================================ */
function StepGoal({ data, setData, next, back }) {
  const [goal, setGoal] = poS(data.goal || "");

  const goals = [
    { v: "renda",     ic: poIco.wallet, t: "Renda extra",        s: "Operar consistentemente em horários livres para complementar a renda." },
    { v: "carreira",  ic: poIco.trophy, t: "Carreira como trader",s: "Tornar a operação de mercado meu trabalho principal a médio prazo." },
    { v: "aprender",  ic: poIco.graph,  t: "Aprender e treinar",  s: "Estudar análise técnica e estratégias sem pressão financeira por enquanto." },
    { v: "diversificar",ic: poIco.bolt, t: "Diversificar portfólio", s: "Já invisto em outros ativos. Quero adicionar trading de curto prazo." },
  ];

  return (
    <div>
      <div className="pl-onb-step-label">Passo 2 de 4 · Objetivo</div>
      <h2>O que te traz à <em>Ferox?</em></h2>
      <p className="pl-onb-lead">
        Não tem resposta certa. Escolha o que mais se aproxima — vamos usar isso para sugerir conteúdos e recursos relevantes.
      </p>

      <div className="pl-opts two" style={{ marginBottom: 8 }}>
        {goals.map(o => (
          <button type="button" key={o.v}
                  className={"pl-opt " + (goal === o.v ? "sel" : "")}
                  onClick={()=>{ setGoal(o.v); setData(d => ({ ...d, goal: o.v })); }}>
            <div className="pl-opt-ic" style={{
              background: goal === o.v ? "linear-gradient(135deg, rgba(0,214,143,0.2), rgba(0,214,143,0.04))" : "rgba(255,255,255,0.04)",
              color: goal === o.v ? "var(--pl-green)" : "var(--pl-text-muted)",
              border: "1px solid " + (goal === o.v ? "rgba(0,214,143,0.3)" : "var(--pl-border-strong)"),
            }}>{o.ic}</div>
            <div className="pl-opt-body">
              <div className="pl-opt-title">{o.t}</div>
              <p className="pl-opt-sub">{o.s}</p>
            </div>
            <div className="pl-opt-check">{poIco.check}</div>
          </button>
        ))}
      </div>

      <div className="pl-onb-nav">
        <button onClick={back} className="pl-btn pl-btn-ghost">← Voltar</button>
        <button onClick={next} className="pl-btn pl-btn-primary" disabled={!goal}>Continuar →</button>
      </div>
    </div>
  );
}

/* ============================================================
   STEP 3 — ACCOUNT TYPE  (Demo / Real)
   ============================================================ */
function StepAccount({ data, setData, goToDeposit, finishDemo }) {
  const [type, setType] = poS(data.accountType || "");

  return (
    <div>
      <div className="pl-onb-step-label">Passo 3 de 4 · Tipo de conta</div>
      <h2>Como você quer <em>começar?</em></h2>
      <p className="pl-onb-lead">
        Você pode trocar a qualquer momento dentro da plataforma. Recomendamos começar com depósito mínimo para sentir o gostinho de verdade — mas a demo está aqui se preferir.
      </p>

      <div className="pl-opts two" style={{ marginBottom: 8 }}>
        <div className={"pl-acc pl-acc-real " + (type === "real" ? "sel" : "")} onClick={()=>setType("real")}>
          <div className="pl-acc-badge">Recomendado</div>
          <div className="pl-acc-ic">{poIco.rocket}</div>
          <h3>Conta Real</h3>
          <div className="pl-acc-tag">Comece com qualquer valor</div>
          <div className="pl-acc-num">$ 10+</div>
          <div className="pl-acc-num-lbl">depósito mínimo</div>
          <ul>
            <li><span className="pl-acc-check">{poIco.check}</span> Conta de simulação com $ 50.000 para treinar</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Saques em minutos via Pix</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Acesso aos 200+ ativos premium</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Suporte VIP em português 24/7</li>
          </ul>
        </div>

        <div className={"pl-acc pl-acc-demo " + (type === "demo" ? "sel" : "")} onClick={()=>setType("demo")}>
          <div className="pl-acc-badge">Treinar</div>
          <div className="pl-acc-ic">{poIco.graph}</div>
          <h3>Conta Demo</h3>
          <div className="pl-acc-tag">Sem cartão de crédito</div>
          <div className="pl-acc-num" style={{ color: "var(--pl-cyan)" }}>$ 50.000</div>
          <div className="pl-acc-num-lbl">saldo virtual de prática</div>
          <ul>
            <li><span className="pl-acc-check">{poIco.check}</span> Mesmo motor, mesmos preços do real</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Sem prazo de validade</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Reset do saldo quando quiser</li>
            <li><span className="pl-acc-check">{poIco.check}</span> Trocar para real a qualquer momento</li>
          </ul>
        </div>
      </div>

      <div className="pl-onb-nav">
        <span></span>
        <button
          className="pl-btn pl-btn-primary"
          disabled={!type}
          onClick={() => {
            setData(d => ({ ...d, accountType: type }));
            if (type === "real") goToDeposit();
            else finishDemo();
          }}
        >
          {type === "demo" ? "Começar com demo →" : "Continuar para depósito →"}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   STEP 4 — DEPOSIT  (real path)
   ============================================================ */
const DEP_METHODS = [
  { v: "pix",    n: "Pix",        ic: "Pix",  c: "linear-gradient(135deg,#32bcad,#0fa890)" },
  { v: "card",   n: "Cartão",     ic: "VM",   c: "linear-gradient(135deg,#1a1f71,#3a3a8c)" },
  { v: "crypto", n: "Cripto",     ic: "₿",    c: "linear-gradient(135deg,#f7931a,#ffb340)" },
];

const DEP_PRESETS = [
  { v: 50,    bonus: 0   },
  { v: 250,   bonus: 0, popular: true },
  { v: 500,   bonus: 0 },
  { v: 1000,  bonus: 0 },
];

function bonusPct(amt) {
  if (amt >= 1000) return 50;
  if (amt >= 500)  return 40;
  if (amt >= 250)  return 30;
  if (amt >= 100)  return 15;
  return 0;
}

function StepDeposit({ data, setData, back, finishReal, finishDemo, busy }) {
  const [method, setMethod] = poS(data.depMethod || "pix");
  const [amount, setAmount] = poS(data.depAmount || 250);
  const [confirming, setConfirming] = poS(false);

  const pct = bonusPct(amount);
  const bonus = Math.round(amount * pct) / 100;
  const total = amount + bonus;

  const handleAmtKey = (e) => {
    const v = parseFloat(e.target.value || 0);
    setAmount(isNaN(v) ? 0 : v);
  };

  const confirm = async () => {
    setConfirming(true);
    setData(d => ({ ...d, depMethod: method, depAmount: amount, depBonus: bonus }));
    await finishReal({ method, amount, bonus });
    setConfirming(false);
  };

  return (
    <div>
      <div className="pl-onb-step-label">Passo 4 de 4 · Depósito</div>
      <h2>Ative sua <em>conta real</em>.</h2>
      <p className="pl-onb-lead">
        Crédito instantâneo via Pix, cartão ou cripto, sem taxa. Saque liberado a qualquer momento.
      </p>

      <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--pl-text-muted)", marginBottom: 8 }}>Método</div>
      <div className="pl-dep-methods">
        {DEP_METHODS.map(m => (
          <button key={m.v} className={"pl-dep-method " + (method === m.v ? "sel" : "")}
                  onClick={()=>setMethod(m.v)}>
            <div className="pl-dep-method-ic" style={{ background: m.c }}>{m.ic}</div>
            {m.n}
          </button>
        ))}
      </div>

      <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--pl-text-muted)", marginBottom: 8 }}>Valor</div>
      <div className="pl-dep-amounts">
        {DEP_PRESETS.map(p => (
          <button key={p.v} className={"pl-dep-amt " + (amount === p.v ? "sel" : "")}
                  onClick={()=>setAmount(p.v)}>
            {p.popular && <span className="pl-dep-amt-pop">Popular</span>}
            <div className="pl-dep-amt-val">$ {p.v}</div>
            {p.bonus > 0 && <div className="pl-dep-amt-bonus">+{p.bonus}% bônus</div>}
          </button>
        ))}
      </div>

      <div className="pl-dep-custom">
        <span className="pl-dep-custom-prefix">$</span>
        <input
          type="number" className="pl-dep-custom-input"
          value={amount} onChange={handleAmtKey} min="10" step="10"
          placeholder="0"
        />
      </div>

      <div className="pl-dep-summary">
        <div className="pl-dep-row">
          <span className="pl-dep-row-lbl">Depósito</span>
          <span className="pl-dep-row-val">$ {amount.toLocaleString("en-US")}</span>
        </div>
        <div className="pl-dep-row total">
          <span className="pl-dep-row-lbl">Você recebe</span>
          <span className="pl-dep-row-val">$ {total.toFixed(2)}</span>
        </div>
      </div>

      <button className="pl-btn pl-btn-primary pl-btn-block" disabled={busy || confirming || amount < 10} onClick={confirm}>
        {(busy || confirming) ? (
          <><span className="pl-loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Processando depósito…</>
        ) : (
          <>Depositar $ {amount.toLocaleString("en-US")} agora →</>
        )}
      </button>

      <div className="pl-dep-trust">
        <span className="pl-dep-trust-item"><span className="pl-dep-trust-item-ic">{poIco.lock}</span> SSL 256-bit</span>
        <span className="pl-dep-trust-item"><span className="pl-dep-trust-item-ic">{poIco.shield}</span> Fundos segregados</span>
        <span className="pl-dep-trust-item"><span className="pl-dep-trust-item-ic">{poIco.clock}</span> Crédito em segundos</span>
      </div>

      <div className="pl-dep-skip">
        Prefere testar antes? <span className="pl-link" onClick={finishDemo}>Começar com demo de $ 50.000</span>
      </div>

      <div className="pl-onb-nav">
        <button onClick={back} className="pl-btn pl-btn-ghost">← Voltar</button>
        <span></span>
      </div>
    </div>
  );
}

/* ============================================================
   STEP 5 — SUCCESS
   ============================================================ */
function StepSuccess({ mode, depAmount, depBonus, goToTrader }) {
  poE(() => {
    const id = setTimeout(goToTrader, 3500);
    return () => clearTimeout(id);
  }, []);
  const isReal = mode === "real";
  return (
    <div className="pl-success">
      <div className="pl-success-ic">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
          <path d="M5 12l5 5L20 7"/>
        </svg>
      </div>
      <div className="pl-onb-step-label">Tudo pronto</div>
      <h2>Bem-vindo à <em>Ferox.</em></h2>
      {isReal ? (
        <p>
          Seu depósito de <strong style={{ color: "var(--pl-text)" }}>$ {depAmount.toFixed(2)}</strong> foi creditado.
          Estamos te levando para o trade room…
        </p>
      ) : (
        <p>
          Sua conta demo com <strong style={{ color: "var(--pl-text)" }}>$ 50.000</strong> está ativa. Mesmo motor, mesmos preços —
          tempo de aprender no ambiente de simulação. Estamos te levando para o trade room…
        </p>
      )}
      <button className="pl-btn pl-btn-primary" onClick={goToTrader}>
        Abrir trade room agora →
      </button>
    </div>
  );
}

/* ============================================================
   WIZARD ORCHESTRATOR
   ============================================================ */
function OnboardingWizard({ profile, session, onComplete }) {
  const [step, setStep] = poS(0);
  const [data, setData] = poS({});
  const [busy, setBusy] = poS(false);
  const [mode, setMode] = poS(null); // 'real' | 'demo'

  const goToTrader = () => {
    try {
      localStorage.setItem("nx_onb_done", "true");
      localStorage.setItem("nx.route", "traderoom");
    } catch (e) {}
    window.location.href = "Ferox.html";
  };

  const finishDemo = async () => {
    setBusy(true);
    try {
      // Persist phone/profile data
      const patch = {};
      if (data.phone) patch.payout_address = data.payout_address; // no-op safe
      // (Phone field isn't in profile schema by default — skip silently)
    } catch (e) {}
    setBusy(false);
    setMode("demo");
    setStep(4);
  };

  const finishReal = async ({ amount, bonus, method }) => {
    setBusy(true);
    try {
      // Insert a pending deposit record. Trigger commission via DB (existing schema).
      const sb = window.NX.getSupabase?.();
      if (sb && session?.user?.id) {
        await sb.from("deposits").insert({
          user_id: session.user.id,
          amount: amount,
          method: method,
          status: "pending",
        });
      }
    } catch (e) { console.warn("deposit insert", e); }
    setBusy(false);
    setMode("real");
    setStep(4);
  };

  // Step rendering
  let content = null;
  if (step === 0) content = (
    <StepProfile profile={profile} data={data} setData={setData}
                 next={() => setStep(1)}/>
  );
  else if (step === 1) content = (
    <StepGoal data={data} setData={setData}
              next={() => setStep(2)}
              back={() => setStep(0)}/>
  );
  else if (step === 2) content = (
    <StepAccount data={data} setData={setData}
                 goToDeposit={() => setStep(3)}
                 finishDemo={finishDemo}/>
  );
  else if (step === 3) content = (
    <StepDeposit data={data} setData={setData}
                 back={() => setStep(2)}
                 finishReal={finishReal}
                 finishDemo={finishDemo}
                 busy={busy}/>
  );
  else if (step === 4) content = (
    <StepSuccess mode={mode}
                 depAmount={data.depAmount || 0}
                 depBonus={data.depBonus || 0}
                 goToTrader={goToTrader}/>
  );

  return (
    <div className="pl-onb">
      <Progress step={step >= 3 ? 3 : step} total={4}/>
      {content}
    </div>
  );
}

window.OnboardingWizard = OnboardingWizard;
