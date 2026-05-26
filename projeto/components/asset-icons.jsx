// AssetIcon — renders a flag pair for FX, brand circle for crypto/commodity/stock/index
// Uses hatscripts circle-flags CDN (free, ISC license) for country flags.
const FLAG_CDN = "https://hatscripts.github.io/circle-flags/flags/";

const CRYPTO = {
  BTC: { bg: "#f7931a", sym: "₿", color: "#fff" },
  ETH: { bg: "#627eea", sym: "Ξ", color: "#fff" },
  SOL: { bg: "#000",    sym: "S", color: "#9945ff" },
  XRP: { bg: "#23292f", sym: "X", color: "#fff" },
  ADA: { bg: "#0033ad", sym: "A", color: "#fff" },
  DOGE:{ bg: "#c2a633", sym: "Ð", color: "#fff" },
  BNB: { bg: "#f0b90b", sym: "B", color: "#000" },
  LTC: { bg: "#345d9d", sym: "Ł", color: "#fff" },
  MATIC:{ bg: "#8247e5", sym: "M", color: "#fff" },
  AVAX:{ bg: "#e84142", sym: "A", color: "#fff" },
  DOT: { bg: "#e6007a", sym: "•", color: "#fff" },
  LINK:{ bg: "#2a5ada", sym: "L", color: "#fff" },
  TRX: { bg: "#ff060a", sym: "T", color: "#fff" },
  TON: { bg: "#0098ea", sym: "T", color: "#fff" },
  SHIB:{ bg: "#ffa409", sym: "S", color: "#fff" },
  ATOM:{ bg: "#2e3148", sym: "⚛", color: "#fff" },
};

const COMMODITY = {
  GOLD:   { bg: "linear-gradient(135deg,#ffd35a,#c89a2c)", sym: "Au", color: "#3a2a00" },
  SILVER: { bg: "linear-gradient(135deg,#e6e9ef,#a8b0bd)", sym: "Ag", color: "#3a3a3a" },
  OIL:    { bg: "#1a1a1a", sym: "🛢", color: "#fff" },
  COPPER: { bg: "linear-gradient(135deg,#d27c52,#a45a35)", sym: "Cu", color: "#fff" },
  GAS:    { bg: "#1e88e5", sym: "NG", color: "#fff" },
  PLAT:   { bg: "#b8c0ce", sym: "Pt", color: "#1c1f26" },
};

const STOCK = {
  AAPL:  { bg: "#000",  sym: "", logo: "" },
  TSLA:  { bg: "#e31937", sym: "T", color: "#fff" },
  MSFT:  { bg: "#fff", sym: "M", color: "#0078d4" },
  GOOGL: { bg: "#fff", sym: "G", color: "#4285f4" },
  AMZN:  { bg: "#232f3e", sym: "a", color: "#ff9900" },
  META:  { bg: "#1877f2", sym: "M", color: "#fff" },
  NVDA:  { bg: "#76b900", sym: "N", color: "#000" },
  NFLX:  { bg: "#000", sym: "N", color: "#e50914" },
  COIN:  { bg: "#0052ff", sym: "C", color: "#fff" },
  DIS:   { bg: "#1d3661", sym: "D", color: "#fff" },
  V:     { bg: "#1a1f71", sym: "V", color: "#f7b600" },
  JPM:   { bg: "#0061a0", sym: "J", color: "#fff" },
  BABA:  { bg: "#ff6a00", sym: "阿", color: "#fff" },
  AMD:   { bg: "#000", sym: "A", color: "#ed1c24" },
};

const INDEX_ICON = {
  SPX:   { bg: "#0a3b66", sym: "S&P", color: "#fff" },
  DJI:   { bg: "#1a1a1a", sym: "DJ",  color: "#fff" },
  IXIC:  { bg: "#0078d4", sym: "Nq",  color: "#fff" },
  DAX:   { bg: "#000",    sym: "DAX", color: "#dd0000" },
  FTSE:  { bg: "#012169", sym: "FT",  color: "#fff" },
  CAC:   { bg: "#002395", sym: "CAC", color: "#fff" },
  NK225: { bg: "#bc002d", sym: "日",  color: "#fff" },
  HSI:   { bg: "#de2910", sym: "恒",  color: "#fff" },
  IBOV:  { bg: "#009c3b", sym: "IB",  color: "#fff" },
};

// Map FX symbols → country codes for flag rendering
const FX_FLAGS = {
  USD: "us", EUR: "eu", GBP: "gb", JPY: "jp", CHF: "ch", AUD: "au", NZD: "nz", CAD: "ca",
  BRL: "br", MXN: "mx", ARS: "ar", CLP: "cl", COP: "co", PEN: "pe", TRY: "tr", ZAR: "za",
  CNY: "cn", HKD: "hk", SGD: "sg", INR: "in", KRW: "kr", RUB: "ru", PLN: "pl", SEK: "se",
  NOK: "no", DKK: "dk", THB: "th", IDR: "id", MYR: "my", PHP: "ph", VND: "vn", AED: "ae",
  SAR: "sa", ILS: "il", EGP: "eg", NGN: "ng", KES: "ke",
};

function FlagImg({ code, size = 22 }) {
  if (!code) return null;
  return (
    <img src={`${FLAG_CDN}${code}.svg`} alt={code}
         loading="lazy"
         style={{ width: size, height: size, borderRadius: "50%", display: "block",
                  background: "#0e1116", flexShrink: 0 }}/>
  );
}

function BrandCircle({ data, size }) {
  if (!data) return null;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%",
                  background: data.bg, color: data.color || "#fff",
                  display: "grid", placeItems: "center",
                  fontWeight: 700, fontSize: size * 0.5,
                  fontFamily: "Inter, system-ui, sans-serif",
                  flexShrink: 0,
                  boxShadow: "0 0 0 1px rgba(255,255,255,.05)" }}>
      {data.sym}
    </div>
  );
}

// Main AssetIcon. Accepts an asset object. Renders pair for FX/OTC,
// brand circle for crypto/stock/commodity/index.
function AssetIcon({ asset, size = 26, otcBadge = true }) {
  if (!asset) return null;
  const t = asset.type;
  const isOTC = t === "OTC" || /OTC/i.test(asset.sym);
  // FX / OTC — flag pair
  if (t === "FX" || t === "OTC") {
    const sym = asset.sym.replace(/\s*OTC\s*/i, "").trim();
    const [base, quote] = sym.split("/");
    const b = FX_FLAGS[base] || null;
    const q = FX_FLAGS[quote] || null;
    const small = Math.round(size * 0.75);
    return (
      <div style={{ position: "relative", width: size + small * 0.45, height: size, flexShrink: 0 }}>
        <div style={{ position: "absolute", left: 0, top: (size - size) / 2 }}>
          <FlagImg code={b} size={size}/>
        </div>
        <div style={{ position: "absolute", right: 0, top: size - small, zIndex: 2,
                      borderRadius: "50%", boxShadow: "0 0 0 2px var(--t-bg, #0e1116)" }}>
          <FlagImg code={q} size={small}/>
        </div>
        {isOTC && otcBadge && (
          <div style={{ position: "absolute", left: -2, bottom: -3, zIndex: 3,
                        background: "#f59e0b", color: "#1c1200",
                        fontSize: Math.max(7, size * 0.32), fontWeight: 800,
                        padding: "1px 4px", borderRadius: 4, lineHeight: 1,
                        boxShadow: "0 0 0 1.5px var(--t-bg, #0e1116)" }}>
            OTC
          </div>
        )}
      </div>
    );
  }
  // Crypto
  if (t === "CRYPTO") {
    const code = asset.sym.split("/")[0];
    return <BrandCircle data={CRYPTO[code]} size={size}/>;
  }
  if (t === "COMMODITY") return <BrandCircle data={COMMODITY[asset.sym]} size={size}/>;
  if (t === "STOCK")     return <BrandCircle data={STOCK[asset.sym]} size={size}/>;
  if (t === "INDEX")     return <BrandCircle data={INDEX_ICON[asset.sym]} size={size}/>;
  // Fallback
  return (
    <div style={{ width: size, height: size, borderRadius: "50%",
                  background: "#2a2f3a", color: "#9aa3b5",
                  display: "grid", placeItems: "center",
                  fontSize: size * 0.4, fontWeight: 700, flexShrink: 0 }}>
      {asset.sym.slice(0,2)}
    </div>
  );
}

window.AssetIcon = AssetIcon;
window.FlagImg = FlagImg;
