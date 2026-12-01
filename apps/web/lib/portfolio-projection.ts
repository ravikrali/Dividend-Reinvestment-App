import { aggregate, PERIODS_PER_YEAR, simulate } from '@divd/drip-engine';
import { defaultPayout, fundFrequency, getFund, historicNavFactor } from './funds';
import type { Holding, PortfolioSettings } from './portfolios';

export interface YearRow {
  year: string;
  dividends: number;
  dripValue: number;
  cashValue: number;
  contributed: number;
}

export interface Projection {
  invested: number;
  /** Next 12 months of payouts at today's yield, before tax. */
  incomeNow: number;
  years: YearRow[];
  end: { dripValue: number; cashValue: number; annualIncome: number };
}

/**
 * Runs the calculator's default model for every holding (its own payout and price
 * trend since launch, all payouts reinvested) and adds the results up by calendar year.
 * Yearly additions are split across holdings by their share of the money.
 */
export function projectPortfolio(holdings: Holding[], settings: PortfolioSettings, startDate: string): Projection {
  const live = holdings.map((h) => ({ h, f: getFund(h.ticker) })).filter((x) => x.f && x.h.amount > 0);
  const invested = live.reduce((a, x) => a + x.h.amount, 0);
  const byYear = new Map<string, YearRow>();
  let dripEnd = 0;
  let cashEnd = 0;
  let incomeEnd = 0;
  let incomeNow = 0;
  for (const { h, f } of live) {
    const fund = f!;
    const freq = fundFrequency(fund);
    const annualYield = (defaultPayout(fund) * PERIODS_PER_YEAR[freq]) / fund.price!;
    const r = simulate({
      startDate,
      initialInvestment: h.amount,
      startPrice: fund.price!,
      frequency: freq,
      years: settings.years,
      annualYield,
      navFactorPerPeriod: historicNavFactor(fund) ?? 1,
      annualContribution: invested ? (settings.annualContribution * h.amount) / invested : 0,
      dividendTaxRate: 0,
    });
    incomeNow += h.amount * annualYield;
    dripEnd += r.summary.drip.totalValue;
    cashEnd += r.summary.noDrip.totalValue;
    incomeEnd += r.summary.finalAnnualIncomeDrip;
    const rowsByYear = new Map(r.rows.map((row) => [row.date.slice(0, 4), row.drip.contributed]));
    for (const b of aggregate(r, 'year')) {
      const y = byYear.get(b.label) ?? { year: b.label, dividends: 0, dripValue: 0, cashValue: 0, contributed: 0 };
      y.dividends += b.drip.dividends;
      y.dripValue += b.drip.totalValue;
      y.cashValue += b.noDrip.totalValue;
      y.contributed += rowsByYear.get(b.label) ?? 0;
      byYear.set(b.label, y);
    }
  }
  return {
    invested,
    incomeNow,
    years: [...byYear.values()].sort((a, b) => a.year.localeCompare(b.year)),
    end: { dripValue: dripEnd, cashValue: cashEnd, annualIncome: incomeEnd },
  };
}
