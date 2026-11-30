'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { aggregate, PERIODS_PER_YEAR, simulate, type Bucket, type DripResult } from '@divd/drip-engine';
import { defaultPayout, FREQ_LABEL, FUNDS, PRICES_AS_OF, fundFrequency, historicNavFactor, type Fund } from '@/lib/funds';
import { money, moneyCompact, num, pct } from '@/lib/format';
import { TaxTip } from './TaxTip';

const COMPARE_COLORS = ['#ffb547', '#ff6bcb', '#4fd1ff'];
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

export function Calculator({ initialTicker = 'QDTE' }: { initialTicker?: string }) {
  const [ticker, setTicker] = useState(initialTicker);
  const fund = FUNDS.find((f) => f.ticker === ticker) ?? FUNDS[0];
  const freq = fundFrequency(fund);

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

  const result = useMemo(() => run(fund, settings, navFactor, payout, startDate), [fund, settings, navFactor, payout, startDate]);

  const compareResults = useMemo(
    () =>
      compare.map((t) => {
        const f = FUNDS.find((x) => x.ticker === t)!;
        return { fund: f, result: run(f, settings, historicNavFactor(f) ?? 1, defaultPayout(f), startDate) };
      }),
    [compare, settings, startDate],
  );

  const chartData = useMemo(() => {
    // Sample to at most ~160 points so the chart stays smooth.
    const step = Math.max(1, Math.floor(result.rows.length / 160));
    const pick = result.rows.filter((_, i) => i % step === 0 || i === result.rows.length - 1);
    return pick.map((r) => {
      const point: Record<string, number | string> = {
        date: r.date,
        drip: r.drip.totalValue,
        noDrip: r.noDrip.totalValue,
        contributed: r.drip.contributed,
      };
      for (const c of compareResults) {
        // nearest row by date
        const row = c.result.rows.find((x) => x.date >= r.date) ?? c.result.rows.at(-1)!;
        point[c.fund.ticker] = row.drip.totalValue;
      }
      return point;
    });
  }, [result, compareResults]);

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
  const ppy = PERIODS_PER_YEAR[freq];
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((p) => ({ ...p, [k]: v }));

  return (
    <section id="calculator" className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">DRIP calculator</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">See what reinvesting does over time</h2>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Controls */}
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5">
          <Field label="Fund">
            <select
              value={ticker}
              onChange={(e) => selectFund(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent"
            >
              {FUNDS.map((f) => (
                <option key={f.ticker} value={f.ticker}>
                  {f.ticker} · {FREQ_LABEL[fundFrequency(f)]} · {pct(f.distributionYield ?? 0, 0)}
                </option>
              ))}
            </select>
            <p className="mt-1.5 line-clamp-2 text-xs text-muted">{fund.name}</p>
          </Field>

          <Field label="Starting investment" value={money(settings.investment)}>
            <input
              type="range"
              min={1000}
              max={250000}
              step={1000}
              value={settings.investment}
              onChange={(e) => set('investment', Number(e.target.value))}
              className="w-full"
            />
            <Chips
              options={[5000, 10000, 25000, 100000]}
              value={settings.investment}
              label={(v) => moneyCompact(v)}
              onPick={(v) => set('investment', v)}
            />
          </Field>

          <Field label="Add every year" value={money(settings.annualContribution)}>
            <input
              type="range"
              min={0}
              max={50000}
              step={500}
              value={settings.annualContribution}
              onChange={(e) => set('annualContribution', Number(e.target.value))}
              className="w-full"
            />
            <Chips
              options={[0, 7000, 23500]}
              value={settings.annualContribution}
              label={(v) => (v === 0 ? 'None' : v === 7000 ? 'IRA max' : '401k max')}
              onPick={(v) => set('annualContribution', v)}
            />
          </Field>

          <Field label="Years" value={`${settings.years} yr`}>
            <input
              type="range"
              min={1}
              max={30}
              value={settings.years}
              onChange={(e) => set('years', Number(e.target.value))}
              className="w-full"
            />
          </Field>

          <Field label={`Dividend per share, ${FREQ_LABEL[freq].toLowerCase()}`} value={`$${payout.toFixed(4)}`}>
            <input
              type="number"
              min={0}
              step={0.001}
              value={Number(payout.toFixed(4))}
              onChange={(e) => setPayout(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm tabular outline-none focus:border-accent"
            />
            <p className="mt-1.5 text-xs text-muted">
              Estimated from the published yield for now; it switches to the average of the last 4 payouts once
              payout history is loaded. That is {pct((payout * ppy) / fund.price!)} a year at today&apos;s price.
            </p>
          </Field>

          <Field
            label="NAV factor per payout"
            value={navFactor.toFixed(4)}
            hint={navFactor < 1 ? `${pct(1 - navFactor ** ppy)} price drop a year` : navFactor > 1 ? `${pct(navFactor ** ppy - 1)} price rise a year` : 'Price holds steady'}
          >
            <input
              type="range"
              min={0.95}
              max={1.02}
              step={0.0005}
              value={navFactor}
              onChange={(e) => setNavFactor(Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip active={navFactor === 1} onClick={() => setNavFactor(1)}>
                Steady 1.000
              </Chip>
              {historic !== null && (
                <Chip active={navFactor === historic} onClick={() => setNavFactor(historic)}>
                  Since launch {historic.toFixed(4)}
                </Chip>
              )}
            </div>
          </Field>

          <Field label="Account">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1 text-sm">
              {[
                { v: true, l: 'Roth / IRA / 401k' },
                { v: false, l: 'Taxable' },
              ].map((o) => (
                <button
                  key={String(o.v)}
                  type="button"
                  onClick={() => set('taxFree', o.v)}
                  className={`rounded-md px-2 py-1.5 transition ${settings.taxFree === o.v ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'}`}
                >
                  {o.l}
                </button>
              ))}
            </div>
            {!settings.taxFree && (
              <label className="mt-2 flex items-center justify-between text-xs text-muted">
                Tax rate on dividends
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={Math.round(settings.taxRate * 100)}
                  onChange={(e) => set('taxRate', Math.min(60, Math.max(0, Number(e.target.value))) / 100)}
                  className="w-16 rounded-md border border-border bg-surface-2 px-2 py-1 text-right text-text tabular"
                />
              </label>
            )}
          </Field>
        </div>

        {/* Results */}
        <div className="min-w-0 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="With DRIP" value={money(s.drip.totalValue)} sub={pct(s.drip.totalReturn, 0)} accent />
            <Stat label="Without DRIP" value={money(s.noDrip.totalValue)} sub={`${money(s.noDrip.cashCollected)} cash paid`} />
            <Stat label="DRIP advantage" value={money(s.dripAdvantage)} sub={s.dripAdvantage >= 0 ? 'more by reinvesting' : 'less by reinvesting'} />
            <Stat label="Yearly income at end" value={money(s.finalAnnualIncomeDrip)} sub={`${money(s.finalAnnualIncomeDrip / 12)} a month`} />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Legend items={[
                { color: 'var(--chart-drip)', label: `${fund.ticker} with DRIP` },
                { color: 'var(--chart-nodrip)', label: 'Without DRIP' },
                { color: 'var(--chart-contrib)', label: 'Money put in', dashed: true },
                ...compareResults.map((c, i) => ({ color: COMPARE_COLORS[i], label: `${c.fund.ticker} with DRIP` })),
              ]} />
              <CompareAdd
                exclude={[ticker, ...compare]}
                disabled={compare.length >= MAX_COMPARE}
                onAdd={(t) => setCompare((c) => [...c, t].slice(0, MAX_COMPARE))}
              />
            </div>
            <AnimatePresence>
              {compare.length > 0 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-3 flex flex-wrap gap-1.5">
                  {compare.map((t, i) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCompare((c) => c.filter((x) => x !== t))}
                      className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs hover:border-danger"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: COMPARE_COLORS[i] }} />
                      {t} <span className="text-muted">×</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dripFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-drip)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--chart-drip)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="date" ticks={yearTicks} tickFormatter={(d: string) => d.slice(0, 4)} minTickGap={24} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v: number) => moneyCompact(v)} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={64} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: 'var(--muted)' }}
                    formatter={(v, name) => [money(Number(v)), name === 'drip' ? 'With DRIP' : name === 'noDrip' ? 'Without DRIP' : name === 'contributed' ? 'Put in' : name]}
                  />
                  <Area type="monotone" dataKey="drip" stroke="var(--chart-drip)" strokeWidth={2.5} fill="url(#dripFill)" isAnimationActive animationDuration={500} />
                  <Line type="monotone" dataKey="noDrip" stroke="var(--chart-nodrip)" strokeWidth={2} dot={false} animationDuration={500} />
                  <Line type="stepAfter" dataKey="contributed" stroke="var(--chart-contrib)" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  {compareResults.map((c, i) => (
                    <Line key={c.fund.ticker} type="monotone" dataKey={c.fund.ticker} stroke={COMPARE_COLORS[i]} strokeWidth={1.75} dot={false} animationDuration={500} />
                  ))}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-muted">
              Forecast only. Past performance will appear here once price history is loaded. Compared funds use their own payout and price trend since launch.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-sm font-medium">How it compounds</h3>
              <div className="flex gap-1 rounded-lg bg-surface-2 p-1 text-xs">
                {(['week', 'month', 'year'] as Bucket[])
                  .filter((b) => b !== 'week' || ppy >= 52)
                  .map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBucket(b)}
                      className={`rounded-md px-2.5 py-1 capitalize transition ${bucket === b ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'}`}
                    >
                      {b}ly
                    </button>
                  ))}
              </div>
            </div>
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-right text-sm tabular">
                <thead className="sticky top-0 bg-surface text-xs text-muted">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">{bucket === 'year' ? 'Year' : bucket === 'month' ? 'Month' : 'Week'}</th>
                    <th className="px-4 py-2 font-medium">Price</th>
                    <th className="px-4 py-2 font-medium">Dividends (DRIP)</th>
                    <th className="px-4 py-2 font-medium">Shares</th>
                    <th className="px-4 py-2 font-medium">Value (DRIP)</th>
                    <th className="px-4 py-2 font-medium">Value (no DRIP)</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.label} className="border-t border-border/60 hover:bg-surface-2/60">
                      <td className="px-4 py-2 text-left text-muted">{r.label}</td>
                      <td className="px-4 py-2">${r.price.toFixed(2)}</td>
                      <td className="px-4 py-2">{money(r.drip.dividends)}</td>
                      <td className="px-4 py-2">{num(r.drip.shares, 1)}</td>
                      <td className="px-4 py-2 font-medium text-accent">{money(r.drip.totalValue)}</td>
                      <td className="px-4 py-2">{money(r.noDrip.totalValue)}</td>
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

function Field({ label, value, hint, children }: { label: string; value?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        {value && (
          <motion.span key={value} initial={{ opacity: 0.4, y: -2 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold tabular">
            {value}
          </motion.span>
        )}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-xs transition active:scale-95 ${active ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted hover:text-text'}`}
    >
      {children}
    </button>
  );
}

function Chips<T extends number>({ options, value, label, onPick }: { options: T[]; value: number; label: (v: T) => string; onPick: (v: T) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Chip key={o} active={value === o} onClick={() => onPick(o)}>
          {label(o)}
        </Chip>
      ))}
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? 'border-accent/40 bg-accent/5' : 'border-border bg-surface'}`}>
      <p className="text-xs text-muted">{label}</p>
      <motion.p key={value} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className={`mt-1 text-lg font-semibold tabular sm:text-xl ${accent ? 'text-accent' : ''}`}>
        {value}
      </motion.p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </div>
  );
}

function Legend({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4" style={{ background: i.dashed ? `repeating-linear-gradient(90deg, ${i.color} 0 3px, transparent 3px 6px)` : i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

function CompareAdd({ exclude, disabled, onAdd }: { exclude: string[]; disabled: boolean; onAdd: (t: string) => void }) {
  return (
    <select
      value=""
      disabled={disabled}
      onChange={(e) => e.target.value && onAdd(e.target.value)}
      className="rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 text-xs text-muted outline-none disabled:opacity-40"
      aria-label="Add a fund to compare"
    >
      <option value="">{disabled ? 'Up to 3 compared' : '+ Compare'}</option>
      {FUNDS.filter((f) => !exclude.includes(f.ticker)).map((f) => (
        <option key={f.ticker} value={f.ticker}>
          {f.ticker}
        </option>
      ))}
    </select>
  );
}
