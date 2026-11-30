import { describe, expect, it } from 'vitest';
import {
  aggregate,
  forecastInputFromHistory,
  navFactorFromAnnual,
  simulate,
  startingDividendFromHistory,
} from '../src/index';

const base = {
  initialInvestment: 10_000,
  startPrice: 20,
  startDate: '2027-01-01',
} as const;

describe('simulate', () => {
  it('flat price, 12% monthly yield: DRIP compounds, no-DRIP is simple', () => {
    const r = simulate({ ...base, frequency: 'monthly', years: 1, annualYield: 0.12 });
    expect(r.rows).toHaveLength(13);
    expect(r.summary.drip.totalValue).toBeCloseTo(10_000 * 1.01 ** 12, 4);
    expect(r.summary.noDrip.totalValue).toBeCloseTo(11_200, 4);
    expect(r.summary.noDrip.cashCollected).toBeCloseTo(1_200, 4);
  });

  it('zero yield: value follows NAV erosion only', () => {
    const r = simulate({ ...base, frequency: 'weekly', years: 2, annualYield: 0, annualPriceChange: -0.3 });
    expect(r.summary.drip.totalValue).toBeCloseTo(10_000 * 0.7 ** 2, 3);
    expect(r.summary.noDrip.totalValue).toBeCloseTo(10_000 * 0.7 ** 2, 3);
  });

  it('matches the workbook monthly sheet row logic (NAV factor 0.99)', () => {
    // Workbook: price_t = price_{t-1} * 0.99, div = price * div%, shares += div*shares/price
    const divPct = 0.5 / 20; // per period
    const r = simulate({
      ...base,
      frequency: 'monthly',
      years: 1,
      annualYield: divPct * 12,
      navFactorPerPeriod: 0.99,
    });
    let price = 20;
    let shares = 500;
    for (let i = 0; i < 12; i++) {
      price *= 0.99;
      shares *= 1 + divPct;
    }
    expect(r.summary.drip.shares).toBeCloseTo(shares, 5);
    expect(r.summary.drip.totalValue).toBeCloseTo(shares * price, 3);
  });

  it('100% dividend tax makes DRIP equal to holding', () => {
    const r = simulate({ ...base, frequency: 'weekly', years: 1, annualYield: 0.5, dividendTaxRate: 1 });
    expect(r.summary.drip.totalValue).toBeCloseTo(10_000, 4);
    expect(r.summary.noDrip.cashCollected).toBe(0);
  });

  it('tax-free beats taxed', () => {
    const free = simulate({ ...base, frequency: 'weekly', years: 5, annualYield: 0.4, annualPriceChange: -0.2 });
    const taxed = simulate({
      ...base,
      frequency: 'weekly',
      years: 5,
      annualYield: 0.4,
      annualPriceChange: -0.2,
      dividendTaxRate: 0.24,
    });
    expect(free.summary.drip.totalValue).toBeGreaterThan(taxed.summary.drip.totalValue);
  });

  it('contributions are tracked on both sides', () => {
    const r = simulate({ ...base, frequency: 'monthly', years: 3, annualYield: 0.1, annualContribution: 1_200 });
    expect(r.summary.drip.contributed).toBeCloseTo(13_600, 4);
    expect(r.summary.noDrip.contributed).toBeCloseTo(13_600, 4);
  });

  it('fixed payout mode ignores price for payouts', () => {
    const r = simulate({
      ...base,
      frequency: 'weekly',
      years: 1,
      payoutMode: 'fixedAmount',
      payoutPerShare: 0.2,
      annualPriceChange: -0.5,
    });
    expect(r.summary.noDrip.cashCollected).toBeCloseTo(500 * 0.2 * 52, 4);
  });

  it('supports twice-weekly and daily frequencies', () => {
    expect(simulate({ ...base, frequency: 'twiceWeekly', years: 1, annualYield: 0.4 }).rows).toHaveLength(105);
    const daily = simulate({ ...base, frequency: 'daily', years: 1, annualYield: 0.13 });
    expect(daily.rows).toHaveLength(253);
    expect(daily.rows[1].date).toBe('2027-01-04'); // Fri 1 Jan -> Mon 4 Jan
  });

  it('rejects bad input', () => {
    expect(() => simulate({ ...base, frequency: 'weekly', years: 0, annualYield: 0.1 })).toThrow(RangeError);
    expect(() => simulate({ ...base, frequency: 'weekly', years: 1 })).toThrow(/annualYield/);
  });
});

describe('aggregate', () => {
  it('rolls weekly rows up to years', () => {
    const r = simulate({ ...base, frequency: 'weekly', years: 3, annualYield: 0.3 });
    const yrs = aggregate(r, 'year');
    expect(yrs.map((y) => y.label)).toEqual(['2027', '2028', '2029']); // 156 weeks ends 2029-12-28
    const sum = yrs.reduce((a, y) => a + y.noDrip.dividends, 0);
    expect(sum).toBeCloseTo(r.summary.noDrip.cashCollected, 3);
    expect(yrs.at(-1)!.drip.totalValue).toBe(r.summary.drip.totalValue);
  });

  it('rolls weekly rows up to months', () => {
    const r = simulate({ ...base, frequency: 'weekly', years: 1, annualYield: 0.3 });
    expect(aggregate(r, 'month')[0].label).toBe('2027-01');
  });
});

describe('navFactorFromAnnual', () => {
  it('round-trips', () => {
    expect(navFactorFromAnnual(-0.2, 'weekly') ** 52).toBeCloseTo(0.8, 10);
  });
});


describe('history-based forecast defaults', () => {
  const history = [
    { exDate: '2026-11-24', amount: 0.3 },
    { exDate: '2026-11-17', amount: 0.25 },
    { exDate: '2026-11-03', amount: 0.15 },
    { exDate: '2026-11-10', amount: 0.2 },
    { exDate: '2026-10-27', amount: 9 }, // older than the last 4, ignored
  ];

  it('averages the 4 most recent distributions', () => {
    expect(startingDividendFromHistory(history)).toBeCloseTo(0.225, 10);
    expect(startingDividendFromHistory([])).toBeNull();
  });

  it('builds yield-on-price input with the user NAV factor', () => {
    const input = forecastInputFromHistory({
      history,
      price: 20,
      frequency: 'weekly',
      initialInvestment: 10_000,
      years: 1,
      navFactorPerPeriod: 0.995,
      startDate: '2027-01-01',
    });
    expect(input.annualYield).toBeCloseTo((0.225 * 52) / 20, 10);
    const r = simulate(input);
    // first payout is the 4-payout average, adjusted for one period of NAV change
    expect(r.rows[1].payoutPerShare).toBeCloseTo(0.225 * 0.995, 6);
    expect(r.rows.at(-1)!.price).toBeCloseTo(20 * 0.995 ** 52, 4);
  });
});
