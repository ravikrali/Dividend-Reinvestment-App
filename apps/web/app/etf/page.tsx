import type { Metadata } from 'next';
import { FREQ_LABEL, FUNDS, fundFrequency, PRICES_AS_OF } from '@/lib/funds';
import { pct } from '@/lib/format';

export const metadata: Metadata = { title: 'High-yield weekly dividend ETFs' };

export default function EtfList() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">High-yield dividend ETFs</h1>
      <p className="mt-2 text-sm text-muted">Daily, twice-weekly and weekly payers. Data as of {PRICES_AS_OF}.</p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm tabular">
          <thead className="text-xs text-muted">
            <tr className="text-right">
              <th className="px-4 py-3 text-left font-medium">Fund</th>
              <th className="px-4 py-3 text-left font-medium">Pays</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Yield</th>
              <th className="px-4 py-3 font-medium">Price change / yr</th>
              <th className="px-4 py-3 font-medium">Total return / yr</th>
            </tr>
          </thead>
          <tbody>
            {FUNDS.map((f) => (
              <tr key={f.ticker} className="border-t border-border/60 text-right hover:bg-surface-2/60">
                <td className="px-4 py-3 text-left">
                  <a href={`/etf/${f.ticker.toLowerCase()}`} className="font-semibold hover:text-accent">{f.ticker}</a>
                  <span className="ml-2 hidden text-muted md:inline">{f.name}</span>
                </td>
                <td className="px-4 py-3 text-left text-muted">{FREQ_LABEL[fundFrequency(f)]}</td>
                <td className="px-4 py-3">${f.price?.toFixed(2)}</td>
                <td className="px-4 py-3 text-accent">{f.distributionYield !== null ? pct(f.distributionYield, 0) : '–'}</td>
                <td className={`px-4 py-3 ${f.priceChangeAnnualized !== null && f.priceChangeAnnualized < 0 ? 'text-danger' : ''}`}>
                  {f.priceChangeAnnualized !== null ? pct(f.priceChangeAnnualized) : '–'}
                </td>
                <td className="px-4 py-3">{f.totalReturnAnnualized !== null ? pct(f.totalReturnAnnualized) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
