// Mock data for the affiliate dashboard
const today = new Date(2026, 4, 6); // 6 May 2026 (month 0-indexed)

function dateMinus(days) {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  return d;
}
function fmtDate(d) {
  return `${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}.${d.getFullYear()}`;
}
function fmtDateShort(d) {
  return `${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}`;
}

// Generate 60 days of stats
const STATS_DAILY = (() => {
  const seed = (n) => {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  const rows = [];
  for (let i = 0; i < 60; i++) {
    const d = dateMinus(i);
    const r = seed(i);
    const r2 = seed(i + 100);
    const uniques = Math.floor(r * 240 + 80);
    const installs = Math.floor(uniques * (0.55 + r2 * 0.2));
    const regs = Math.floor(installs * (0.18 + r * 0.08));
    const fd = Math.floor(regs * (0.22 + r2 * 0.15));
    const deps = fd + Math.floor(r * 5);
    const profit = Math.floor((deps * (40 + r2 * 90)) * 100) / 100;
    rows.push({
      date: d, uniques, installs, regs, fd, deps, profit,
      depAmount: Math.floor((deps * (80 + r * 200)) * 100) / 100,
      cpa: fd * 35,
    });
  }
  return rows;
})();

const OFFERS = [
  { id: "OF-1042", name: "Ferox Brasil — CPA + Revshare", geo: ["BR"], payout: "$45 CPA + 50% RS", min: "$50", status: "active", icon: "🇧🇷" },
  { id: "OF-1038", name: "Ferox Portugal — Revshare", geo: ["PT"], payout: "60% Revshare", min: "$25", status: "active", icon: "🇵🇹" },
  { id: "OF-1051", name: "Ferox LATAM — Hybrid", geo: ["MX","AR","CL","CO"], payout: "$35 CPA + 40% RS", min: "$50", status: "active", icon: "🌎" },
  { id: "OF-1027", name: "Ferox EU — Revshare", geo: ["ES","IT","DE","FR"], payout: "55% Revshare", min: "$25", status: "active", icon: "🇪🇺" },
  { id: "OF-1019", name: "Ferox India — CPA", geo: ["IN"], payout: "$25 CPA", min: "$30", status: "paused", icon: "🇮🇳" },
];

const PAYMENTS = [
  { id: "PMT-2026-05-01", date: new Date(2026,4,1), amount: 1247.32, method: "USDT TRC20", status: "paid", wallet: "TXk...92aF" },
  { id: "PMT-2026-04-16", date: new Date(2026,3,16), amount: 982.14, method: "USDT TRC20", status: "paid", wallet: "TXk...92aF" },
  { id: "PMT-2026-04-01", date: new Date(2026,3,1), amount: 1503.88, method: "Wire Transfer", status: "paid", wallet: "BR ••• 4421" },
  { id: "PMT-2026-03-16", date: new Date(2026,2,16), amount: 768.20, method: "USDT TRC20", status: "paid", wallet: "TXk...92aF" },
  { id: "PMT-2026-05-13", date: new Date(2026,4,13), amount: 1083.76, method: "USDT TRC20", status: "pending", wallet: "TXk...92aF" },
];

const SUB_AFFILIATES = [
  { id: "u-7841", name: "Carlos Mendes", email: "carlos.m@***.com", joined: new Date(2026,1,12), referrals: 47, earned: 2840.50, share: "5%" },
  { id: "u-7902", name: "Juliana Rocha", email: "juliana.r@***.com", joined: new Date(2026,2,3), referrals: 28, earned: 1620.00, share: "5%" },
  { id: "u-8014", name: "Pedro Almeida", email: "pedro.a@***.com", joined: new Date(2026,2,28), referrals: 12, earned: 540.20, share: "5%" },
  { id: "u-8156", name: "Renata Lima", email: "renata.l@***.com", joined: new Date(2026,3,15), referrals: 6, earned: 220.00, share: "5%" },
];

const POSTBACKS = [
  { id: "PB-001", event: "Registration", url: "https://yourtracker.com/postback?clickid={clickid}&event=reg", status: "active" },
  { id: "PB-002", event: "First Deposit", url: "https://yourtracker.com/postback?clickid={clickid}&event=fd&amount={amount}", status: "active" },
  { id: "PB-003", event: "Deposit", url: "https://yourtracker.com/postback?clickid={clickid}&event=dep&amount={amount}", status: "paused" },
];

const TOP_USERS = [
  { id: "u-91245", country: "BR", joined: new Date(2026,2,14), deposits: 12, total: 4820.00, profit: 1928.00, status: "active" },
  { id: "u-90112", country: "PT", joined: new Date(2026,1,28), deposits: 8, total: 3200.00, profit: 1280.00, status: "active" },
  { id: "u-89764", country: "BR", joined: new Date(2026,1,5), deposits: 6, total: 2150.00, profit: 860.00, status: "active" },
  { id: "u-88923", country: "MX", joined: new Date(2026,0,22), deposits: 5, total: 1700.00, profit: 680.00, status: "inactive" },
  { id: "u-92041", country: "AR", joined: new Date(2026,3,2), deposits: 3, total: 920.00, profit: 368.00, status: "active" },
  { id: "u-92198", country: "ES", joined: new Date(2026,3,11), deposits: 2, total: 540.00, profit: 216.00, status: "active" },
];

window.MOCK = { STATS_DAILY, OFFERS, PAYMENTS, SUB_AFFILIATES, POSTBACKS, TOP_USERS, fmtDate, fmtDateShort, today };
