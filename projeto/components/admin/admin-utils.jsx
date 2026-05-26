/* ============================================================
   FEROX · ADMIN — utilities (formatters, hooks, sparkline)
   ============================================================ */

const fmtMoney = (n, dec = 2) => {
  if (n == null || isNaN(n)) return "$ —";
  const v = Math.abs(n);
  if (v >= 1e9) return "$ " + (n / 1e9).toFixed(2) + "B";
  if (v >= 1e6) return "$ " + (n / 1e6).toFixed(2) + "M";
  if (v >= 1e4) return "$ " + (n / 1e3).toFixed(1) + "K";
  return "$ " + n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
};
const fmtNum = (n) => {
  if (n == null || isNaN(n)) return "—";
  return Number(n).toLocaleString("pt-BR");
};
const fmtPct = (n) => {
  if (n == null || isNaN(n)) return "—";
  const s = (n >= 0 ? "+" : "") + n.toFixed(1) + "%";
  return s;
};
const fmtDate = (d) => {
  if (!d) return "—";
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};
const fmtDateShort = (d) => {
  if (!d) return "—";
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
};
const fmtAgo = (d) => {
  if (!d) return "—";
  const x = typeof d === "string" ? new Date(d) : d;
  const s = Math.max(0, (Date.now() - x.getTime()) / 1000);
  if (s < 60) return Math.floor(s) + "s atrás";
  if (s < 3600) return Math.floor(s / 60) + "min atrás";
  if (s < 86400) return Math.floor(s / 3600) + "h atrás";
  return Math.floor(s / 86400) + "d atrás";
};
const initials = (name) =>
  (name || "?").split(" ").filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join("") || "?";

// Avatar background gradient picker (deterministic from string)
const avatarBg = (key = "x") => {
  const palette = [
    "linear-gradient(135deg,#00d68f,#00b878)",
    "linear-gradient(135deg,#41d4ff,#1a8fcc)",
    "linear-gradient(135deg,#8b5cf6,#6d3fd1)",
    "linear-gradient(135deg,#f5b94a,#d99a2a)",
    "linear-gradient(135deg,#ff4d6d,#cc2e50)",
    "linear-gradient(135deg,#5b8aff,#3a64d8)",
    "linear-gradient(135deg,#22c2a4,#16846f)",
  ];
  let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) & 0xffff;
  return palette[h % palette.length];
};

// Sparkline component — width fills container
function Sparkline({ data, color = "var(--np-green)", w = 100, h = 32, fill = true }) {
  const id = "sp" + React.useId().replace(/:/g, "");
  if (!data || data.length < 2) {
    return <svg width={w} height={h}></svg>;
  }
  const min = Math.min(...data), max = Math.max(...data);
  const r = (max - min) || 1;
  const xs = (i) => (i / (data.length - 1)) * w;
  const ys = (v) => h - 2 - ((v - min) / r) * (h - 4);
  const path = data.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(1)} ${ys(v).toFixed(1)}`).join(" ");
  const area = `${path} L ${xs(data.length - 1)} ${h} L 0 ${h} Z`;
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.5"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`}/>}
      <path d={path} stroke={color} strokeWidth="1.4" fill="none"/>
    </svg>
  );
}

// Random-walk generator for mock series
function randomSeries(n, start = 100, vol = 0.05) {
  let v = start; const out = [];
  for (let i = 0; i < n; i++) { v += (Math.random() - 0.45) * v * vol; out.push(Math.max(1, v)); }
  return out;
}

// LineChart — bigger version with axes & area
function LineChart({ data, color = "var(--np-green)", height = 220, label = "" }) {
  const id = "lc" + React.useId().replace(/:/g, "");
  if (!data || data.length < 2) return <div style={{ height }}/>;
  const w = 100, h = 100, pad = 0;
  const min = Math.min(...data), max = Math.max(...data);
  const r = (max - min) || 1;
  const xs = i => (i / (data.length - 1)) * w;
  const ys = v => h - ((v - min) / r) * h;
  const path = data.map((v, i) => `${i ? "L" : "M"} ${xs(i).toFixed(2)} ${ys(v).toFixed(2)}`).join(" ");
  const area = `${path} L ${w} ${h} L 0 ${h} Z`;
  return (
    <div style={{ position: "relative", height }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: "block" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35"/>
            <stop offset="100%" stopColor={color} stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map(p =>
          <line key={p} x1="0" y1={h*p} x2={w} y2={h*p} stroke="rgba(255,255,255,0.04)" strokeWidth="0.2"/>
        )}
        <path d={area} fill={`url(#${id})`}/>
        <path d={path} stroke={color} strokeWidth="0.6" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1.6 }}/>
      </svg>
      {label && <div style={{ position: "absolute", left: 12, top: 8, fontSize: 11, color: "var(--np-text-faint)", letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</div>}
    </div>
  );
}

// Bar chart
function BarChart({ data, color = "var(--np-green)", height = 200, labels = [] }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data) || 1;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height, padding: "8px 0" }}>
      {data.map((v, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 0 }}>
          <div title={`${v}`} style={{
            width: "100%",
            height: `${(v / max) * 100}%`,
            background: `linear-gradient(180deg, ${color}, ${color}66)`,
            borderRadius: 3,
            opacity: 0.4 + (i / data.length) * 0.6,
            transition: "transform .2s",
          }}/>
          {labels[i] && <div style={{ fontSize: 9.5, color: "var(--np-text-faint)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 30 }}>{labels[i]}</div>}
        </div>
      ))}
    </div>
  );
}

// Donut chart
function Donut({ segments, size = 140, label, value }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = size / 2 - 14;
  const cx = size / 2, cy = size / 2;
  let cumul = 0;
  const C = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="14"/>
        {segments.map((seg, i) => {
          const frac = seg.value / total;
          const len = frac * C;
          const dash = `${len} ${C - len}`;
          const off = -cumul * C;
          cumul += frac;
          return (
            <circle key={i}
              cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth="14"
              strokeDasharray={dash} strokeDashoffset={off}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "grid", placeItems: "center",
        flexDirection: "column", textAlign: "center", pointerEvents: "none",
      }}>
        <div>
          <div style={{ fontFamily: "var(--np-font-display)", fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>{value}</div>
          <div style={{ fontSize: 10.5, color: "var(--np-text-faint)", letterSpacing: "0.1em", textTransform: "uppercase" }}>{label}</div>
        </div>
      </div>
    </div>
  );
}

// Heatmap (24×7)
function Heatmap({ data, color = "0,214,143" }) {
  // data: 24*7 array of values 0..1
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(24, 1fr)", gap: 3 }}>
      {data.map((v, i) => (
        <div key={i}
          title={`hora ${i % 24}h, valor ${(v*100).toFixed(0)}%`}
          style={{
            aspectRatio: "1",
            borderRadius: 3,
            background: `rgba(${color}, ${Math.max(0.04, v * 0.85)})`,
            border: v > 0.6 ? `1px solid rgba(${color}, ${v})` : "none",
            transition: "transform .12s",
            cursor: "pointer",
          }}
          onMouseEnter={e => e.target.style.transform = "scale(1.5)"}
          onMouseLeave={e => e.target.style.transform = "scale(1)"}
        />
      ))}
    </div>
  );
}

// Tick interval for "now" display
function useNow(ms = 1000) {
  const [n, setN] = React.useState(Date.now());
  React.useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return n;
}

Object.assign(window, { fmtMoney, fmtNum, fmtPct, fmtDate, fmtDateShort, fmtAgo, initials, avatarBg,
  Sparkline, LineChart, BarChart, Donut, Heatmap, randomSeries, useNow });
