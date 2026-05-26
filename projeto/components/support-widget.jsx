// Floating support widget for logged-in users (players + affiliates).
// Self-contained dark UI. Creates real tickets via window.NX (support_tickets).
(function () {
  const { useState: uS, useEffect: uE } = React;

  const C = {
    bg: "#0e1218", bg2: "#11161d", border: "rgba(255,255,255,0.10)",
    text: "#e8ebef", mute: "#8b9199", faint: "#5a6478",
    green: "#00d68f", green2: "#00b878", red: "#ff4d6d", amber: "#f5b94a", cyan: "#41d4ff",
    mono: '"JetBrains Mono", monospace', disp: '"Inter Tight","Inter",sans-serif',
  };
  const STATUS = {
    open: ["#f5b94a", "Aberto"], in_progress: ["#41d4ff", "Em atendimento"], closed: ["#00d68f", "Fechado"],
  };
  const PRIOS = [["low", "Baixa"], ["normal", "Normal"], ["high", "Alta"], ["urgent", "Urgente"]];

  function Pill({ status }) {
    const s = STATUS[status] || ["#8b9199", status];
    return <span style={{ fontSize: 11, fontWeight: 600, color: s[0], background: s[0] + "22",
      padding: "2px 9px", borderRadius: 999 }}>{s[1]}</span>;
  }

  function SupportWidget() {
    const [open, setOpen] = uS(false);
    const [view, setView] = uS("list"); // list | new | thread
    const [tickets, setTickets] = uS(null);
    const [active, setActive] = uS(null);

    const loggedIn = !!window.NX_SESSION;
    const loadList = () => window.NX?.fetchMyTickets?.().then(t => setTickets(t || []));
    uE(() => { if (open && view === "list") loadList(); }, [open, view]);

    if (!loggedIn) return null;

    return (
      <>
        <button onClick={() => { setOpen(o => !o); setView("list"); }}
          aria-label="Suporte"
          style={{ position: "fixed", right: 22, bottom: 22, zIndex: 99998,
            width: 54, height: 54, borderRadius: "50%", border: "none", cursor: "pointer",
            background: "linear-gradient(135deg," + C.green + "," + C.green2 + ")",
            color: "#03150e", display: "grid", placeItems: "center",
            boxShadow: "0 10px 30px rgba(0,214,143,0.4)" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {open ? <path d="M18 6L6 18M6 6l12 12"/> :
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>}
          </svg>
        </button>

        {open && (
          <div style={{ position: "fixed", right: 22, bottom: 88, zIndex: 99998,
            width: "min(380px, calc(100vw - 32px))", maxHeight: "min(560px, calc(100vh - 130px))",
            background: C.bg, border: "1px solid " + C.border, borderRadius: 16,
            boxShadow: "0 24px 70px rgba(0,0,0,0.6)", display: "flex", flexDirection: "column",
            overflow: "hidden", fontFamily: '"Inter",system-ui,sans-serif', color: C.text }}>

            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px",
              borderBottom: "1px solid " + C.border }}>
              {view !== "list" && (
                <button onClick={() => { setView("list"); setActive(null); }}
                  style={{ background: "none", border: "none", color: C.mute, cursor: "pointer", fontSize: 18, lineHeight: 1 }}>‹</button>
              )}
              <div style={{ flex: 1, fontFamily: C.disp, fontWeight: 700, fontSize: 15 }}>
                {view === "new" ? "Novo ticket" : view === "thread" ? (active?.subject || "Ticket") : "Suporte"}
              </div>
              <button onClick={() => setOpen(false)}
                style={{ background: "none", border: "none", color: C.mute, cursor: "pointer", fontSize: 18 }}>✕</button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
              {view === "list" && <ListView tickets={tickets} onNew={() => setView("new")}
                onOpen={t => { setActive(t); setView("thread"); }}/>}
              {view === "new" && <NewView onDone={() => { setView("list"); loadList(); }}/>}
              {view === "thread" && <ThreadView ticket={active}/>}
            </div>
          </div>
        )}
      </>
    );
  }

  function ListView({ tickets, onNew, onOpen }) {
    return (
      <div>
        <button onClick={onNew} style={{ width: "100%", padding: "11px", borderRadius: 10, border: "none",
          cursor: "pointer", marginBottom: 14, fontWeight: 600, fontSize: 14,
          background: "linear-gradient(135deg," + C.green + "," + C.green2 + ")", color: "#03150e" }}>
          + Abrir novo ticket
        </button>
        {tickets === null ? (
          <div style={{ color: C.mute, fontSize: 13, textAlign: "center", padding: 20 }}>Carregando…</div>
        ) : tickets.length === 0 ? (
          <div style={{ color: C.mute, fontSize: 13, textAlign: "center", padding: 24, lineHeight: 1.6 }}>
            Você ainda não tem tickets.<br/>Abra um para falar com o suporte.
          </div>
        ) : tickets.map(t => (
          <div key={t.id} onClick={() => onOpen(t)} style={{ padding: "12px 12px", borderRadius: 10,
            border: "1px solid " + C.border, marginBottom: 8, cursor: "pointer", background: C.bg2 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.subject}</span>
              <Pill status={t.status}/>
            </div>
            <div style={{ fontSize: 11.5, color: C.faint }}>{new Date(t.created_at).toLocaleString("pt-BR")}</div>
          </div>
        ))}
      </div>
    );
  }

  function NewView({ onDone }) {
    const [subject, setSubject] = uS("");
    const [message, setMessage] = uS("");
    const [priority, setPriority] = uS("normal");
    const [busy, setBusy] = uS(false);
    const [err, setErr] = uS(null);
    const valid = subject.trim() && message.trim();
    const inp = { width: "100%", background: C.bg2, border: "1px solid " + C.border, borderRadius: 9,
      color: C.text, padding: "10px 12px", fontSize: 13.5, fontFamily: "inherit", outline: "none" };
    const submit = async () => {
      if (!valid) return;
      setBusy(true); setErr(null);
      try { await window.NX.createTicket({ subject: subject.trim(), message: message.trim(), priority }); onDone(); }
      catch (e) { setErr(e.message || "Erro ao abrir ticket"); setBusy(false); }
    };
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <label style={{ fontSize: 12, color: C.mute, display: "block", marginBottom: 5 }}>Assunto</label>
          <input style={inp} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Ex.: Saque não aprovado"/>
        </div>
        <div>
          <label style={{ fontSize: 12, color: C.mute, display: "block", marginBottom: 5 }}>Prioridade</label>
          <select style={inp} value={priority} onChange={e => setPriority(e.target.value)}>
            {PRIOS.map(([v, l]) => <option key={v} value={v} style={{ background: C.bg }}>{l}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: C.mute, display: "block", marginBottom: 5 }}>Mensagem</label>
          <textarea style={{ ...inp, resize: "vertical", minHeight: 90 }} value={message}
            onChange={e => setMessage(e.target.value)} placeholder="Descreva o que está acontecendo…"/>
        </div>
        {err && <div style={{ color: C.red, fontSize: 12 }}>{err}</div>}
        <button onClick={submit} disabled={!valid || busy} style={{ padding: 12, borderRadius: 10, border: "none",
          cursor: valid && !busy ? "pointer" : "not-allowed", fontWeight: 600, fontSize: 14,
          background: valid && !busy ? "linear-gradient(135deg," + C.green + "," + C.green2 + ")" : "rgba(255,255,255,0.07)",
          color: valid && !busy ? "#03150e" : C.faint }}>
          {busy ? "Enviando…" : "Enviar ticket"}
        </button>
      </div>
    );
  }

  function ThreadView({ ticket }) {
    const [msgs, setMsgs] = uS(null);
    const [body, setBody] = uS("");
    const [busy, setBusy] = uS(false);
    const load = () => window.NX?.fetchMyTicketMessages?.(ticket.id).then(m => setMsgs(m || []));
    uE(() => { load(); }, [ticket.id]);
    const send = async () => {
      if (!body.trim()) return;
      setBusy(true);
      try { await window.NX.replyMyTicket(ticket.id, body.trim()); setBody(""); await load(); }
      catch (e) { alert(e.message); }
      setBusy(false);
    };
    const bubble = (mine, name, when, text, key) => (
      <div key={key} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "85%",
        background: mine ? "rgba(65,212,255,0.12)" : "rgba(0,214,143,0.12)",
        border: "1px solid " + (mine ? "rgba(65,212,255,0.25)" : "rgba(0,214,143,0.22)"),
        borderRadius: 12, padding: "9px 11px" }}>
        <div style={{ fontSize: 10, color: C.faint, marginBottom: 3 }}>{name} · {new Date(when).toLocaleString("pt-BR")}</div>
        <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{text}</div>
      </div>
    );
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Pill status={ticket.status}/>
          <span style={{ fontSize: 11, color: C.faint }}>#{ticket.id?.slice(0, 6)}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {ticket.message && bubble(true, "Você", ticket.created_at, ticket.message, "init")}
          {msgs === null ? <div style={{ color: C.mute, fontSize: 12 }}>Carregando…</div> :
            msgs.map(m => bubble(m.author_role === "user", m.author_role === "admin" ? "Suporte" : "Você", m.created_at, m.body, m.id))}
        </div>
        {ticket.status !== "closed" && (
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <input value={body} onChange={e => setBody(e.target.value)} placeholder="Responder…"
              onKeyDown={e => { if (e.key === "Enter") send(); }}
              style={{ flex: 1, background: C.bg2, border: "1px solid " + C.border, borderRadius: 9,
                color: C.text, padding: "9px 11px", fontSize: 13, outline: "none" }}/>
            <button onClick={send} disabled={busy || !body.trim()} style={{ border: "none", borderRadius: 9,
              padding: "0 14px", cursor: "pointer", fontWeight: 600,
              background: "linear-gradient(135deg," + C.green + "," + C.green2 + ")", color: "#03150e" }}>→</button>
          </div>
        )}
      </div>
    );
  }

  window.SupportWidget = SupportWidget;
})();
