// "market views": live-ish prices from public/data/markets.json (refreshed by
// scripts/update-markets.mjs on a schedule) plus hand-curated rates and
// decisions from market-notes.js. FX falls back to Frankfurter (ECB rates,
// callable straight from the browser) when the data file is more than a day old.
import { COUNTRIES, DECISIONS, INDUSTRIALS } from './market-notes.js';
import { reveal } from './reveal.js';

const root = document.getElementById('markets');
const status = document.getElementById('markets-status');
const asset = (p) => new URL(p, document.baseURI).href;
const REFRESH_MS = 5 * 60 * 1000;
const STALE_FX_MS = 24 * 3600 * 1000;

const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const opts = d ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'short', year: 'numeric' };
  return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
};
const ago = (ms) => {
  const m = Math.round(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
};

function fmtPrice(q) {
  if (q.kind === 'fx') return q.price >= 100 ? q.price.toLocaleString('en-GB', { maximumFractionDigits: 0 }) : q.price.toFixed(4);
  if (q.kind === 'oil') return `$${q.price.toFixed(2)}`;
  if (q.kind === 'equity') {
    if (q.currency === 'GBp') return `${q.price.toLocaleString('en-GB', { maximumFractionDigits: 0 })}p`;
    return `${q.currency === 'USD' ? '$' : ''}${q.price.toFixed(2)}`;
  }
  return q.price.toLocaleString('en-GB', { maximumFractionDigits: 0 });
}

function change(q) {
  const up = q.changePct >= 0;
  const flat = Math.abs(q.changePct) < 0.005;
  const cls = flat ? 'is-flat' : up ? 'is-up' : 'is-down';
  const arrow = flat ? '•' : up ? '▲' : '▼';
  return `<span class="chg ${cls}">${arrow} ${up && !flat ? '+' : ''}${q.changePct.toFixed(2)}%</span>`;
}

function spark(q) {
  const h = q.history.slice(-40);
  if (h.length < 2) return '';
  const vals = h.map(([, v]) => v);
  const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
  const W = 120, H = 34, pad = 3;
  const pts = h.map(([, v], i) => [pad + (i / (h.length - 1)) * (W - pad * 2), pad + (1 - (v - min) / span) * (H - pad * 2)]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const [lx, ly] = pts.at(-1);
  const data = encodeURIComponent(JSON.stringify(h));
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-h="${data}" role="img"
    aria-label="${q.name}, last ${h.length} trading days, from ${fmtPrice({ ...q, price: vals[0] })} to ${fmtPrice(q)}">
    <path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${lx}" cy="${ly}" r="2.4" fill="currentColor"/>
    <line class="spark-hair" x1="0" x2="0" y1="0" y2="${H}" />
  </svg>`;
}

function row(label, q) {
  if (!q) return `<div class="mrow"><div class="mlabel">${label}</div><div class="mval muted">unavailable</div></div>`;
  return `<div class="mrow" data-key="${q.key}">
    <div class="mlabel">${label}<span class="mname">${q.name}</span></div>
    <div class="mval"><span class="price">${fmtPrice(q)}</span>${change(q)}</div>
    ${spark(q)}
    <div class="mhover" aria-hidden="true"></div>
  </div>`;
}

function rateRow(r) {
  const bp = Math.round((r.value - r.prev) * 100);
  const move = bp === 0 ? 'held' : `${bp > 0 ? '▲ +' : '▼ '}${bp} bp`;
  return `<div class="mrow rate">
    <div class="mlabel">Policy rate<span class="mname">${r.name}</span></div>
    <div class="mval"><span class="price">${r.value.toFixed(2)}%</span><span class="chg is-flat">${move}</span></div>
    <p class="mnote">since ${fmtDate(r.date)}${r.next ? ` · next decision ${fmtDate(r.next)}` : ''} · <a href="${r.source}" target="_blank" rel="noopener noreferrer">source ↗</a></p>
  </div>`;
}

function render(data) {
  const q = (k) => (data.quotes[k] ? { ...data.quotes[k], key: k } : null);
  const countries = COUNTRIES.map((c) => `
    <article class="card market">
      <h3>${c.name}</h3>
      ${row('Stocks', q(c.index))}
      ${row('FX', q(c.fx))}
      ${rateRow(c.rate)}
      ${c.take ? `<p class="take"><em>my take:</em> ${c.take}</p>` : ''}
    </article>`).join('');

  const oil = `
    <article class="card market industrials">
      <h3>Industrials</h3>
      <div class="ind-grid">${INDUSTRIALS.map((g) => `
        <div class="ind-group">
          <h4>${g.name}</h4>
          ${g.rows.map(([label, key]) => row(label, q(key))).join('')}
          <p class="mnote">${g.note}</p>
        </div>`).join('')}
      </div>
    </article>`;

  const byCountry = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));
  const decisions = [...DECISIONS]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((d) => `
      <li class="decision">
        <div class="dmeta">
          <span>${byCountry[d.country].name}</span><span class="dot">·</span><time datetime="${d.date}">${fmtDate(d.date)}</time></div>
        <h4>${d.title}</h4>
        <p>${d.body} <a href="${d.source}" target="_blank" rel="noopener noreferrer">source ↗</a></p>
        ${d.take ? `<p class="take"><em>my take:</em> ${d.take}</p>` : ''}
      </li>`).join('');

  root.innerHTML = `
    <div class="cards market-grid">${countries}</div>
    ${oil}
    <h3 class="subhead">Government &amp; central bank decisions</h3>
    <ol class="decisions">${decisions}</ol>`;
  wireHover();
  // fade the tiles in on first load; later refreshes swap in place quietly
  reveal(root, { instant: rendered });
  rendered = true;
}

// hover / touch a sparkline to read the value on any day
function wireHover() {
  root.querySelectorAll('.spark').forEach((svg) => {
    const h = JSON.parse(decodeURIComponent(svg.dataset.h));
    const rowEl = svg.closest('.mrow');
    const tip = rowEl.querySelector('.mhover');
    const hair = svg.querySelector('.spark-hair');
    const key = rowEl.dataset.key;
    const move = (e) => {
      const r = svg.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const i = Math.round(t * (h.length - 1));
      const x = 3 + (i / (h.length - 1)) * 114;
      hair.setAttribute('x1', x);
      hair.setAttribute('x2', x);
      const q = { ...state.data.quotes[key], price: h[i][1] };
      const day = new Date(h[i][0] * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      tip.textContent = `${day}: ${fmtPrice(q)}`;
      rowEl.classList.add('hovering');
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => rowEl.classList.remove('hovering'));
  });
}

const state = { data: null };
let rendered = false;

async function liveFx(data) {
  // ECB reference rates: updated each working day, CORS-friendly, no key
  const res = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR,GBP,HKD');
  if (!res.ok) return false;
  const fx = await res.json();
  const set = (k, price) => {
    const q = data.quotes[k];
    if (!q) return;
    q.price = price;
    q.change = price - q.prevClose;
    q.changePct = (q.change / q.prevClose) * 100;
  };
  set('usdidr', fx.rates.IDR);
  set('usdhkd', fx.rates.HKD);
  set('gbpusd', 1 / fx.rates.GBP);
  data.fxNote = `FX: ECB reference rates, ${fmtDate(fx.date)}`;
  return true;
}

function showStatus() {
  if (!state.data) return;
  const age = Date.now() - new Date(state.data.updated).getTime();
  const fresh = age < 2 * 3600 * 1000;
  status.innerHTML = `<span class="live-dot ${fresh ? 'on' : ''}" aria-hidden="true"></span>${fresh ? 'live' : 'delayed'} · prices updated ${ago(age)} · ${state.data.source}${state.data.fxNote ? ` · ${state.data.fxNote}` : ''}`;
}

async function load() {
  try {
    const res = await fetch(asset(`data/markets.json?t=${Date.now()}`), { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (Date.now() - new Date(data.updated).getTime() > STALE_FX_MS) {
      await liveFx(data).catch(() => false);
    }
    state.data = data;
    render(data);
    showStatus();
  } catch (err) {
    console.warn('market data unavailable', err);
    if (!state.data) status.textContent = 'Market data is unavailable right now.';
  }
}

load();
setInterval(() => !document.hidden && load(), REFRESH_MS);
setInterval(showStatus, 60 * 1000);
