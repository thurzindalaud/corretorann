// Asset catalog — broad set across categories
// Each asset has: sym, name, type, price, decimals, payout, expiry (categories of expiration)
//   expiry: array of ["short5"|"short15"|"long"] — drives the Avalon-style category filters
//   region: "ww" (worldwide) | "br" (brazil-specific)
//   trending: boolean — surfaced in "Trending" tab

const A = (sym, name, type, price, decimals, payout, opts = {}) => ({
  sym, name, type, price, decimals, payout,
  expiry: opts.expiry || ["short5", "short15", "long"],
  region: opts.region || "ww",
  trending: !!opts.trending,
  hot: !!opts.hot,
  // 5m change ~ random-ish deterministic from sym
  ch5m: opts.ch5m ?? null,
});

// pseudo-deterministic change %
function seedNum(s, k = 0) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i) + k) | 0;
  return ((h >>> 0) % 1000) / 1000;
}
function ch(sym) {
  const n = seedNum(sym, 7);
  return Math.round((n - 0.5) * 180) / 100; // -0.9% to +0.9%
}

const ASSETS_FULL = [
  // FOREX MAJORS
  A("EUR/USD","Euro / Dólar","FX",1.0842,4,87,{trending:true}),
  A("GBP/USD","Libra Esterlina / Dólar","FX",1.2654,4,85,{trending:true}),
  A("USD/JPY","Dólar / Iene","FX",154.32,3,84),
  A("USD/CHF","Dólar / Franco Suíço","FX",0.8932,4,83),
  A("AUD/USD","Dólar Australiano / Dólar","FX",0.6582,4,82),
  A("NZD/USD","Dólar Neozelandês / Dólar","FX",0.5984,4,82),
  A("USD/CAD","Dólar / Dólar Canadense","FX",1.3712,4,83),
  A("EUR/JPY","Euro / Iene","FX",167.42,3,83),
  A("EUR/GBP","Euro / Libra","FX",0.8572,4,82),
  A("GBP/JPY","Libra / Iene","FX",195.21,3,83),
  A("EUR/CHF","Euro / Franco Suíço","FX",0.9684,4,82),
  A("AUD/JPY","Dólar Australiano / Iene","FX",101.42,3,82),
  A("CHF/JPY","Franco Suíço / Iene","FX",172.83,3,81),
  A("EUR/AUD","Euro / Dólar Australiano","FX",1.6464,4,81),
  A("GBP/AUD","Libra / Dólar Australiano","FX",1.9214,4,81),
  // EM / Exotics
  A("USD/BRL","Dólar / Real","FX",5.0421,4,86,{region:"br",trending:true}),
  A("USD/MXN","Dólar / Peso Mexicano","FX",17.0421,4,84),
  A("USD/TRY","Dólar / Lira Turca","FX",32.4218,4,85,{trending:true}),
  A("USD/ZAR","Dólar / Rand Sul-africano","FX",18.6218,4,83),
  A("USD/CNH","Dólar / Yuan Offshore","FX",7.2412,4,82),
  A("USD/INR","Dólar / Rupia Indiana","FX",83.2412,4,82),
  A("USD/SGD","Dólar / Dólar de Singapura","FX",1.3412,4,81),
  A("USD/HKD","Dólar / Dólar de Hong Kong","FX",7.8024,4,80),
  A("USD/RUB","Dólar / Rublo Russo","FX",92.4412,4,82),
  A("USD/PLN","Dólar / Złoty Polonês","FX",3.9821,4,81),
  A("USD/SEK","Dólar / Coroa Sueca","FX",10.4218,4,81),
  A("EUR/BRL","Euro / Real","FX",5.4612,4,84,{region:"br"}),
  A("GBP/BRL","Libra / Real","FX",6.3818,4,84,{region:"br"}),

  // FOREX OTC (24/7, higher payout)
  A("EUR/USD OTC","EUR / USD (OTC)","OTC",1.0840,4,92,{trending:true,hot:true}),
  A("GBP/USD OTC","GBP / USD (OTC)","OTC",1.2652,4,91,{trending:true}),
  A("USD/JPY OTC","USD / JPY (OTC)","OTC",154.30,3,90,{hot:true}),
  A("USD/BRL OTC","USD / BRL (OTC)","OTC",5.0418,4,90,{region:"br",hot:true,trending:true}),
  A("EUR/BRL OTC","EUR / BRL (OTC)","OTC",5.4610,4,89,{region:"br"}),
  A("AUD/USD OTC","AUD / USD (OTC)","OTC",0.6580,4,89),
  A("EUR/JPY OTC","EUR / JPY (OTC)","OTC",167.40,3,89),
  A("USD/TRY OTC","USD / TRY (OTC)","OTC",32.4216,4,90),
  A("USD/MXN OTC","USD / MXN (OTC)","OTC",17.0420,4,89),
  A("USD/ZAR OTC","USD / ZAR (OTC)","OTC",18.6216,4,88),
  A("USD/PEN OTC","USD / PEN (OTC)","OTC",0.3325,4,87),
  A("NZD/USD OTC","NZD / USD (OTC)","OTC",0.5982,4,88),
  A("GBP/CAD OTC","GBP / CAD (OTC)","OTC",1.8740,4,87),
  A("EUR/CHF OTC","EUR / CHF (OTC)","OTC",0.9682,4,87),

  // CRYPTO
  A("BTC/USD","Bitcoin / USD","CRYPTO",67842.10,1,92,{trending:true,hot:true}),
  A("ETH/USD","Ethereum / USD","CRYPTO",3284.40,2,90,{trending:true}),
  A("SOL/USD","Solana / USD","CRYPTO",168.42,2,88,{trending:true}),
  A("XRP/USD","Ripple / USD","CRYPTO",0.5384,4,87),
  A("ADA/USD","Cardano / USD","CRYPTO",0.4612,4,86),
  A("DOGE/USD","Dogecoin / USD","CRYPTO",0.1612,4,86,{hot:true}),
  A("BNB/USD","Binance Coin / USD","CRYPTO",584.20,2,87),
  A("LTC/USD","Litecoin / USD","CRYPTO",84.40,2,85),
  A("AVAX/USD","Avalanche / USD","CRYPTO",34.42,2,85),
  A("DOT/USD","Polkadot / USD","CRYPTO",7.41,2,84),
  A("MATIC/USD","Polygon / USD","CRYPTO",0.5821,4,84),
  A("LINK/USD","Chainlink / USD","CRYPTO",14.84,2,84),
  A("TRX/USD","TRON / USD","CRYPTO",0.1242,4,83),
  A("TON/USD","Toncoin / USD","CRYPTO",6.28,2,84),
  A("SHIB/USD","Shiba Inu / USD","CRYPTO",0.000024,6,82),
  A("ATOM/USD","Cosmos / USD","CRYPTO",8.42,2,83),
  // Crypto OTC
  A("BTC/USD OTC","Bitcoin / USD (OTC)","OTC",67800,1,93,{hot:true}),
  A("ETH/USD OTC","Ethereum / USD (OTC)","OTC",3282,2,92),

  // STOCKS — US
  A("AAPL","Apple Inc.","STOCK",218.42,2,80,{trending:true}),
  A("TSLA","Tesla Inc.","STOCK",247.18,2,82,{trending:true,hot:true}),
  A("MSFT","Microsoft Corp.","STOCK",421.80,2,79),
  A("GOOGL","Alphabet Inc.","STOCK",168.20,2,80),
  A("AMZN","Amazon.com","STOCK",184.40,2,80),
  A("META","Meta Platforms","STOCK",512.18,2,80),
  A("NVDA","NVIDIA Corp.","STOCK",118.42,2,82,{hot:true,trending:true}),
  A("NFLX","Netflix Inc.","STOCK",684.20,2,79),
  A("COIN","Coinbase","STOCK",240.18,2,80),
  A("DIS","Walt Disney","STOCK",96.40,2,78),
  A("V","Visa Inc.","STOCK",278.20,2,78),
  A("JPM","JPMorgan Chase","STOCK",218.40,2,78),
  A("BABA","Alibaba Group","STOCK",84.20,2,80),
  A("AMD","Advanced Micro Devices","STOCK",148.40,2,80),

  // COMMODITIES
  A("GOLD","Ouro (XAU/USD)","COMMODITY",2342.10,2,86,{trending:true}),
  A("SILVER","Prata (XAG/USD)","COMMODITY",28.42,2,85),
  A("OIL","Petróleo WTI","COMMODITY",78.42,2,84,{trending:true}),
  A("COPPER","Cobre","COMMODITY",4.42,2,83),
  A("GAS","Gás Natural","COMMODITY",2.42,3,82),
  A("PLAT","Platina","COMMODITY",942.40,2,82),

  // INDICES
  A("SPX","S&P 500","INDEX",5421.20,2,84,{trending:true}),
  A("DJI","Dow Jones 30","INDEX",39842.10,1,83),
  A("IXIC","NASDAQ Composite","INDEX",17284.40,1,84),
  A("DAX","DAX 40 (Alemanha)","INDEX",18421.20,1,82),
  A("FTSE","FTSE 100 (Reino Unido)","INDEX",8224.40,1,82),
  A("CAC","CAC 40 (França)","INDEX",7842.18,1,81),
  A("NK225","Nikkei 225 (Japão)","INDEX",38421.40,1,81),
  A("HSI","Hang Seng (Hong Kong)","INDEX",17842.18,1,80),
  A("IBOV","Ibovespa","INDEX",128421.40,1,84,{region:"br",trending:true}),
];

// Fill ch5m
ASSETS_FULL.forEach(a => { if (a.ch5m == null) a.ch5m = ch(a.sym); });

// Expiry categories — derive defaults by type
ASSETS_FULL.forEach(a => {
  if (a.type === "OTC")      a.expiry = ["short5", "short15"];
  else if (a.type === "FX")  a.expiry = ["short5", "short15", "long"];
  else if (a.type === "CRYPTO") a.expiry = ["short5", "short15", "long"];
  else if (a.type === "STOCK")  a.expiry = ["short15", "long"];
  else if (a.type === "INDEX")  a.expiry = ["short15", "long"];
  else if (a.type === "COMMODITY") a.expiry = ["short15", "long"];
});

window.ASSETS_FULL = ASSETS_FULL;
