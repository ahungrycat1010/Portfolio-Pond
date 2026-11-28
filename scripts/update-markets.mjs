// Fetch stock indices, FX and oil from Yahoo Finance's chart API and write
// public/data/markets.json for the market views section.
//
// Yahoo does not allow browser (CORS) requests, so this runs server-side:
// locally with `npm run markets`, or on a schedule via
// .github/workflows/markets.yml.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'data', 'markets.json');

const SYMBOLS = {
  jkse: { symbol: '^JKSE', name: 'IDX Composite', kind: 'index' },
  ftse: { symbol: '^FTSE', name: 'FTSE 100', kind: 'index' },
  hsi: { symbol: '^HSI', name: 'Hang Seng', kind: 'index' },
  usdidr: { symbol: 'IDR=X', name: 'USD/IDR', kind: 'fx' },
  gbpusd: { symbol: 'GBPUSD=X', name: 'GBP/USD', kind: 'fx' },
  usdhkd: { symbol: 'HKD=X', name: 'USD/HKD', kind: 'fx' },
  brent: { symbol: 'BZ=F', name: 'Brent crude', kind: 'oil' },
  wti: { symbol: 'CL=F', name: 'WTI crude', kind: 'oil' },
  shel: { symbol: 'SHEL.L', name: 'Shell', kind: 'equity' },
  xle: { symbol: 'XLE', name: 'US Energy Select (XLE)', kind: 'equity' },
  bae: { symbol: 'BA.L', name: 'BAE Systems', kind: 'equity' },
  ita: { symbol: 'ITA', name: 'US Aerospace & Defense (ITA)', kind: 'equity' },
};

async function fetchQuote(key, { symbol, name, kind }) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=3mo&interval=1d`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (portfolio-pond market updater)' } });
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const json = await res.json();
  const r = json.chart?.result?.[0];
  if (!r) throw new Error(`${symbol}: no data`);
  const closes = r.indicators.quote[0].close;
  const history = r.timestamp
    .map((t, i) => [t, closes[i]])
    .filter(([, c]) => c != null)
    .map(([t, c]) => [t, +c.toFixed(kind === 'fx' && c < 50 ? 5 : 2)]);
  // Drop bad prints: a point far from the median of its neighbours (Yahoo
  // occasionally serves a stray tick, and futures roll between contracts).
  const tol = kind === 'fx' ? 0.015 : 0.06;
  const clean = history.filter(([, c], i) => {
    const near = history.slice(Math.max(0, i - 3), i + 4).map(([, v]) => v).filter((_, j, arr) => arr.length > 1);
    const sorted = [...near].sort((x, y) => x - y);
    const med = sorted[Math.floor(sorted.length / 2)];
    return Math.abs(c / med - 1) < tol;
  });
  history.length = 0;
  history.push(...clean);
  // price and change come from the same daily series the sparkline shows
  const price = history.at(-1)[1];
  const prev = history.at(-2)?.[1] ?? price;
  return [
    key,
    {
      name,
      kind,
      symbol,
      currency: r.meta.currency,
      price,
      prevClose: prev,
      change: price - prev,
      changePct: ((price - prev) / prev) * 100,
      time: Math.max(r.meta.regularMarketTime, history.at(-1)[0]),
      history: history.slice(-60),
    },
  ];
}

const results = await Promise.allSettled(Object.entries(SYMBOLS).map(([k, v]) => fetchQuote(k, v)));
const quotes = {};
for (const r of results) {
  if (r.status === 'fulfilled') quotes[r.value[0]] = r.value[1];
  else console.error(r.reason.message);
}
if (!Object.keys(quotes).length) {
  console.error('No quotes fetched; leaving existing data untouched.');
  process.exit(1);
}

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), source: 'Yahoo Finance', quotes }) + '\n');
console.log(`wrote ${Object.keys(quotes).length} quotes to public/data/markets.json`);
