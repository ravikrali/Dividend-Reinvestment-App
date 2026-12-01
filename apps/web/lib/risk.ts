import type { Fund } from './funds';
import { fullSeries, PRICE_HISTORY_AS_OF } from './prices';

/**
 * DivD risk score, 1 (calmer) to 10 (wilder). Every input is public and shown
 * to the reader, so the score can be checked by hand. Missing inputs are
 * dropped and the remaining weights rescaled.
 */
export interface RiskFactor {
  key: 'erosion' | 'drawdown' | 'volatility' | 'yield' | 'size' | 'age';
  label: string;
  value: string;
  /** 0 (calm) to 10 (wild) */
  points: number;
  weight: number;
}

export interface Risk {
  score: number;
  band: 'Lower' | 'Moderate' | 'High' | 'Very high';
  factors: RiskFactor[];
}

const clamp = (n: number, lo = 0, hi = 10) => Math.min(hi, Math.max(lo, n));
const scale = (v: number, calm: number, wild: number) => clamp(((v - calm) / (wild - calm)) * 10);
const pct = (n: number) => `${(n * 100).toFixed(0)}%`;

export function maxDrawdown(closes: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    worst = Math.min(worst, c / peak - 1);
  }
  return -worst;
}

export function annualVolatility(closes: number[]): number | null {
  if (closes.length < 9) return null;
  const r = closes.slice(1).map((c, i) => Math.log(c / closes[i]));
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const v = r.reduce((a, b) => a + (b - mean) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v * 52);
}

export function riskScore(f: Fund): Risk {
  const closes = fullSeries(f.ticker).map(([, c]) => c);
  const factors: RiskFactor[] = [];

  if (f.priceChangeAnnualized !== null) {
    const g = f.priceChangeAnnualized;
    factors.push({
      key: 'erosion',
      label: 'Price change a year',
      value: `${g >= 0 ? '+' : ''}${(g * 100).toFixed(1)}%`,
      points: scale(-g, 0, 0.4),
      weight: 0.3,
    });
  }
  if (closes.length > 4) {
    const dd = maxDrawdown(closes);
    factors.push({ key: 'drawdown', label: 'Deepest fall from a high', value: `-${pct(dd)}`, points: scale(dd, 0.05, 0.7), weight: 0.2 });
  }
  const vol = annualVolatility(closes);
  if (vol !== null) {
    factors.push({ key: 'volatility', label: 'Price swings a year', value: pct(vol), points: scale(vol, 0.1, 0.8), weight: 0.2 });
  }
  if (f.distributionYield !== null) {
    factors.push({ key: 'yield', label: 'Yield', value: pct(f.distributionYield), points: scale(f.distributionYield, 0.1, 1), weight: 0.1 });
  }
  if (f.aumMillions !== null) {
    // Log scale: $1B or more is calm, $50M or less is wild.
    const p = scale(3 - Math.log10(Math.max(1, f.aumMillions)), 0, Math.log10(1000 / 50));
    const value = f.aumMillions >= 1000 ? `$${(f.aumMillions / 1000).toFixed(1)}B` : `$${Math.round(f.aumMillions)}M`;
    factors.push({ key: 'size', label: 'Fund size', value, points: p, weight: 0.1 });
  }
  if (f.inceptionDate) {
    const asOf = new Date(`${PRICE_HISTORY_AS_OF ?? '2026-11-25'}T00:00:00Z`).getTime();
    const years = (asOf - new Date(`${f.inceptionDate}T00:00:00Z`).getTime()) / (365.25 * 864e5);
    const value = years < 1 ? `${Math.max(1, Math.round(years * 12))} months` : `${years.toFixed(1)} years`;
    factors.push({ key: 'age', label: 'Track record', value, points: scale(-years, -3, -0.5), weight: 0.1 });
  }

  const w = factors.reduce((a, x) => a + x.weight, 0) || 1;
  const raw = factors.reduce((a, x) => a + x.points * x.weight, 0) / w;
  const score = Math.round(clamp(1 + (raw / 10) * 9, 1, 10));
  const band = score <= 3 ? 'Lower' : score <= 6 ? 'Moderate' : score <= 8 ? 'High' : 'Very high';
  return { score, band, factors: factors.map((x) => ({ ...x, weight: x.weight / w })) };
}
