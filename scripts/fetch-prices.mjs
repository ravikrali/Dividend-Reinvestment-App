// Pull free end-of-day prices for every seeded fund and write data/prices.json
// as weekly closes (last trading day of each week) to keep the bundle small.
//
// Sources, tried in order (no API key needed):
//   1. Stooq daily CSV       https://stooq.com/q/d/l/?s=msty.us&i=d
//   2. Nasdaq.com historical https://api.nasdaq.com/api/quote/MSTY/historical
//
// Usage: node scripts/fetch-prices.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const seed = JSON.parse(readFileSync(new URL('../data/etfs.seed.json', import.meta.url)));
const UA = 'Mozilla/5.0 (compatible; DivD price refresh)';

async function fromStooq(t) {
  const res = await fetch(`https://stooq.com/q/d/l/?s=${t.toLowerCase()}.us&i=d`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`stooq ${res.status}`);
  const text = await res.text();
  if (!text.startsWith('Date,')) throw new Error(`stooq: ${text.slice(0, 80).replace(/\s+/g, ' ')}`);
  return text
    .trim()
    .split('\n')
    .slice(1)
    .map((l) => l.split(','))
    .map(([date, , , , close]) => [date, Number(close)])
    .filter(([, c]) => Number.isFinite(c) && c > 0);
}

async function fromNasdaq(t, assetclass) {
  const url = `https://api.nasdaq.com/api/quote/${t}/historical?assetclass=${assetclass}&fromdate=2015-01-01&limit=9999`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`nasdaq ${res.status}`);
  const j = await res.json();
  const rows = j?.data?.tradesTable?.rows;
  if (!rows?.length) throw new Error('nasdaq: no rows');
  return rows
    .map((r) => {
      const [m, d, y] = r.date.split('/');
      return [`${y}-${m}-${d}`, Number(String(r.close).replace(/[$,]/g, ''))];
    })
    .filter(([, c]) => Number.isFinite(c) && c > 0)
    .reverse();
}

function weekly(daily) {
  const out = new Map();
  for (const [date, close] of daily) {
    const d = new Date(`${date}T00:00:00Z`);
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    out.set(monday.toISOString().slice(0, 10), [date, close]); // last day of the week wins
  }
  return [...out.values()];
}

const series = {};
const sources = {};
const failures = {};
for (const f of seed.funds) {
  const t = f.ticker;
  const attempts = [
    ['stooq', () => fromStooq(t)],
    ['nasdaq', () => fromNasdaq(t, f.type === 'etf' ? 'etf' : 'stocks')],
  ];
  for (const [name, fn] of attempts) {
    try {
      const daily = await fn();
      if (daily.length < 5) throw new Error(`${name}: only ${daily.length} rows`);
      // Nasdaq closes are not split-adjusted; refuse a series with an unexplained jump.
      for (let i = 1; i < daily.length; i++) {
        const r = daily[i][1] / daily[i - 1][1];
        if (r > 2.5 || r < 0.4) throw new Error(`${name}: ${daily[i - 1][0]}->${daily[i][0]} jumps x${r.toFixed(2)}, likely a split`);
      }
      series[t] = weekly(daily);
      sources[t] = name;
      break;
    } catch (e) {
      (failures[t] ??= []).push(String(e.message ?? e));
    }
  }
  console.log(t.padEnd(6), sources[t] ?? 'FAILED', series[t]?.length ?? 0, series[t]?.at(-1)?.join(' ') ?? failures[t]?.join(' | '));
}

const asOf = Object.values(series).map((s) => s.at(-1)[0]).sort().at(-1) ?? null;
writeFileSync(
  new URL('../data/prices.json', import.meta.url),
  JSON.stringify({ asOf, interval: 'weekly-close', sources, series }) + '\n',
);
const ok = Object.keys(series).length;
console.log(`${ok}/${seed.funds.length} funds written, as of ${asOf}`);
if (ok === 0) process.exit(1);
