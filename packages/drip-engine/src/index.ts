/**
 * DivD DRIP engine.
 *
 * Framework-free projection of a dividend investment, period by period,
 * with and without dividend reinvestment. Ported from the owner's
 * "DRIP Calculator" workbook:
 *   - each period the price is multiplied by a NAV factor (< 1 = NAV erosion)
 *   - the payout is a fixed percentage of the current price (so payouts
 *     shrink as NAV erodes), or optionally a fixed $ amount per share
 *   - with DRIP, the payout buys more shares at that period's price
 *
 * Extras on top of the workbook: recurring contributions, tax on dividends
 * (0 for 401k / IRA / Roth), payout growth for fixed-amount mode, and
 * weekly / monthly / yearly roll-ups for the results table.
 */

export type PayFrequency = 'daily' | 'twiceWeekly' | 'weekly' | 'monthly' | 'quarterly';

export const PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  daily: 252,
  twiceWeekly: 104,
  weekly: 52,
  monthly: 12,
  quarterly: 4,
};

export interface DripInput {
  /** Starting dollar amount invested at `startPrice`. */
  initialInvestment: number;
  /** Price per share at the start. */
  startPrice: number;
  /** How often the fund pays. */
  frequency: PayFrequency;
  /** Projection length in years (fractions allowed). */
  years: number;
  /**
   * Annual distribution yield on price, e.g. 0.40 for 40%.
   * Used when `payoutMode` is 'percentOfPrice' (the default).
   */
  annualYield?: number;
  /**
   * Payout per share per period in dollars. Used when `payoutMode` is 'fixedAmount'.
   */
  payoutPerShare?: number;
  payoutMode?: 'percentOfPrice' | 'fixedAmount';
  /**
   * Annual price change from NAV erosion / growth, e.g. -0.20 for a 20% yearly fall.
   * Ignored if `navFactorPerPeriod` is given.
   */
  annualPriceChange?: number;
  /** Workbook-style multiplier applied to price every period (0.99 = 1% erosion per period). */
  navFactorPerPeriod?: number;
  /** Annual growth of the fixed payout amount (fixedAmount mode only). */
  annualPayoutGrowth?: number;
  /** Dollars added per year, spread evenly over the pay periods. */
  annualContribution?: number;
  /** Tax rate on dividends, 0..1. Use 0 for tax-advantaged accounts. */
  dividendTaxRate?: number;
  /** Start date (ISO yyyy-mm-dd). Defaults to today. Only used for row dates. */
  startDate?: string;
}

export interface PeriodRow {
  period: number;
  date: string;
  price: number;
  /** Payout per share this period (before tax). */
  payoutPerShare: number;
  drip: SideState;
  noDrip: SideState;
}

export interface SideState {
  shares: number;
  /** Gross dividends received this period. */
  dividend: number;
  /** Tax paid on this period's dividends. */
  tax: number;
  /** Shares bought with dividends this period (DRIP side only, else 0). */
  reinvestedShares: number;
  /** Cumulative cash taken out (no-DRIP side only, else 0). */
  cashCollected: number;
  /** Cumulative dollars contributed, including the initial investment. */
  contributed: number;
  /** Market value of shares + cash collected. */
  totalValue: number;
  /** (totalValue - contributed) / contributed */
  totalReturn: number;
}

export interface DripResult {
  input: Required<Omit<DripInput, 'payoutPerShare' | 'navFactorPerPeriod' | 'annualYield'>> & {
    annualYield: number | null;
    payoutPerShare: number | null;
    navFactorPerPeriod: number;
  };
  periodsPerYear: number;
  rows: PeriodRow[];
  summary: {
    drip: SideState;
    noDrip: SideState;
    /** Extra value from reinvesting, in dollars. */
    dripAdvantage: number;
    /** Annual income at the end of the projection (gross, DRIP side). */
    finalAnnualIncomeDrip: number;
    finalAnnualIncomeNoDrip: number;
  };
}

const round = (n: number, d = 6) => Math.round(n * 10 ** d) / 10 ** d;

function addPeriod(start: Date, frequency: PayFrequency, n: number): Date {
  const d = new Date(start.getTime());
  switch (frequency) {
    case 'monthly':
      d.setUTCMonth(d.getUTCMonth() + n);
      return d;
    case 'quarterly':
      d.setUTCMonth(d.getUTCMonth() + 3 * n);
      return d;
    case 'weekly':
      d.setUTCDate(d.getUTCDate() + 7 * n);
      return d;
    case 'twiceWeekly':
      // 3.5 days apart on average; alternate 3 and 4 days.
      d.setUTCDate(d.getUTCDate() + Math.floor(n / 2) * 7 + (n % 2) * 3);
      return d;
    case 'daily': {
      // business days
      let left = n;
      while (left > 0) {
        d.setUTCDate(d.getUTCDate() + 1);
        const wd = d.getUTCDay();
        if (wd !== 0 && wd !== 6) left--;
      }
      return d;
    }
  }
}

function validate(i: DripInput) {
  const errs: string[] = [];
  if (!(i.initialInvestment >= 0)) errs.push('initialInvestment must be >= 0');
  if (!(i.startPrice > 0)) errs.push('startPrice must be > 0');
  if (!(i.years > 0 && i.years <= 50)) errs.push('years must be in (0, 50]');
  if (!(i.frequency in PERIODS_PER_YEAR)) errs.push('unknown frequency');
  const mode = i.payoutMode ?? 'percentOfPrice';
  if (mode === 'percentOfPrice' && !(i.annualYield !== undefined && i.annualYield >= 0))
    errs.push('annualYield (>= 0) is required in percentOfPrice mode');
  if (mode === 'fixedAmount' && !(i.payoutPerShare !== undefined && i.payoutPerShare >= 0))
    errs.push('payoutPerShare (>= 0) is required in fixedAmount mode');
  const tax = i.dividendTaxRate ?? 0;
  if (!(tax >= 0 && tax <= 1)) errs.push('dividendTaxRate must be in [0, 1]');
  if (i.annualPriceChange !== undefined && !(i.annualPriceChange > -1))
    errs.push('annualPriceChange must be > -1');
  if (i.navFactorPerPeriod !== undefined && !(i.navFactorPerPeriod > 0))
    errs.push('navFactorPerPeriod must be > 0');
  if ((i.annualContribution ?? 0) < 0) errs.push('annualContribution must be >= 0');
  if (errs.length) throw new RangeError(errs.join('; '));
}

/** Per-period price multiplier equivalent to an annual price change. */
export function navFactorFromAnnual(annualPriceChange: number, frequency: PayFrequency): number {
  return (1 + annualPriceChange) ** (1 / PERIODS_PER_YEAR[frequency]);
}

/** Annual price change equivalent to a per-period NAV factor. */
export function annualFromNavFactor(navFactor: number, frequency: PayFrequency): number {
  return navFactor ** PERIODS_PER_YEAR[frequency] - 1;
}

/**
 * Payout rate on price implied by a fund's history (research-workbook method):
 * y = TR - g, where TR is annualized total return and g is annualized price change.
 */
export function impliedYieldFromHistory(totalReturnAnnual: number, priceChangeAnnual: number): number {
  return totalReturnAnnual - priceChangeAnnual;
}

export function simulate(input: DripInput): DripResult {
  validate(input);
  const ppy = PERIODS_PER_YEAR[input.frequency];
  const mode = input.payoutMode ?? 'percentOfPrice';
  const navFactor =
    input.navFactorPerPeriod ?? navFactorFromAnnual(input.annualPriceChange ?? 0, input.frequency);
  const taxRate = input.dividendTaxRate ?? 0;
  const contribPerPeriod = (input.annualContribution ?? 0) / ppy;
  const payoutGrowthFactor = (1 + (input.annualPayoutGrowth ?? 0)) ** (1 / ppy);
  const yieldPerPeriod = (input.annualYield ?? 0) / ppy;
  const periods = Math.round(input.years * ppy);
  const start = input.startDate ? new Date(`${input.startDate}T00:00:00Z`) : new Date();

  let price = input.startPrice;
  let fixedPayout = input.payoutPerShare ?? 0;
  const startShares = input.initialInvestment / input.startPrice;
  const d = { shares: startShares, contributed: input.initialInvestment };
  const n = { shares: startShares, contributed: input.initialInvestment, cash: 0 };

  const rows: PeriodRow[] = [];
  const snapshot = (
    side: 'drip' | 'noDrip',
    dividend: number,
    tax: number,
    reinvested: number,
  ): SideState => {
    const s = side === 'drip' ? d : n;
    const cash = side === 'drip' ? 0 : n.cash;
    const totalValue = s.shares * price + cash;
    return {
      shares: round(s.shares),
      dividend: round(dividend),
      tax: round(tax),
      reinvestedShares: round(reinvested),
      cashCollected: round(cash),
      contributed: round(s.contributed),
      totalValue: round(totalValue),
      totalReturn: s.contributed > 0 ? round((totalValue - s.contributed) / s.contributed) : 0,
    };
  };

  rows.push({
    period: 0,
    date: start.toISOString().slice(0, 10),
    price: round(price),
    payoutPerShare: 0,
    drip: snapshot('drip', 0, 0, 0),
    noDrip: snapshot('noDrip', 0, 0, 0),
  });

  for (let p = 1; p <= periods; p++) {
    // 1. price moves over the period
    price *= navFactor;
    // 2. payout at period end, on shares held through the period
    if (mode === 'fixedAmount' && p > 1) fixedPayout *= payoutGrowthFactor;
    const pps = mode === 'fixedAmount' ? fixedPayout : price * yieldPerPeriod;

    const dDiv = d.shares * pps;
    const dTax = dDiv * taxRate;
    const dNew = (dDiv - dTax) / price;
    d.shares += dNew;

    const nDiv = n.shares * pps;
    const nTax = nDiv * taxRate;
    n.cash += nDiv - nTax;

    // 3. recurring contribution buys shares at period-end price (both sides)
    if (contribPerPeriod > 0) {
      d.shares += contribPerPeriod / price;
      n.shares += contribPerPeriod / price;
      d.contributed += contribPerPeriod;
      n.contributed += contribPerPeriod;
    }

    rows.push({
      period: p,
      date: addPeriod(start, input.frequency, p).toISOString().slice(0, 10),
      price: round(price),
      payoutPerShare: round(pps),
      drip: snapshot('drip', dDiv, dTax, dNew),
      noDrip: snapshot('noDrip', nDiv, nTax, 0),
    });
  }

  const last = rows[rows.length - 1];
  const lastPps =
    mode === 'fixedAmount' ? fixedPayout * payoutGrowthFactor : price * yieldPerPeriod;

  return {
    input: {
      initialInvestment: input.initialInvestment,
      startPrice: input.startPrice,
      frequency: input.frequency,
      years: input.years,
      annualYield: mode === 'percentOfPrice' ? input.annualYield ?? 0 : null,
      payoutPerShare: mode === 'fixedAmount' ? input.payoutPerShare ?? 0 : null,
      payoutMode: mode,
      annualPriceChange: annualFromNavFactor(navFactor, input.frequency),
      navFactorPerPeriod: navFactor,
      annualPayoutGrowth: input.annualPayoutGrowth ?? 0,
      annualContribution: input.annualContribution ?? 0,
      dividendTaxRate: taxRate,
      startDate: rows[0].date,
    },
    periodsPerYear: ppy,
    rows,
    summary: {
      drip: last.drip,
      noDrip: last.noDrip,
      dripAdvantage: round(last.drip.totalValue - last.noDrip.totalValue),
      finalAnnualIncomeDrip: round(last.drip.shares * lastPps * ppy),
      finalAnnualIncomeNoDrip: round(last.noDrip.shares * lastPps * ppy),
    },
  };
}

export type Bucket = 'period' | 'week' | 'month' | 'year';

export interface BucketRow {
  label: string;
  endDate: string;
  price: number;
  drip: { dividends: number; tax: number; shares: number; totalValue: number; totalReturn: number };
  noDrip: {
    dividends: number;
    tax: number;
    shares: number;
    cashCollected: number;
    totalValue: number;
    totalReturn: number;
  };
}

function bucketKey(date: string, bucket: Bucket, period: number): string {
  if (bucket === 'period') return String(period);
  if (bucket === 'year') return date.slice(0, 4);
  if (bucket === 'month') return date.slice(0, 7);
  // ISO week
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week =
    1 +
    Math.round(
      ((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7,
    );
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Roll period rows up into weekly / monthly / yearly rows for the results table. */
export function aggregate(result: DripResult, bucket: Bucket): BucketRow[] {
  const out: BucketRow[] = [];
  let cur: BucketRow | null = null;
  let curKey = '';
  for (const r of result.rows.slice(1)) {
    const key = bucketKey(r.date, bucket, r.period);
    if (!cur || key !== curKey) {
      cur = {
        label: key,
        endDate: r.date,
        price: r.price,
        drip: { dividends: 0, tax: 0, shares: 0, totalValue: 0, totalReturn: 0 },
        noDrip: { dividends: 0, tax: 0, shares: 0, cashCollected: 0, totalValue: 0, totalReturn: 0 },
      };
      curKey = key;
      out.push(cur);
    }
    cur.endDate = r.date;
    cur.price = r.price;
    cur.drip.dividends = round(cur.drip.dividends + r.drip.dividend);
    cur.drip.tax = round(cur.drip.tax + r.drip.tax);
    cur.drip.shares = r.drip.shares;
    cur.drip.totalValue = r.drip.totalValue;
    cur.drip.totalReturn = r.drip.totalReturn;
    cur.noDrip.dividends = round(cur.noDrip.dividends + r.noDrip.dividend);
    cur.noDrip.tax = round(cur.noDrip.tax + r.noDrip.tax);
    cur.noDrip.shares = r.noDrip.shares;
    cur.noDrip.cashCollected = r.noDrip.cashCollected;
    cur.noDrip.totalValue = r.noDrip.totalValue;
    cur.noDrip.totalReturn = r.noDrip.totalReturn;
  }
  return out;
}

/** One historical distribution, as published on the fund manager's website. */
export interface DistributionRecord {
  /** Ex-dividend date, ISO yyyy-mm-dd. */
  exDate: string;
  /** Pay date, ISO yyyy-mm-dd (optional). */
  payDate?: string;
  /** Dollars per share. */
  amount: number;
}

/**
 * Default starting dividend for a forecast: the average of the most recent
 * `count` distributions (default 4). Returns null if there is no history.
 */
export function startingDividendFromHistory(history: DistributionRecord[], count = 4): number | null {
  const recent = [...history]
    .filter((h) => h.amount > 0)
    .sort((a, b) => (a.exDate < b.exDate ? 1 : -1))
    .slice(0, count);
  if (!recent.length) return null;
  return recent.reduce((s, h) => s + h.amount, 0) / recent.length;
}

/**
 * Build engine input from a fund's history with the site's default forecast
 * assumptions: first payout = average of the last 4 dividends, then a constant
 * yield on the (eroding) price,
 * NAV factor per period chosen by the user (1 = no erosion).
 */
export function forecastInputFromHistory(args: {
  history: DistributionRecord[];
  price: number;
  frequency: PayFrequency;
  initialInvestment: number;
  years: number;
  navFactorPerPeriod?: number;
  annualContribution?: number;
  dividendTaxRate?: number;
  startDate?: string;
  lookback?: number;
}): DripInput {
  const dividend = startingDividendFromHistory(args.history, args.lookback ?? 4);
  if (dividend === null) throw new RangeError('no distribution history');
  return {
    initialInvestment: args.initialInvestment,
    startPrice: args.price,
    frequency: args.frequency,
    years: args.years,
    // As in the workbook: the starting dividend sets a yield on price, and later
    // payouts move with the price (a fixed $ payout on an eroding price would
    // eventually pay more than the share is worth).
    payoutMode: 'percentOfPrice',
    annualYield: (dividend * PERIODS_PER_YEAR[args.frequency]) / args.price,
    navFactorPerPeriod: args.navFactorPerPeriod ?? 1,
    annualContribution: args.annualContribution,
    dividendTaxRate: args.dividendTaxRate,
    startDate: args.startDate,
  };
}
