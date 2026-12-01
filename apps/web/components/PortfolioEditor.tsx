'use client';

import { useEffect, useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FREQ_LABEL, FUNDS, fundFrequency, PRICES_AS_OF } from '@/lib/funds';
import { money, moneyCompact, pct } from '@/lib/format';
import { projectPortfolio } from '@/lib/portfolio-projection';
import type { Holding, Portfolio } from '@/lib/portfolios';
import { Field, Range } from './Calculator';
import { ProLock } from './ProLock';

export function PortfolioEditor({ initial, risk }: { initial: Portfolio; risk: Record<string, number> | null }) {
  const [name, setName] = useState(initial.name);
  const [holdings, setHoldings] = useState<Holding[]>(initial.holdings);
  const [settings, setSettings] = useState(initial.settings);
  const [saved, setSaved] = useState(JSON.stringify([initial.name, initial.holdings, initial.settings]));
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [startDate, setStartDate] = useState(PRICES_AS_OF);
  useEffect(() => setStartDate(new Date().toISOString().slice(0, 10)), []);

  const dirty = JSON.stringify([name, holdings, settings]) !== saved;
  const proj = useMemo(() => projectPortfolio(holdings, settings, startDate), [holdings, settings, startDate]);
  const unused = FUNDS.filter((f) => !holdings.some((h) => h.ticker === f.ticker));
  const weightedRisk =
    risk && proj.invested > 0
      ? holdings.reduce((a, h) => a + (risk[h.ticker] ?? 0) * h.amount, 0) / proj.invested
      : null;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    setStatus('saving');
    const res = await fetch(`/api/portfolios/${initial.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, holdings, settings }),
    }).catch(() => null);
    if (res?.ok) {
      setSaved(JSON.stringify([name, holdings, settings]));
      setStatus('idle');
    } else setStatus('error');
  }

  async function remove() {
    // Two-step in the page rather than a browser confirm() dialog.
    const res = await fetch(`/api/portfolios/${initial.id}`, { method: 'DELETE' });
    if (res.ok) location.assign('/portfolios');
  }

  const setAmount = (t: string, amount: number) =>
    setHoldings((hs) => hs.map((h) => (h.ticker === t ? { ...h, amount: Math.max(0, amount) } : h)));
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <a href="/portfolios" className="btn btn-quiet btn-sm -ml-2">← Portfolios</a>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <label className="min-w-0 sm:flex-1">
          <span className="sr-only">Portfolio name</span>
          <input
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-transparent font-display text-[2.25rem] leading-tight font-extrabold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-navy"
          />
        </label>
        <div className="flex items-center gap-3" aria-live="polite">
          {status === 'error' && <span className="text-sm text-danger">Not saved. Try again.</span>}
          {!dirty && status === 'idle' && <span className="text-sm text-muted">All changes saved</span>}
          <button type="button" className="btn btn-primary" disabled={!dirty || status === 'saving' || !name.trim()} onClick={save}>
            {status === 'saving' ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="min-w-0 space-y-6">
          <div className="panel p-5 sm:p-8">
            <h2 className="text-lg">Holdings</h2>
            {holdings.length === 0 ? (
              <p className="mt-3 text-muted">No funds yet. Add one below, or use “Save to my portfolio” on the calculator.</p>
            ) : (
              <table className="mt-4 w-full text-sm tabular">
                <thead className="text-muted">
                  <tr className="border-b border-border text-right">
                    <th scope="col" className="py-2 pr-3 text-left font-semibold">Fund</th>
                    <th scope="col" className="hidden px-3 py-2 font-semibold sm:table-cell">Yield</th>
                    <th scope="col" className="hidden px-3 py-2 text-left font-semibold sm:table-cell">Risk</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Amount</th>
                    <th scope="col" className="py-2 pl-3"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h) => {
                    const f = FUNDS.find((x) => x.ticker === h.ticker);
                    return (
                      <tr key={h.ticker} className="border-t border-border/70 text-right first:border-t-0">
                        <th scope="row" className="py-3 pr-3 text-left font-normal">
                          <a href={`/etf/${h.ticker.toLowerCase()}`} className="font-bold text-accent underline-offset-4 hover:underline">{h.ticker}</a>
                          <span className="ml-2 text-muted">{f ? FREQ_LABEL[fundFrequency(f)] : ''}</span>
                        </th>
                        <td className="hidden px-3 py-3 sm:table-cell">{f?.distributionYield != null ? pct(f.distributionYield, 0) : '–'}</td>
                        <td className="hidden px-3 py-3 text-left sm:table-cell">
                          {risk ? <span className="font-bold">{risk[h.ticker] ?? '–'}</span> : <ProLock what="Risk score" signedIn compact />}
                        </td>
                        <td className="px-3 py-2">
                          <span className="relative inline-block">
                            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-semibold text-muted">$</span>
                            <input
                              type="number"
                              min={0}
                              step={100}
                              aria-label={`Amount in ${h.ticker}`}
                              value={h.amount}
                              onChange={(e) => setAmount(h.ticker, Number(e.target.value))}
                              className="control w-[140px] py-2 pl-7"
                            />
                          </span>
                        </td>
                        <td className="py-2 pl-3">
                          <button
                            type="button"
                            className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-accent"
                            aria-label={`Remove ${h.ticker}`}
                            onClick={() => setHoldings((hs) => hs.filter((x) => x.ticker !== h.ticker))}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {unused.length > 0 && (
              <label className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className="flex-none text-sm font-semibold">Add a fund</span>
                <select
                  value=""
                  onChange={(e) => e.target.value && setHoldings((hs) => [...hs, { ticker: e.target.value, amount: 10_000 }])}
                  className="control w-full sm:max-w-[320px]"
                >
                  <option value="">Choose…</option>
                  {unused.map((f) => (
                    <option key={f.ticker} value={f.ticker}>
                      {f.ticker}: {FREQ_LABEL[fundFrequency(f)]}, {pct(f.distributionYield ?? 0, 0)} yield
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {proj.invested > 0 && (
            <div className="panel p-5 sm:p-8">
              <p className="font-display text-[1.375rem] leading-[1.3] text-pretty sm:text-[1.625rem]">
                In {settings.years} {settings.years === 1 ? 'year' : 'years'}, this portfolio could be worth{' '}
                <span className="text-accent tabular">{money(proj.end.dripValue)}</span> if you reinvest, or{' '}
                <span className="box tabular">{money(proj.end.cashValue)}</span> if you take the cash.
              </p>
              <div className="mt-6 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={proj.years} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="pfFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-drip)" stopOpacity={0.16} />
                        <stop offset="100%" stopColor="var(--chart-drip)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="year" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis tickFormatter={(v: number) => moneyCompact(v)} stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={56} />
                    <Tooltip
                      contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, fontSize: 13, fontWeight: 600 }}
                      formatter={(v, n) => [money(Number(v)), n === 'dripValue' ? 'With DRIP' : 'Without DRIP']}
                    />
                    <Area type="monotone" dataKey="dripValue" stroke="var(--chart-drip)" strokeWidth={2.25} fill="url(#pfFill)" />
                    <Line type="monotone" dataKey="cashValue" stroke="var(--chart-nodrip)" strokeWidth={1.75} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-sm tabular">
                  <thead className="text-muted">
                    <tr className="border-b border-border text-right">
                      <th scope="col" className="py-2 pr-3 text-left font-semibold">Year</th>
                      <th scope="col" className="px-2 py-2 font-semibold sm:px-3">Dividends</th>
                      <th scope="col" className="px-2 py-2 font-semibold sm:px-3">With DRIP</th>
                      <th scope="col" className="py-2 pl-2 font-semibold sm:pl-3">Without</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proj.years.map((y) => (
                      <tr key={y.year} className="border-t border-border/70 text-right first:border-t-0">
                        <th scope="row" className="py-2.5 pr-2 text-left font-semibold sm:pr-3">{y.year}</th>
                        <td className="px-2 py-2.5 sm:px-3">{money(y.dividends)}</td>
                        <td className="px-2 py-2.5 font-semibold text-accent sm:px-3">{money(y.dripValue)}</td>
                        <td className="py-2.5 pl-2 sm:pl-3">{money(y.cashValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 max-w-prose text-sm text-muted">
                Each fund uses its own payout and price trend since launch, with every payout reinvested and no tax. Not investment advice.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
              {([
                ['Invested', proj.invested],
                ['Income, next 12 months', proj.incomeNow],
                ['Monthly, on average', proj.incomeNow / 12],
                [`Yearly income in ${settings.years} ${settings.years === 1 ? 'year' : 'years'}`, proj.end.annualIncome],
              ] as const).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm font-medium text-muted">{k}</dt>
                  <dd className="mt-1 text-lg font-bold tabular">{money(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="panel space-y-7 p-6">
            <Field label="Years ahead" value={`${settings.years} ${settings.years === 1 ? 'year' : 'years'}`} htmlFor="pf-years">
              <Range id="pf-years" min={1} max={30} step={1} value={settings.years} onChange={(v) => setSettings((s) => ({ ...s, years: v }))} />
            </Field>
            <Field label="Added each year" value={money(settings.annualContribution)} htmlFor="pf-contrib">
              <Range id="pf-contrib" min={0} max={50000} step={500} value={settings.annualContribution} onChange={(v) => setSettings((s) => ({ ...s, annualContribution: v }))} />
            </Field>
          </div>
          <div className="panel p-6">
            <h2 className="text-lg">Portfolio risk</h2>
            {risk ? (
              <p className="mt-2">
                <span className="text-[2rem] font-extrabold tabular">{weightedRisk !== null ? weightedRisk.toFixed(1) : '–'}</span>
                <span className="ml-2 text-sm text-muted">of 10, weighted by amount</span>
              </p>
            ) : (
              <div className="mt-3"><ProLock what="Portfolio risk" signedIn /></div>
            )}
          </div>
          <div className="px-1">
            {confirmDelete ? (
              <p className="flex flex-wrap items-center gap-3 text-sm">
                Delete “{initial.name}”?
                <button type="button" className="btn btn-sm bg-danger text-white" onClick={remove}>Delete</button>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirmDelete(false)}>Keep</button>
              </p>
            ) : (
              <button type="button" className="btn btn-quiet btn-sm -ml-2 text-danger" onClick={() => setConfirmDelete(true)}>Delete portfolio</button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
