import prices from '../../../data/prices.json';

type Series = [string, number][];
const SERIES = (prices as unknown as { series: Record<string, Series> }).series;

export const PRICE_HISTORY_AS_OF: string | null = (prices as unknown as { asOf: string | null }).asOf;

/** Weekly closes for the last `years` years (at most the fund's whole history). */
export function pastSeries(ticker: string, years: number): Series {
  const s = SERIES[ticker];
  if (!s?.length) return [];
  const end = new Date(`${s.at(-1)![0]}T00:00:00Z`);
  end.setUTCFullYear(end.getUTCFullYear() - years);
  const from = end.toISOString().slice(0, 10);
  return s.filter(([d]) => d >= from);
}

/** Full weekly close history for a ticker, oldest first. */
export function fullSeries(ticker: string): Series {
  return SERIES[ticker] ?? [];
}
