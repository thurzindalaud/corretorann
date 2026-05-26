/* ============================================================
   FEROX — Landing page
   All sections in one component file.
   ============================================================ */

const { useState, useEffect, useRef } = React;

/* ---------- helpers ---------- */
function goToAuth(route) {
  // PLAYER flow → onboarding/trade room
  try { localStorage.setItem("nx_player_mode", route); } catch (e) {}
  window.location.href = "play.html";
}
function goToAffiliate() {
  // AFFILIATE flow → existing panel
  try { localStorage.setItem("nx.route", "login"); } catch (e) {}
  window.location.href = "Ferox.html";
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    el.querySelectorAll(".lp-reveal").forEach(n => io.observe(n));
    return () => io.disconnect();
  }, []);
  return ref;
}

/* ---------- icons (compact inline SVGs) ---------- */
const Ico = {
  bolt: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor"/></svg>,
  shield: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z"/></svg>,
  globe: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>,
  chart: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M3 20h18M6 16V8M10 16V4M14 16v-6M18 16v-4"/></svg>,
  users: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5M14.5 19c.3-2 2-3.5 4-3.5s3 1 3.5 2.5"/></svg>,
  wallet: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M17 15h2"/></svg>,
  headset: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M4 14v-2a8 8 0 0116 0v2M4 14h3v6H4zM17 14h3v6h-3zM12 20h4"/></svg>,
  lock: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>,
  layers: (p)=> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 18l9 5 9-5"/></svg>,
  plus: (p)=> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><path d="M5 12h14M12 5v14"/></svg>,
  up: (p)=> <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 5l8 9H4z"/></svg>,
  down: (p)=> <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 19l-8-9h16z"/></svg>,
  star: (p)=> <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2l3.1 6.3 7 1-5 4.9 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-4.9 7-1L12 2z"/></svg>,
  flash: (p)=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M13 3L4 14h7l-1 8 9-12h-7l1-8z"/></svg>,
  cpu: (p)=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M4 9h2M4 12h2M4 15h2M18 9h2M18 12h2M18 15h2M9 4v2M12 4v2M15 4v2M9 18v2M12 18v2M15 18v2"/></svg>,
  check: (p)=> <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" {...p}><path d="M5 12l5 5L20 7"/></svg>,
  candle: (p)=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M6 3v18M6 7h0M6 18h0M14 3v18M14 9h0M14 15h0"/><rect x="4" y="7" width="4" height="10" rx="1"/><rect x="12" y="9" width="4" height="6" rx="1"/></svg>,
  trophy: (p)=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}><path d="M7 4h10v5a5 5 0 01-10 0V4zM4 5h3v3a2 2 0 01-3 0V5zM17 5h3v3a2 2 0 01-3 0V5zM10 15h4v3h-4zM8 21h8"/></svg>,
};

/* ===================================================================
   NAV
   =================================================================== */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={"lp-nav" + (scrolled ? " scrolled" : "")}>
      <div className="lp-section lp-nav-inner">
        <a href="#" className="lp-logo"
           onClick={(e)=>{ e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <span className="lp-logo-mark"></span>
          FEROX
        </a>
        <nav className="lp-nav-links">
          <a href="#platform">Plataforma</a>
          <a href="#affiliate">Afiliados</a>
          <a href="#security">Segurança</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="lp-nav-cta">
          <button className="lp-btn lp-btn-ghost lp-nav-affiliate" onClick={goToAffiliate}
                  title="Acesso para afiliados">Sou afiliado</button>
          <button className="lp-btn lp-btn-ghost" onClick={()=>goToAuth("login")}>Entrar</button>
          <button className="lp-btn lp-btn-primary" onClick={()=>goToAuth("register")}>
            Criar conta <span className="lp-chev-right"></span>
          </button>
        </div>
      </div>
    </header>
  );
}

/* ===================================================================
   HERO + LIVE CHART
   =================================================================== */

/* Particle canvas — subtle ambient particles in hero */
function Particles() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf, w, h, particles, running = true;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.scale(dpr, dpr);
    };
    const init = () => {
      const count = Math.min(70, Math.floor((w * h) / 18000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 1.4 + 0.4,
        a: Math.random() * 0.5 + 0.15,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx*dx + dy*dy;
          if (d2 < 12000) {
            const alpha = (1 - d2 / 12000) * 0.12;
            ctx.strokeStyle = `rgba(0,214,143,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      // dots
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(140,220,200,${p.a})`;
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(draw);
    };
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resize(); init();
    if (!reduce) raf = requestAnimationFrame(draw);
    const onResize = () => { resize(); init(); };
    window.addEventListener("resize", onResize);
    // Pause the loop while the hero is scrolled out of view (saves CPU/battery)
    const io = new IntersectionObserver((entries) => {
      if (reduce) return;
      entries.forEach(e => {
        if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(draw); }
        else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
      });
    }, { threshold: 0 });
    io.observe(canvas.parentElement);
    return () => { running = false; cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", onResize); };
  }, []);
  return <canvas className="lp-particles" ref={ref}/>;
}

/* Cursor glow — radial gradient follows mouse in hero */
function CursorGlow() {
  const ref = useRef(null);
  const containerRef = useRef(null);
  useEffect(() => {
    containerRef.current = ref.current?.parentElement || null;
    const el = ref.current; if (!el || !containerRef.current) return;
    const onMove = (e) => {
      const r = containerRef.current.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty("--gx", x + "px");
      el.style.setProperty("--gy", y + "px");
      el.style.opacity = "1";
    };
    const onLeave = () => { el.style.opacity = "0"; };
    containerRef.current.addEventListener("mousemove", onMove);
    containerRef.current.addEventListener("mouseleave", onLeave);
    return () => {
      containerRef.current?.removeEventListener("mousemove", onMove);
      containerRef.current?.removeEventListener("mouseleave", onLeave);
    };
  }, []);
  return <div className="lp-cursor-glow" ref={ref} style={{ opacity: 0 }}/>;
}

function LiveChart() {
  const [tick, setTick] = useState(0);
  const [points, setPoints] = useState(() => {
    const p = []; let v = 1.0852;
    for (let i = 0; i < 60; i++) { v += (Math.random() - 0.48) * 0.0015; p.push(v); }
    return p;
  });
  useEffect(() => {
    const id = setInterval(() => {
      setPoints(prev => {
        const last = prev[prev.length - 1];
        const next = last + (Math.random() - 0.5) * 0.0018;
        return [...prev.slice(1), next];
      });
      setTick(t => t + 1);
    }, 850);
    return () => clearInterval(id);
  }, []);

  const w = 580, h = 240, pad = 8;
  const min = Math.min(...points), max = Math.max(...points);
  const range = (max - min) || 0.001;
  const xs = (i) => pad + (i / (points.length - 1)) * (w - pad * 2);
  const ys = (v) => pad + (1 - (v - min) / range) * (h - pad * 2);
  const linePath = points.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(2)} ${ys(v).toFixed(2)}`).join(" ");
  const areaPath = `${linePath} L ${xs(points.length-1)} ${h-pad} L ${xs(0)} ${h-pad} Z`;
  const last = points[points.length - 1];
  const prev = points[points.length - 8];
  const delta = ((last - prev) / prev) * 100;
  const up = delta >= 0;

  return (
    <div className="lp-chart-card">
      <div className="lp-chart-glow"></div>
      <div className="lp-chart-head">
        <div className="lp-chart-asset">
          <div className="lp-chart-asset-icon">€</div>
          <div>
            <div className="lp-chart-pair">EUR/USD</div>
            <div className="lp-chart-sub">Spot · ao vivo</div>
          </div>
        </div>
        <div className="lp-chart-price">{last.toFixed(5)}</div>
        <span className={"lp-chart-delta" + (up ? "" : " down")}>
          {up ? "▲" : "▼"} {Math.abs(delta).toFixed(2)}%
        </span>
      </div>
      <div className="lp-chart-body">
        <svg className="lp-chart-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d68f" stopOpacity="0.34"/>
              <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
            </linearGradient>
            <linearGradient id="lp-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#00d68f"/>
              <stop offset="100%" stopColor="#41d4ff"/>
            </linearGradient>
            <filter id="lp-blur"><feGaussianBlur stdDeviation="3"/></filter>
          </defs>
          {/* horizontal grid */}
          {[0.25, 0.5, 0.75].map(p => (
            <line key={p} x1={pad} y1={pad + p*(h-pad*2)} x2={w-pad} y2={pad + p*(h-pad*2)}
                  stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="3 4"/>
          ))}
          <path d={areaPath} fill="url(#lp-area)"/>
          <path d={linePath} stroke="url(#lp-stroke)" strokeWidth="2" fill="none" filter="url(#lp-blur)" opacity="0.55"/>
          <path d={linePath} stroke="url(#lp-stroke)" strokeWidth="1.7" fill="none"/>
          {/* dot at end */}
          <circle cx={xs(points.length-1)} cy={ys(last)} r="4" fill="#00d68f"/>
          <circle cx={xs(points.length-1)} cy={ys(last)} r="9" fill="#00d68f" opacity="0.22"/>
          {/* current price line */}
          <line x1={pad} y1={ys(last)} x2={w-pad} y2={ys(last)} stroke="#00d68f" strokeWidth="1" strokeDasharray="2 4" opacity="0.6"/>
        </svg>
      </div>
      <div className="lp-chart-foot">
        <button className="lp-chart-sell">{Ico.down()} VENDA</button>
        <div className="lp-chart-amount">$ 250</div>
        <button className="lp-chart-buy">{Ico.up()} COMPRA</button>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="lp-hero">
      <div className="lp-grid-drift"></div>
      <Particles/>
      <CursorGlow/>
      <div className="lp-section lp-hero-inner">
        <div>
          <span className="lp-eyebrow">
            <span className="lp-eyebrow-dot"></span>
            Plataforma ao vivo · 142 países
          </span>
          <h1 className="lp-h1">
            O mercado global,<br/>
            <em>na velocidade da luz.</em>
          </h1>
          <p className="lp-lede">
            Estude e simule operações com ativos digitais, forex e commodities em tempo real —
            um ambiente de treinamento e análise técnica direto do seu navegador, para fins educacionais.
          </p>
          <div className="lp-hero-ctas">
            <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={()=>goToAuth("register")}>
              Abrir conta grátis <span className="lp-chev-right"></span>
            </button>
            <button className="lp-btn lp-btn-ghost lp-btn-lg" onClick={()=>goToAuth("login")}>
              Já tenho conta
            </button>
          </div>
          <div className="lp-hero-meta">
            <div className="lp-hero-meta-item"><span className="lp-check">{Ico.check()}</span> Ambiente educacional</div>
            <div className="lp-hero-meta-item"><span className="lp-check">{Ico.check()}</span> Análise em tempo real</div>
            <div className="lp-hero-meta-item"><span className="lp-check">{Ico.check()}</span> Simulação ilimitada</div>
          </div>
        </div>

        <div style={{ position: "relative" }}>
          <LiveChart/>
          <div className="lp-float lp-float-1">
            <div className="lp-float-icon" style={{ background: "linear-gradient(135deg,#00d68f,#00b878)", color: "#03150e" }}>+</div>
            <div>
              <div className="lp-float-title">Simulação ativa</div>
              <div className="lp-float-sub">GBP/JPY · análise de tendência</div>
            </div>
          </div>
          <div className="lp-float lp-float-2">
            <div className="lp-float-icon" style={{ background: "linear-gradient(135deg,#41d4ff,#1a8fcc)" }}>{Ico.bolt()}</div>
            <div>
              <div className="lp-float-title">Execução 38ms</div>
              <div className="lp-float-sub">Latência média global</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   TICKER
   =================================================================== */
function Ticker() {
  const items = [
    { p: "EUR/USD", v: "1.08524", d: "+0.18%", up: true },
    { p: "BTC/USD", v: "67,842.10", d: "+1.42%", up: true },
    { p: "ETH/USD", v: "3,421.55", d: "+0.84%", up: true },
    { p: "GBP/JPY", v: "192.41", d: "−0.22%", up: false },
    { p: "XAU/USD", v: "2,348.20", d: "+0.65%", up: true },
    { p: "USD/JPY", v: "154.88", d: "−0.11%", up: false },
    { p: "SOL/USD", v: "168.42", d: "+2.18%", up: true },
    { p: "USD/BRL", v: "5.0824", d: "+0.32%", up: true },
    { p: "AUD/USD", v: "0.6612", d: "−0.07%", up: false },
    { p: "OIL/USD", v: "78.42", d: "+0.94%", up: true },
  ];
  const all = [...items, ...items]; // double for seamless loop
  return (
    <div className="lp-ticker-wrap">
      <div className="lp-ticker">
        {all.map((it, i) => (
          <div className="lp-ticker-item" key={i}>
            <span className="lp-ticker-pair">{it.p}</span>
            <span className="lp-ticker-price">{it.v}</span>
            <span className={it.up ? "lp-ticker-up" : "lp-ticker-down"}>{it.d}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================================================================
   STATS (animated counters)
   =================================================================== */
function Counter({ to, suffix = "", prefix = "", decimals = 0 }) {
  const [v, setV] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let started = false;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting && !started) {
          started = true;
          const start = performance.now(); const dur = 1600;
          const tick = (t) => {
            const p = Math.min(1, (t - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            setV(to * eased);
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      });
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  const formatted = decimals
    ? v.toFixed(decimals)
    : Math.round(v).toLocaleString("pt-BR");
  return <span ref={ref}>{prefix}{formatted}{suffix}</span>;
}

function Stats() {
  return (
    <section className="lp-block" style={{ paddingTop: 80, paddingBottom: 0 }}>
      <div className="lp-section">
        <div className="lp-stats lp-reveal">
          <div className="lp-stat">
            <div className="lp-stat-value"><Counter to={2.4} decimals={1} suffix="B+"/></div>
            <div className="lp-stat-label">Volume negociado (USD)</div>
            <div className="lp-stat-grow">{Ico.up()} +18% este trimestre</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value"><Counter to={847000} suffix="+"/></div>
            <div className="lp-stat-label">Traders ativos</div>
            <div className="lp-stat-grow">{Ico.up()} +12k esta semana</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value"><Counter to={200} suffix="+"/></div>
            <div className="lp-stat-label">Ativos para análise</div>
            <div className="lp-stat-grow">{Ico.star()} Forex · cripto · OTC</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value"><Counter to={38} suffix="ms"/></div>
            <div className="lp-stat-label">Latência média de execução</div>
            <div className="lp-stat-grow">{Ico.bolt()} Servidores globais</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   BENEFITS
   =================================================================== */
const BENEFITS = [
  { ic: Ico.flash, t: "Execução instantânea",
    d: "Latência média de 38ms da ordem ao fechamento. Sem requote, sem deslize, sem desculpas." },
  { ic: Ico.wallet, t: "Saques em minutos",
    d: "Aprovação automática 24/7 via Pix, cripto e transferência. Sem burocracia, sem espera." },
  { ic: Ico.candle, t: "Charting profissional",
    d: "Velas, indicadores avançados, alertas inteligentes e desenhos — o nível dos pros, no navegador." },
  { ic: Ico.shield, t: "Segurança bancária",
    d: "Criptografia 256-bit, segregação de fundos, 2FA e auditoria SOC 2. Seu capital, protegido." },
  { ic: Ico.users, t: "Suporte humano 24/7",
    d: "Atendimento real, em português, todos os dias. Resposta média em menos de 3 minutos." },
  { ic: Ico.layers, t: "Demo ilimitada",
    d: "$ 50 mil em conta demo para treinar. Sem prazo, sem limite, sem cartão de crédito." },
];

function Benefits() {
  return (
    <section className="lp-block">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">Por que a Ferox</div>
          <h2 className="lp-h2">Construída para quem estuda o mercado <em>de verdade.</em></h2>
          <p className="lp-block-lede">
            Cada detalhe da Ferox foi pensado para tirar fricção do seu caminho — da abertura
            de conta à sua primeira análise no ambiente de simulação.
          </p>
        </div>
        <div className="lp-grid-3">
          {BENEFITS.map((b, i) => (
            <div className="lp-card lp-card-spot lp-reveal" key={i}
                 style={{ transitionDelay: `${i * 50}ms` }}
                 onMouseMove={(e) => {
                   const r = e.currentTarget.getBoundingClientRect();
                   e.currentTarget.style.setProperty("--mx", (e.clientX - r.left) + "px");
                   e.currentTarget.style.setProperty("--my", (e.clientY - r.top) + "px");
                 }}>
              <div className="lp-card-icon">{b.ic()}</div>
              <h3>{b.t}</h3>
              <p>{b.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   TRADER ROOM MOCKUP (platform showcase)
   =================================================================== */
function TraderMockup() {
  // animated mini-chart
  const [pts, setPts] = useState(() => {
    const p = []; let v = 0.5;
    for (let i = 0; i < 40; i++) { v += (Math.random() - 0.48) * 0.05; p.push(v); }
    return p;
  });
  useEffect(() => {
    const id = setInterval(() => {
      setPts(prev => [...prev.slice(1), prev[prev.length-1] + (Math.random()-0.5)*0.06]);
    }, 700);
    return () => clearInterval(id);
  }, []);
  const w = 320, h = 200, pad = 6;
  const min = Math.min(...pts), max = Math.max(...pts);
  const r = (max - min) || 0.001;
  const xs = i => pad + (i/(pts.length-1))*(w-pad*2);
  const ys = v => pad + (1-(v-min)/r)*(h-pad*2);
  const path = pts.map((v,i)=>`${i?"L":"M"} ${xs(i).toFixed(1)} ${ys(v).toFixed(1)}`).join(" ");
  const area = `${path} L ${xs(pts.length-1)} ${h-pad} L ${xs(0)} ${h-pad} Z`;

  return (
    <div className="lp-mockup">
      <div className="lp-mockup-glow"></div>
      <div className="lp-mockup-bar">
        <span className="lp-mockup-dot"></span>
        <span className="lp-mockup-dot"></span>
        <span className="lp-mockup-dot"></span>
        <span style={{ marginLeft: 12, fontSize: 11, color: "var(--lp-text-subtle)", fontFamily: "var(--lp-font-mono)" }}>
          feroxbroker.com/trade
        </span>
      </div>
      <div className="lp-trader-mockup">
        <div className="lp-trader-row">
          <div className="lp-trader-sidebar">
            <div className="lp-trader-sidebar-item active">{Ico.chart()}</div>
            <div className="lp-trader-sidebar-item">{Ico.candle()}</div>
            <div className="lp-trader-sidebar-item">{Ico.wallet()}</div>
            <div className="lp-trader-sidebar-item">{Ico.users()}</div>
          </div>
          <div className="lp-trader-chart">
            <div className="lp-trader-chart-head">
              <div>
                <div className="lp-trader-pair">BTC/USD</div>
                <div style={{ fontSize: 10.5, color: "var(--lp-text-subtle)" }}>1m · Velas</div>
              </div>
              <div className="lp-trader-price-row">
                <div className="lp-trader-price-up">67,842.10</div>
                <div style={{ fontSize: 10.5, color: "var(--lp-green)", background: "rgba(0,214,143,0.10)", padding: "2px 6px", borderRadius: 4 }}>+1.42%</div>
              </div>
            </div>
            <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: "100%", height: "calc(100% - 28px)" }}>
              <defs>
                <linearGradient id="tm-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d68f" stopOpacity="0.32"/>
                  <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
                </linearGradient>
              </defs>
              {[0.25,0.5,0.75].map(p =>
                <line key={p} x1={pad} y1={pad+p*(h-pad*2)} x2={w-pad} y2={pad+p*(h-pad*2)}
                      stroke="rgba(255,255,255,0.05)" strokeDasharray="3 4"/>
              )}
              <path d={area} fill="url(#tm-area)"/>
              <path d={path} stroke="#00d68f" strokeWidth="1.6" fill="none"/>
              <circle cx={xs(pts.length-1)} cy={ys(pts[pts.length-1])} r="3" fill="#00d68f"/>
            </svg>
          </div>
          <div className="lp-trader-panel">
            <div className="lp-trader-payout">
              <div className="lp-trader-payout-val">Demo</div>
              <div className="lp-trader-payout-lbl">Simulação</div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: "var(--lp-text-subtle)", marginBottom: 4 }}>VALOR</div>
              <div className="lp-trader-amt"><span>−</span><span className="lp-trader-amt-val">$ 250</span><span>+</span></div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: "var(--lp-text-subtle)", marginBottom: 4 }}>TEMPO</div>
              <div className="lp-trader-amt"><span>−</span><span className="lp-trader-amt-val">00:60</span><span>+</span></div>
            </div>
            <div className="lp-trader-btn-up">▲ COMPRA</div>
            <div className="lp-trader-btn-dn">▼ VENDA</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlatformShowcase() {
  return (
    <section className="lp-block" id="platform">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">A plataforma</div>
          <h2 className="lp-h2">Uma sala de operações <em>cinematográfica.</em></h2>
          <p className="lp-block-lede">
            Tudo o que você precisa em uma única tela — gráficos profissionais, ordens em um clique,
            histórico, alertas e gestão de risco integrados.
          </p>
        </div>

        <div className="lp-showcase lp-reveal">
          <div className="lp-showcase-text">
            <h3>Trade Room: gráficos pro, decisões em segundos</h3>
            <p>
              Velas, MACD, Bollinger, Fibonacci e dezenas de indicadores. Múltiplos timeframes,
              alertas inteligentes e ordens em um clique — exatamente como nos terminais institucionais.
            </p>
            <ul className="lp-list">
              <li><span className="lp-list-bullet">{Ico.check()}</span> 200+ ativos: forex, cripto, commodities, índices</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Modo OTC 24/7 para fins de semana</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Histórico completo com replay de mercado</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Conta demo e real no mesmo painel</li>
            </ul>
            <button className="lp-btn lp-btn-primary" onClick={()=>goToAuth("register")}>
              Abrir trade room <span className="lp-chev-right"></span>
            </button>
          </div>
          <TraderMockup/>
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   PARTNERS / PAYMENT METHODS STRIP
   =================================================================== */
const PARTNERS = [
  { n: "Pix",          c: "linear-gradient(135deg,#32bcad,#0fa890)", l: "Pix" },
  { n: "Visa",         c: "#1a1f71", l: "V" },
  { n: "Mastercard",   c: "linear-gradient(135deg,#eb001b,#f79e1b)", l: "M" },
  { n: "Bitcoin",      c: "linear-gradient(135deg,#f7931a,#ffb340)", l: "₿" },
  { n: "USDT",         c: "linear-gradient(135deg,#26a17b,#1a8060)", l: "₮" },
  { n: "Ethereum",     c: "linear-gradient(135deg,#627eea,#4154b3)", l: "Ξ" },
  { n: "USDC",         c: "linear-gradient(135deg,#2775ca,#1c5894)", l: "$" },
  { n: "Apple Pay",    c: "linear-gradient(135deg,#1a1a1a,#3a3a3a)", l: "" },
  { n: "Google Pay",   c: "linear-gradient(135deg,#4285f4,#3367d6)", l: "G" },
  { n: "Boleto",       c: "linear-gradient(135deg,#1e88e5,#1565c0)", l: "B" },
  { n: "Skrill",       c: "linear-gradient(135deg,#7d2eef,#5a1cb8)", l: "S" },
  { n: "PayPal",       c: "linear-gradient(135deg,#003087,#0070ba)", l: "P" },
];

function Partners() {
  const all = [...PARTNERS, ...PARTNERS];
  return (
    <section className="lp-partners">
      <div className="lp-section">
        <div className="lp-partners-label lp-reveal">Métodos de pagamento aceitos</div>
      </div>
      <div className="lp-partners-track">
        {all.map((p, i) => (
          <div className="lp-partner" key={i}>
            <span className="lp-partner-ic" style={{ background: p.c }}>{p.l}</span>
            {p.n}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ===================================================================
   TESTIMONIALS
   =================================================================== */
const TESTIMONIALS = [
  { n: "Lucas M.",     h: "@lucas.estuda",  c: "#00d68f",
    q: "Uso a simulação pra treinar leitura de candles antes de qualquer decisão. A execução do gráfico ajuda a entender o timing.",
    pnl: "12 módulos", lbl: "Trilha de análise", s: 5, ac: "linear-gradient(135deg,#00d68f,#00b878)" },
  { n: "Carolina S.",  h: "@carol.fx",      c: "#41d4ff",
    q: "O painel de afiliados é o mais organizado que já usei pra acompanhar indicações e materiais educativos.",
    pnl: "Afiliada", lbl: "Programa ativo", s: 5, ac: "linear-gradient(135deg,#41d4ff,#1a8fcc)" },
  { n: "Rafael T.",    h: "@rafa.charts",   c: "#8b5cf6",
    q: "O gráfico é nível profissional, mas leve. Suporte respondeu em 90 segundos no domingo à noite. Sério.",
    pnl: "Nível 4", lbl: "Análise técnica", s: 5, ac: "linear-gradient(135deg,#8b5cf6,#6d3fd1)" },
  { n: "Bianca R.",    h: "@biarocha",      c: "#f5b94a",
    q: "Comecei na conta de simulação pra entender os indicadores sem pressão. A curva de aprendizado aqui é diferente.",
    pnl: "Demo", lbl: "Em treinamento", s: 5, ac: "linear-gradient(135deg,#f5b94a,#d99a2a)" },
  { n: "Diego P.",     h: "@diego.cripto",  c: "#ff4d6d",
    q: "Treinar leitura de ativos com OTC nos fins de semana me ajudou a praticar análise em diferentes condições de mercado.",
    pnl: "OTC", lbl: "Estudo de mercado", s: 5, ac: "linear-gradient(135deg,#ff4d6d,#cc2e50)" },
  { n: "Patrícia G.",  h: "@paty.estuda",   c: "#00d68f",
    q: "Migrei de uma plataforma gringa. Esta é mais rápida, em português e focada no aprendizado de análise.",
    pnl: "PT-BR", lbl: "Suporte local", s: 5, ac: "linear-gradient(135deg,#00d68f,#00b878)" },
];

function Testimonials() {
  const all = [...TESTIMONIALS, ...TESTIMONIALS];
  return (
    <section className="lp-block">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">Comunidade</div>
          <h2 className="lp-h2">Quem estuda na Ferox <em>fala por nós.</em></h2>
          <p className="lp-block-lede">
            Mais de 847 mil pessoas em 142 países usam a plataforma para treinar análise de mercado.
          </p>
        </div>
      </div>
      <div className="lp-test-strip-wrap">
        <div className="lp-test-strip">
          {all.map((t, i) => (
            <div className="lp-test-card" key={i}>
              <div className="lp-test-head">
                <div className="lp-test-avatar" style={{ background: t.ac }}>{t.n.charAt(0)}</div>
                <div>
                  <div className="lp-test-name">{t.n}</div>
                  <div className="lp-test-handle">{t.h}</div>
                </div>
                <div className="lp-test-stars" style={{ marginLeft: "auto" }}>
                  {[...Array(t.s)].map((_, k) => Ico.star({ key: k }))}
                </div>
              </div>
              <div className="lp-test-quote">"{t.q}"</div>
              <div className="lp-test-pnl">
                <span className="lp-test-pnl-lbl">{t.lbl}</span>
                <span className="lp-test-pnl-val">{t.pnl}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   MOBILE SHOWCASE
   =================================================================== */
function PhoneChart() {
  const [pts, setPts] = useState(() => {
    const p = []; let v = 0.5;
    for (let i = 0; i < 30; i++) { v += (Math.random() - 0.46) * 0.05; p.push(v); }
    return p;
  });
  useEffect(() => {
    const id = setInterval(() => {
      setPts(prev => [...prev.slice(1), prev[prev.length-1] + (Math.random()-0.5)*0.06]);
    }, 800);
    return () => clearInterval(id);
  }, []);
  const w = 220, h = 120, pad = 4;
  const min = Math.min(...pts), max = Math.max(...pts);
  const r = (max - min) || 0.001;
  const xs = i => pad + (i/(pts.length-1))*(w-pad*2);
  const ys = v => pad + (1-(v-min)/r)*(h-pad*2);
  const path = pts.map((v,i)=>`${i?"L":"M"} ${xs(i).toFixed(1)} ${ys(v).toFixed(1)}`).join(" ");
  const area = `${path} L ${xs(pts.length-1)} ${h-pad} L ${xs(0)} ${h-pad} Z`;
  return (
    <svg className="lp-phone-chart-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="lp-ph-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00d68f" stopOpacity="0.42"/>
          <stop offset="100%" stopColor="#00d68f" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d={area} fill="url(#lp-ph-area)"/>
      <path d={path} stroke="#00d68f" strokeWidth="1.5" fill="none"/>
      <circle cx={xs(pts.length-1)} cy={ys(pts[pts.length-1])} r="2.6" fill="#00d68f"/>
    </svg>
  );
}

function MobileShowcase() {
  return (
    <section className="lp-block" style={{ background: "linear-gradient(180deg, transparent, rgba(0,214,143,0.025), transparent)" }}>
      <div className="lp-section">
        <div className="lp-mobile">
          <div className="lp-phone-stage lp-reveal">
            <div className="lp-phone">
              <div className="lp-phone-notch"></div>
              <div className="lp-phone-time">9:41</div>
              <div className="lp-phone-icons">●●●● 5G</div>
              <div className="lp-phone-screen">
                <div className="lp-phone-bal">
                  <div className="lp-phone-bal-lbl">Saldo</div>
                  <div className="lp-phone-bal-val">$ 12.847,32</div>
                  <div className="lp-phone-bal-delta">+ $ 1.247,18 hoje</div>
                </div>
                <div className="lp-phone-chart">
                  <div className="lp-phone-chart-head">
                    <span className="lp-phone-chart-pair">BTC/USD</span>
                    <span style={{ color: "var(--lp-green)", fontFamily: "var(--lp-font-mono)" }}>+1.42%</span>
                  </div>
                  <PhoneChart/>
                </div>
                <div className="lp-phone-ops">
                  <div className="lp-phone-op lp-phone-op-up">▲ COMPRA</div>
                  <div className="lp-phone-op lp-phone-op-dn">▼ VENDA</div>
                </div>
              </div>
            </div>

            <div className="lp-phone-float lp-phone-float-a">
              <div className="lp-phone-float-ic" style={{ background: "linear-gradient(135deg,#00d68f,#00b878)", color: "#03150e" }}>{Ico.up()}</div>
              <div>
                <div className="lp-phone-float-t">+$ 892,40</div>
                <div className="lp-phone-float-s">EUR/USD · 60s</div>
              </div>
            </div>
            <div className="lp-phone-float lp-phone-float-b">
              <div className="lp-phone-float-ic" style={{ background: "linear-gradient(135deg,#41d4ff,#1a8fcc)" }}>{Ico.bolt()}</div>
              <div>
                <div className="lp-phone-float-t">Saque aprovado</div>
                <div className="lp-phone-float-s">Pix · 38 segundos</div>
              </div>
            </div>
            <div className="lp-phone-float lp-phone-float-c">
              <div className="lp-phone-float-ic" style={{ background: "linear-gradient(135deg,#8b5cf6,#6d3fd1)" }}>{Ico.chart()}</div>
              <div>
                <div className="lp-phone-float-t">94% acerto</div>
                <div className="lp-phone-float-s">Últimos 50 trades</div>
              </div>
            </div>
          </div>

          <div className="lp-showcase-text lp-reveal">
            <div className="lp-block-eyebrow" style={{ marginBottom: 14 }}>Mobile</div>
            <h3>Sua mesa de operações no <em style={{ color: "var(--lp-green)" }}>bolso.</em></h3>
            <p>
              A mesma plataforma, a mesma execução, a mesma estabilidade. Direto do navegador do seu
              iPhone ou Android — sem precisar instalar nada. Mobile-first de verdade, não um app
              empurrado pra você.
            </p>
            <ul className="lp-list">
              <li><span className="lp-list-bullet">{Ico.check()}</span> Funciona em qualquer navegador moderno</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Notificações push nativas</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Adicione à tela inicial como app</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Modo offline para análise de gráficos</li>
            </ul>
            <button className="lp-btn lp-btn-primary" onClick={()=>goToAuth("register")}>
              Analisar pelo celular <span className="lp-chev-right"></span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   HOW IT WORKS — TIMELINE
   =================================================================== */
function HowItWorks() {
  const steps = [
    { n: "01", t: "Crie sua conta", d: "Email, senha e pronto. Sem documentos, sem espera. 60 segundos." },
    { n: "02", t: "Ative sua conta", d: "A partir de $10 via Pix, cartão ou cripto. Crédito instantâneo." },
    { n: "03", t: "Pratique sua análise", d: "200+ ativos, gráficos profissionais, execução em 38ms. Simulação de $50k inclusa." },
    { n: "04", t: "Acompanhe seus resultados", d: "Resultados variáveis conforme as condições de mercado. Saques via Pix em até 15 minutos." },
  ];
  return (
    <section className="lp-block">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">Como funciona</div>
          <h2 className="lp-h2">Do cadastro à sua primeira análise, <em>em minutos.</em></h2>
          <p className="lp-block-lede">
            Sem burocracia. Sem KYC interminável. Sem letra miúda. O caminho mais direto entre você e o mercado.
          </p>
        </div>
        <div className="lp-steps lp-reveal">
          {steps.map((s, i) => (
            <div className="lp-step" key={i} style={{ transitionDelay: `${i * 80}ms` }}>
              <div className="lp-step-num">
                <span className="lp-step-num-val">{s.n}</span>
              </div>
              <h4>{s.t}</h4>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   AFFILIATE MOCKUP + SECTION
   =================================================================== */
function AffiliateMockup() {
  // simple animated bar chart
  const bars = [38, 52, 47, 64, 71, 82, 95, 88, 102, 118, 134, 142];
  return (
    <div className="lp-mockup lp-aff-mockup">
      <div className="lp-mockup-glow"></div>
      <div className="lp-aff-head">
        <div className="lp-aff-title-row">
          <div style={{ width: 32, height: 32, borderRadius: 8,
                        background: "linear-gradient(135deg, var(--lp-green), var(--lp-green-2))",
                        display: "grid", placeItems: "center", fontWeight: 800, color: "#03150e" }}>F</div>
          <div>
            <div className="lp-aff-title">Painel de Afiliados</div>
            <div className="lp-aff-title-sub">Últimos 30 dias</div>
          </div>
        </div>
        <div className="lp-aff-balance">
          <div className="lp-aff-bal-val">$ 14.842,18</div>
          <div className="lp-aff-bal-lbl">Saldo disponível</div>
        </div>
      </div>
      <div className="lp-aff-tiles">
        <div className="lp-aff-tile">
          <div className="lp-aff-tile-v">2.847</div>
          <div className="lp-aff-tile-l">Cliques</div>
          <div className="lp-aff-tile-d">↑ 24%</div>
        </div>
        <div className="lp-aff-tile">
          <div className="lp-aff-tile-v">412</div>
          <div className="lp-aff-tile-l">Cadastros</div>
          <div className="lp-aff-tile-d">↑ 31%</div>
        </div>
        <div className="lp-aff-tile">
          <div className="lp-aff-tile-v">187</div>
          <div className="lp-aff-tile-l">FTDs</div>
          <div className="lp-aff-tile-d">↑ 42%</div>
        </div>
      </div>
      <div className="lp-aff-chart">
        <svg viewBox="0 0 320 120" style={{ width: "100%", height: "100%" }} preserveAspectRatio="none">
          <defs>
            <linearGradient id="lp-aff-bar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d68f"/>
              <stop offset="100%" stopColor="#00b878"/>
            </linearGradient>
          </defs>
          {bars.map((v, i) => (
            <rect
              key={i}
              x={10 + i * 25}
              y={120 - (v / 150) * 100}
              width={18}
              height={(v / 150) * 100}
              rx="2"
              fill="url(#lp-aff-bar)"
              opacity={0.4 + (i / bars.length) * 0.6}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

function Affiliate() {
  return (
    <section className="lp-block" id="affiliate" style={{ background: "linear-gradient(180deg, transparent, rgba(0,214,143,0.02), transparent)" }}>
      <div className="lp-section">
        <div className="lp-showcase reverse lp-reveal">
          <div className="lp-showcase-text">
            <div className="lp-block-eyebrow" style={{ marginBottom: 14 }}>Programa de afiliados</div>
            <h3>Receba até <span style={{ color: "var(--lp-green)" }}>70% de RevShare</span> indicando novos usuários</h3>
            <p>
              Painel completo com analytics em tempo real, sub-afiliados, postbacks, ofertas
              personalizadas e pagamentos automáticos. Para criadores, traffic owners e media buyers.
            </p>
            <ul className="lp-list">
              <li><span className="lp-list-bullet">{Ico.check()}</span> Comissões vitalícias por trader</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Sub-afiliados em 2 níveis</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Postbacks customizáveis e API completa</li>
              <li><span className="lp-list-bullet">{Ico.check()}</span> Saque a partir de $ 20 — sem mínimos abusivos</li>
            </ul>
            <button className="lp-btn lp-btn-primary" onClick={goToAffiliate}>
              Tornar-se afiliado <span className="lp-chev-right"></span>
            </button>
          </div>
          <AffiliateMockup/>
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   SECURITY
   =================================================================== */
function Security() {
  const items = [
    { ic: Ico.lock,   t: "Criptografia AES-256", d: "Mesmo padrão usado por bancos centrais para dados em trânsito e em repouso." },
    { ic: Ico.shield, t: "Segregação de fundos", d: "Capital dos clientes mantido separado em contas custodiadas auditadas." },
    { ic: Ico.cpu,    t: "Infraestrutura tier-3", d: "Servidores em 7 regiões, uptime 99.99%, mitigação anti-DDoS 24/7." },
    { ic: Ico.check,  t: "2FA + biometria",      d: "Verificação em dois fatores obrigatória para saques e mudanças sensíveis." },
  ];
  return (
    <section className="lp-block" id="security">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">Segurança</div>
          <h2 className="lp-h2">Seu capital, <em>protegido como num cofre.</em></h2>
          <p className="lp-block-lede">
            Infraestrutura de nível bancário, auditoria contínua e processos pensados desde o dia um
            para proteger cada centavo dos nossos traders.
          </p>
        </div>
        <div className="lp-security-grid">
          {items.map((it, i) => (
            <div className="lp-sec-card lp-reveal" key={i} style={{ transitionDelay: `${i*60}ms` }}>
              <div className="lp-sec-icon">{it.ic()}</div>
              <h4>{it.t}</h4>
              <p>{it.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===================================================================
   FAQ
   =================================================================== */
const FAQS = [
  { q: "Como faço para começar?",
    a: "Crie sua conta em menos de 60 segundos, valide seu e-mail e comece a treinar imediatamente na conta de simulação, com $ 50 mil fictícios e sem prazo de validade, para fins educacionais." },
  { q: "Quanto tempo leva para sacar meu saldo?",
    a: "Saques via Pix são aprovados em até 15 minutos. Cripto e transferências internacionais levam entre 1 e 24h dependendo da rede. Não cobramos taxa sobre o seu saque." },
  { q: "Qual o depósito mínimo?",
    a: "$ 10 — um dos menores do mercado. Suportamos Pix, cartão, USDT (TRC-20/ERC-20), Bitcoin e transferência bancária internacional." },
  { q: "A Ferox é regulamentada?",
    a: "Operamos sob licença internacional com auditoria contínua de fundos e processos. Nosso compliance financeiro segue padrões SOC 2, com segregação total entre capital operacional e dos clientes." },
  { q: "Como funciona o programa de afiliados?",
    a: "Você recebe um link único, divulga e recebe de 30% a 70% de RevShare sobre cada usuário indicado, com painel completo de analytics, sub-afiliados e pagamentos automáticos." },
  { q: "Posso usar pelo celular?",
    a: "Sim. A plataforma é 100% web e foi desenhada mobile-first — funciona perfeitamente no navegador do iPhone e Android, sem precisar instalar nada." },
];

function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section className="lp-block" id="faq">
      <div className="lp-section">
        <div className="lp-block-head lp-reveal">
          <div className="lp-block-eyebrow">Dúvidas</div>
          <h2 className="lp-h2">Tudo o que você precisa saber.</h2>
        </div>
        <div className="lp-faq lp-reveal">
          {FAQS.map((it, i) => (
            <FAQItem key={i} item={it} isOpen={open === i} onToggle={() => setOpen(open === i ? -1 : i)}/>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQItem({ item, isOpen, onToggle }) {
  const ref = useRef(null);
  return (
    <div className="lp-faq-item">
      <button className="lp-faq-q" aria-expanded={isOpen} onClick={onToggle}>
        <span>{item.q}</span>
        <span className="lp-faq-q-chev">{Ico.plus()}</span>
      </button>
      <div className="lp-faq-a" style={{ maxHeight: isOpen ? ((ref.current?.scrollHeight || 600) + 30) : 0 }}>
        <div className="lp-faq-a-inner" ref={ref}>{item.a}</div>
      </div>
    </div>
  );
}

/* ===================================================================
   FINAL CTA + FOOTER
   =================================================================== */
function FinalCTA() {
  return (
    <section className="lp-block" style={{ paddingTop: 40 }}>
      <div className="lp-section">
        <div className="lp-final lp-reveal">
          <div className="lp-final-inner">
            <span className="lp-eyebrow" style={{ background: "rgba(0,214,143,0.10)", borderColor: "rgba(0,214,143,0.25)" }}>
              <span className="lp-eyebrow-dot"></span>
              Aberto 24/7 · sem cartão de crédito
            </span>
            <h2>Sua próxima análise<br/><em>começa agora.</em></h2>
            <p>
              Crie sua conta em 60 segundos e receba $ 50.000 em conta de simulação para treinar. Sem compromisso, sem letra miúda.
            </p>
            <div className="lp-final-ctas">
              <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={()=>goToAuth("register")}>
                Começar agora <span className="lp-chev-right"></span>
              </button>
              <button className="lp-btn lp-btn-ghost lp-btn-lg" onClick={()=>goToAuth("login")}>
                Entrar na minha conta
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-section">
        <div className="lp-footer-grid">
          <div>
            <a href="#" className="lp-logo"><span className="lp-logo-mark"></span> FEROX</a>
            <p className="lp-footer-brand">
              Plataforma global de negociação de ativos digitais e derivativos.
              Operada por Ferox Holdings — todos os direitos reservados.
            </p>
          </div>
          <div className="lp-footer-col">
            <h5>Produto</h5>
            <a href="#platform">Trade Room</a>
            <a href="#">Aplicativo</a>
            <a href="#">Tipos de conta</a>
            <a href="#">API</a>
          </div>
          <div className="lp-footer-col">
            <h5>Empresa</h5>
            <a href="#">Sobre</a>
            <a href="#">Carreiras</a>
            <a href="#affiliate">Afiliados</a>
            <a href="#">Imprensa</a>
          </div>
          <div className="lp-footer-col">
            <h5>Suporte</h5>
            <a href="#faq">FAQ</a>
            <a href="#">Central de ajuda</a>
            <a href="#">Contato</a>
            <a href="#">Termos · Privacidade</a>
          </div>
        </div>

        <div className="lp-footer-legal">
          <strong style={{ color: "var(--lp-text)" }}>Aviso:</strong> a Ferox é uma plataforma de educação e simulação voltada à análise de mercado.
          Os conteúdos têm fins exclusivamente educacionais e não constituem recomendação, oferta ou aconselhamento de investimento.
          Operações em mercado real envolvem risco e podem resultar em perda de capital; os resultados são variáveis conforme a
          volatilidade dos ativos e resultados passados não garantem resultados futuros. Pratique gestão de risco e utilize apenas
          capital que você pode se permitir perder.
        </div>

        <div className="lp-footer-bottom">
          <div>© 2026 Ferox · Todos os direitos reservados</div>
          <div style={{ display: "flex", gap: 20 }}>
            <a href="#">Termos</a>
            <a href="#">Privacidade</a>
            <a href="#">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ===================================================================
   ROOT
   =================================================================== */
function Landing() {
  const ref = useReveal();
  return (
    <div className="lp-root" ref={ref}>
      <div className="lp-ambient"></div>
      <div className="lp-grid-bg"></div>
      <div className="lp-wrap">
        <Nav/>
        <Hero/>
        <Ticker/>
        <Partners/>
        <Benefits/>
        <PlatformShowcase/>
        <Stats/>
        <Testimonials/>
        <MobileShowcase/>
        <HowItWorks/>
        <Security/>
        <Affiliate/>
        <FAQ/>
        <FinalCTA/>
        <Footer/>
      </div>
    </div>
  );
}

window.FeroxLanding = Landing;
