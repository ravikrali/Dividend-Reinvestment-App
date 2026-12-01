import seed from '../../../data/etfs.seed.json';
import { PERIODS_PER_YEAR, type PayFrequency } from '@divd/drip-engine';

export interface Fund {
  ticker: string;
  name: string;
  type: 'etf' | 'preferred';
  payFrequency: PayFrequency | 'unknown';
  payFrequencyNote: string;
  issuer: string;
  adviser: string;
  strategy: string;
  inceptionDate: string | null;
  aumMillions: number | null;
  aumAsOf: string;
  expenseRatio: number | null;
  distributionYield: number | null;
  yieldBasis: string;
  price: number | null;
  avgDailyVolume30d: number | null;
  priceChangeSinceInception: number | null;
  priceChange12m: number | null;
  totalReturnAnnualized: number | null;
  priceChangeAnnualized: number | null;
}

export const PRICES_AS_OF: string = seed.pricesAsOf;

export const FUNDS: Fund[] = (seed.funds as Fund[]).filter(
  (f) => f.price && f.distributionYield && f.payFrequency !== 'unknown',
);

export function getFund(ticker: string): Fund | undefined {
  return FUNDS.find((f) => f.ticker.toLowerCase() === ticker.toLowerCase());
}

export function fundFrequency(f: Fund): PayFrequency {
  return f.payFrequency === 'unknown' ? 'monthly' : f.payFrequency;
}

/**
 * Starting payout per share. Until issuer distribution history is loaded this
 * is the published yield spread over the year; afterwards it becomes the
 * average of the last 4 dividends (see startingDividendFromHistory).
 */
export function defaultPayout(f: Fund): number {
  return ((f.price ?? 0) * (f.distributionYield ?? 0)) / PERIODS_PER_YEAR[fundFrequency(f)];
}

/** Historic NAV factor per pay period, from the annualized price change since inception. */
export function historicNavFactor(f: Fund): number | null {
  if (f.priceChangeAnnualized === null) return null;
  return (1 + f.priceChangeAnnualized) ** (1 / PERIODS_PER_YEAR[fundFrequency(f)]);
}

export const FREQ_LABEL: Record<PayFrequency, string> = {
  daily: 'Daily',
  twiceWeekly: 'Twice weekly',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
};
