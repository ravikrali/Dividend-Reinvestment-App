'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { aggregate, PERIODS_PER_YEAR, simulate, type Bucket, type DripResult } from '@divd/drip-engine';
import { defaultPayout, FREQ_LABEL, FUNDS, PRICES_AS_OF, fundFrequency, historicNavFactor, type Fund } from '@/lib/funds';
import { pastSeries } from '@/lib/prices';
import { money, moneyCompact, num, pct } from '@/lib/format';
import { TaxTip } from './TaxTip';
import { AdSlot } from './AdSlot';
import { SaveToPortfolio } from './SaveToPortfolio';

const COMPARE_COLORS = ['var(--chart-c1)', 'var(--chart-c2)', 'var(--chart-c3)'];
const MAX_COMPARE = 3;

interface Settings {
  investment: number;
  years: number;
  annualContribution: number;
  taxFree: boolean;
  taxRate: number;
}

function run(fund: Fund, s: Settings, navFactor: number, payout: number, startDate: string): DripResult {
  return simulate({
    startDate,
    initialInvestment: s.investment,
    startPrice: fund.price!,
    frequency: fundFrequency(fund),
    years: s.years,
    // Starting payout sets a yield on price; later payouts move with the price (workbook model).
    annualYield: (payout * PERIODS_PER_YEAR[fundFrequency(fund)]) / fund.price!,
    navFactorPerPeriod: navFactor,
    annualContribution: s.annualContribution,
    dividendTaxRate: s.taxFree ? 0 : s.taxRate,
  });
}

type Point = Record<string, number | string | null>;

export function Calculator({ initialTicker = 'QDTE', showAds = true }: { initialTicker?: string; showAds?: boolean }) {
  const [ticker, setTicker] = useState(initialTicker);
  const fund = FUNDS.find((f) => f.ticker === ticker) ?? FUNDS[0];
  const freq = fundFrequency(fund);
  const ppy = PERIODS_PER_YEAR[freq];

  const [settings, setSettings] = useState<Settings>({
    investment: 10_000,
    years: 5,
    annualContribution: 0,
    taxFree: true,
    taxRate: 0.24,
  });
  // Default to the fund's own price trend since launch; the user can move it.
  const [navFactor, setNavFactor] = useState(() => historicNavFactor(fund) ?? 1);
  const [payout, setPayout] = useState(() => defaultPayout(fund));
  const [compare, setCompare] = useState<string[]>([]);
  const [bucket, setBucket] = useState<Bucket>('year');
  const [showPast, setShowPast] = useState(true);
  // Server render uses the data date; the browser switches to today after mount (avoids hydration mismatch).
  const [startDate, setStartDate] = useState(PRICES_AS_OF);
  useEffect(() => {
    const d = new Date();
    setStartDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }, []);

  const selectFund = (t: string) => {
    const f = FUNDS.find((x) => x.ticker === t)!;
    setTicker(t);
    setPayout(defaultPayout(f));
    setNavFactor(historicNavFactor(f) ?? 1);
    setCompare((c) => c.filter((x) => x !== t));
    if (bucket === 'week' && PERIODS_PER_YEAR[fundFrequency(f)] < 52) setBucket('month');
  };

  const result = useMemo(
    () => run(fund, settings, navFactor, payout, startDate),
    [fund, settings, navFactor, payout, startDate],
  );

  const compareResults = useMemo(
    () =>
      compare.map((t) => {
        const f = FUNDS.find((x) => x.ticker === t)!;
        return { fund: f, result: run(f, settings, historicNavFactor(f) ?? 1, defaultPayout(f), startDate) };
      }),
    [compare, settings, startDate],
  );

  // Past: what the same dollar amount was worth on each past week, from closing prices (price only).
  const past = useMemo(() => pastSeries(fund.ticker, settings.years), [fund.ticker, settings.years]);
  const hasPast = past.length > 1;
  const pastEnd = hasPast ? (settings.investment * past.at(-1)![1]) / past[0][1] : 0;
  const monthYear = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

  const chartData = useMemo(() => {
    const points: Point[] = [];
    if (showPast && hasPast) {
      const first = past[0][1];
      for (const [date, close] of past) {
        points.push({ date, past: (settings.investment * close) / first, drip: null, noDrip: null, contributed: null });
      }
    }
    const step = Math.max(1, Math.floor(result.rows.length / 160));
    const pick = result.rows.filter((_, i) => i % step === 0 || i === result.rows.length - 1);
    pick.forEach((r, i) => {
      const p: Point = {
        date: r.date,
        drip: r.drip.totalValue,
        noDrip: r.noDrip.totalValue,
        contributed: r.drip.contributed,
        past: null,
      };
      for (const c of compareResults) {
        const row = c.result.rows.find((x) => x.date >= r.date) ?? c.result.rows.at(-1)!;
        p[c.fund.ticker] = row.drip.totalValue;
      }
      points.push(p);
    });
    return points;
  }, [result, compareResults, past, hasPast, showPast, settings.investment]);

  const yearTicks = useMemo(() => {
    const seen = new Set<string>();
    return chartData
      .map((d) => String(d.date))
      .filter((d) => {
        const y = d.slice(0, 4);
        if (seen.has(y)) return false;
        seen.add(y);
        return true;
      });
  }, [chartData]);

  const table = useMemo(() => aggregate(result, bucket), [result, bucket]);
  const s = result.summary;
  const historic = historicNavFactor(fund);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((p) => ({ ...p, [k]: v }));
  const annualDrift = navFactor ** ppy - 1;
  const today = result.rows[0].date;

  return (
    <section id="calculator" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[320px_1fr] lg:gap-10">
        {/* Inputs */}
        <form className="space-y-7 lg:sticky lg:top-24 lg:self-start" onSubmit={(e) => e.preventDefault()}>
          <Field label="Fund" htmlFor="fund">
            <select
              id="fund"
              value={ticker}
              onChange={(e) => selectFund(e.target.value)}
              className="control w-full"
            >
              {FUNDS.map((f) => (
                <option key={f.ticker} value={f.ticker}>
                  {f.ticker}: {FREQ_LABEL[fundFrequency(f)]}, {pct(f.distributionYield ?? 0, 0)} yield
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm text-muted">{fund.name}</p>
          </Field>

          <Field label="Starting amount" value={money(settings.investment)} htmlFor="amount">
            <Range id="amount" min={1000} max={250000} step={1000} value={settings.investment} onChange={(v) => set('investment', v)} />
            <Chips options={[5000, 10000, 25000, 100000]} value={settings.investment} label={(v) => moneyCompact(v)} onPick={(v) => set('investment', v)} />
          </Field>

          <Field label="Added each year" value={money(settings.annualContribution)} htmlFor="contrib">
            <Range id="contrib" min={0} max={50000} step={500} value={settings.annualContribution} onChange={(v) => set('annualContribution', v)} />
            <Chips
              options={[0, 7000, 23500]}
              value={settings.annualContribution}
              label={(v) => (v === 0 ? 'Nothing' : v === 7000 ? 'IRA limit' : '401(k) limit')}
              onPick={(v) => set('annualContribution', v)}
            />
          </Field>

          <Field label="Years ahead" value={`${settings.years} ${settings.years === 1 ? 'year' : 'years'}`} htmlFor="years">
            <Range id="years" min={1} max={30} step={1} value={settings.years} onChange={(v) => set('years', v)} />
          </Field>

          <fieldset className="space-y-7 border-t border-border pt-7">
            <legend className="sr-only">Assumptions</legend>
            <Field label={`Dividend per share, ${FREQ_LABEL[freq].toLowerCase()}`} htmlFor="payout">
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center font-semibold text-muted">$</span>
                <input
                  id="payout"
                  type="number"
                  min={0}
                  step={0.001}
                  value={Number(payout.toFixed(4))}
                  onChange={(e) => setPayout(Math.max(0, Number(e.target.value)))}
                  className="control w-full pl-8"
                />
              </div>
              <p className="mt-2 text-sm text-muted">
                {pct((payout * ppy) / fund.price!)} a year at today&apos;s price. Estimated from the published yield
                until payout history is loaded.
              </p>
            </Field>

            <Field label="NAV factor per payout" value={navFactor.toFixed(4)} htmlFor="nav">
              <Range id="nav" min={0.95} max={1.02} step={0.0005} value={navFactor} onChange={setNavFactor} />
              <div className="mt-1 flex justify-between text-xs text-muted tabular"><span>0.95 erosion</span><span>1.00 steady</span><span>1.02</span></div>
              <p className={`mt-2 text-sm ${annualDrift < -0.0005 ? 'text-danger' : 'text-muted'}`}>
                {Math.abs(annualDrift) < 0.0005
                  ? 'Price holds steady.'
                  : `Price ${annualDrift < 0 ? 'falls' : 'rises'} about ${pct(Math.abs(annualDrift), 0)} a year.`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {historic !== null && (
                  <Chip active={navFactor === historic} onClick={() => setNavFactor(historic)}>
                    Trend since launch
                  </Chip>
                )}
                <Chip active={navFactor === 1} onClick={() => setNavFactor(1)}>
                  Steady
                </Chip>
              </div>
            </Field>

            <Field label="Account">
              <Segmented
                value={settings.taxFree ? 'free' : 'taxable'}
                options={[
                  { value: 'free', label: 'Roth, IRA, 401(k)' },
                  { value: 'taxable', label: 'Taxable' },
                ]}
                onChange={(v) => set('taxFree', v === 'free')}
              />
              {!settings.taxFree && (
                <label className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
                  Tax rate on dividends
                  <span className="relative">
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={Math.round(settings.taxRate * 100)}
                      onChange={(e) => set('taxRate', Math.min(60, Math.max(0, Number(e.target.value))) / 100)}
                      className="control w-24 pr-8 text-right"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center font-semibold">%</span>
                  </span>
                </label>
              )}
            </Field>
          </fieldset>
        </form>

        {/* Results */}
        <div className="min-w-0 space-y-6">
          <div className="panel p-5 sm:p-8">
          <p className="font-display text-[1.5rem] leading-[1.3] text-pretty sm:text-[1.875rem]">
            In {settings.years} {settings.years === 1 ? 'year' : 'years'}, {money(settings.investment)} in {fund.ticker}
            {settings.annualContribution > 0 && <> plus {money(settings.annualContribution)} a year</>} could be worth{' '}
            <span className="text-accent tabular">{money(s.drip.totalValue)}</span> if you reinvest, or{' '}
            <span className="box tabular">{money(s.noDrip.totalValue)}</span> if you take the cash.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-4 border-y border-border py-1 sm:grid-cols-4 sm:gap-x-0 sm:divide-x sm:divide-border">
            <Figure label="Gain with DRIP" value={pct(s.drip.totalReturn, 0)} />
            <Figure label="Cash paid without DRIP" value={money(s.noDrip.cashCollected)} />
            <Figure label="Yearly income at the end" value={money(s.finalAnnualIncomeDrip)} />
            <Figure label="Monthly income at the end" value={money(s.finalAnnualIncomeDrip / 12)} />
          </dl>

          <SaveToPortfolio ticker={fund.ticker} amount={settings.investment} />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <Legend
              items={[
                ...(showPast && hasPast ? [{ color: 'var(--chart-past)', label: `Past, invested ${hasPast ? monthYear(past[0][0]) : ''}` }] : []),
                { color: 'var(--chart-drip)', label: 'With DRIP' },
                { color: 'var(--chart-nodrip)', label: 'Without DRIP' },
                { color: 'var(--chart-contrib)', label: 'Money put in', dashed: true },
                ...compareResults.map((c, i) => ({ color: COMPARE_COLORS[i], label: c.fund.ticker })),
              ]}
            />
            <div className="flex flex-wrap items-center gap-4">
              {hasPast && (
                <label className="switch">
                  <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} />
                  <span className="track" aria-hidden />
                  Show past
                </label>
              )}
              <CompareAdd exclude={[ticker, ...compare]} disabled={compare.length >= MAX_COMPARE} onAdd={(t) => setCompare((c) => [...c, t].slice(0, MAX_COMPARE))} />
            </div>
          </div>

          {compare.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {compare.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCompare((c) => c.filter((x) => x !== t))}
                  className="chip flex items-center gap-2 border-border"
                  aria-label={`Remove ${t} from comparison`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: COMPARE_COLORS[i] }} />
                  {t}
                  <span aria-hidden className="text-muted">×</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 h-[320px] sm:h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dripFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-drip)" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="var(--chart-drip)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" ticks={yearTicks} tickFormatter={(d: string) => d.slice(0, 4)} minTickGap={24} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v: number) => moneyCompact(v)} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={56} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, fontSize: 13, fontWeight: 600, boxShadow: 'var(--shadow)' }}
                  labelStyle={{ color: 'var(--muted)', marginBottom: 4 }}
                  formatter={(v, name) => [
                    money(Number(v)),
                    name === 'drip' ? 'With DRIP' : name === 'noDrip' ? 'Without DRIP' : name === 'contributed' ? 'Money put in' : name === 'past' ? 'Past, price only' : name,
                  ]}
                />
                {showPast && hasPast && <ReferenceLine x={today} stroke="var(--muted)" strokeDasharray="2 3" label={{ value: 'Today', position: 'insideTopLeft', fill: 'var(--muted)', fontSize: 12 }} />}
                <Line type="monotone" dataKey="past" stroke="var(--chart-past)" strokeWidth={1.75} dot={false} connectNulls={false} isAnimationActive={false} />
                <Area type="monotone" dataKey="drip" stroke="var(--chart-drip)" strokeWidth={2.25} fill="url(#dripFill)" animationDuration={350} />
                <Line type="monotone" dataKey="noDrip" stroke="var(--chart-nodrip)" strokeWidth={1.75} dot={false} animationDuration={350} />
                <Line type="stepAfter" dataKey="contributed" stroke="var(--chart-contrib)" strokeDasharray="4 4" strokeWidth={1.25} dot={false} isAnimationActive={false} />
                {compareResults.map((c, i) => (
                  <Line key={c.fund.ticker} type="monotone" dataKey={c.fund.ticker} stroke={COMPARE_COLORS[i]} strokeWidth={1.5} dot={false} animationDuration={350} />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 max-w-prose text-sm text-muted">
            {hasPast
              ? `Past: ${money(settings.investment)} put into ${fund.ticker} in ${monthYear(past[0][0])} would be worth ${money(pastEnd)} today on price alone, before dividends. `
              : 'Past prices appear here once price history is loaded. '}
            Compared funds use their own payout and price trend since launch.
          </p>
          </div>

          <AdSlot slot="calculator-mid" hidden={!showAds} />

          <div className="panel p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl">How it compounds</h3>
              <Segmented
                size="sm"
                value={bucket}
                options={(['week', 'month', 'year'] as Bucket[])
                  .filter((b) => b !== 'week' || ppy >= 52)
                  .map((b) => ({ value: b, label: b === 'week' ? 'Weekly' : b === 'month' ? 'Monthly' : 'Yearly' }))}
                onChange={(v) => setBucket(v as Bucket)}
              />
            </div>
            <div className="mt-5 max-h-[440px] overflow-auto">
              <table className="w-full min-w-[560px] text-right text-sm tabular">
                <thead className="sticky top-0 bg-surface text-muted">
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2.5 pr-4 text-left font-medium">{bucket === 'year' ? 'Year' : bucket === 'month' ? 'Month' : 'Week'}</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Price</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Dividends</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Shares</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">With DRIP</th>
                    <th scope="col" className="py-2.5 pl-4 font-medium">Without DRIP</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.label} className="border-t border-border/70 first:border-t-0">
                      <th scope="row" className="py-2.5 pr-4 text-left font-normal text-muted">{r.label}</th>
                      <td className="px-4 py-2.5">${r.price.toFixed(2)}</td>
                      <td className="px-4 py-2.5">{money(r.drip.dividends)}</td>
                      <td className="px-4 py-2.5">{num(r.drip.shares, 1)}</td>
                      <td className="px-4 py-2.5 font-bold text-accent">{money(r.drip.totalValue)}</td>
                      <td className="py-2.5 pl-4 text-muted">{money(r.noDrip.totalValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <TaxTip show={!settings.taxFree} />
    </section>
  );
}

export function Field({ label, value, htmlFor, children }: { label: string; value?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[0.9375rem] font-semibold">
          {label}
        </label>
        {value && <output htmlFor={htmlFor} className="text-[0.9375rem] font-bold tabular">{value}</output>}
      </div>
      {children}
    </div>
  );
}

export function Range({ id, min, max, step, value, onChange }: { id: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  const p = ((value - min) / (max - min)) * 100;
  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ '--p': Math.min(100, Math.max(0, p)).toFixed(2) } as React.CSSProperties}
    />
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="chip">
      {children}
    </button>
  );
}

function Chips<T extends number>({ options, value, label, onPick }: { options: T[]; value: number; label: (v: T) => string; onPick: (v: T) => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip key={o} active={value === o} onClick={() => onPick(o)}>
          {label(o)}
        </Chip>
      ))}
    </div>
  );
}

function Segmented({ value, options, onChange, size = 'md' }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" className={`seg ${size === 'md' ? 'w-full' : 'seg-sm bg-bg'}`}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3 sm:px-4 sm:first:pl-0">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-bold tabular">{value}</dd>
    </div>
  );
}

function Legend({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-[3px] w-4 rounded-full"
            style={{ background: i.dashed ? `repeating-linear-gradient(90deg, ${i.color} 0 3px, transparent 3px 6px)` : i.color }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

function CompareAdd({ exclude, disabled, onAdd }: { exclude: string[]; disabled: boolean; onAdd: (t: string) => void }) {
  return (
    <select
      value=""
      disabled={disabled}
      onChange={(e) => e.target.value && onAdd(e.target.value)}
      className="control bg-bg py-2 text-sm disabled:opacity-50"
      aria-label="Add a fund to compare"
    >
      <option value="">{disabled ? 'Comparing 3 funds' : 'Compare with…'}</option>
      {FUNDS.filter((f) => !exclude.includes(f.ticker)).map((f) => (
        <option key={f.ticker} value={f.ticker}>
          {f.ticker}
        </option>
      ))}
    </select>
  );
}
