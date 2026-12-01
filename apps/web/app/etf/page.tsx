import type { Metadata } from 'next';
import { FREQ_LABEL, FUNDS, fundFrequency, PRICES_AS_OF } from '@/lib/funds';
import { pct } from '@/lib/format';

export const metadata: Metadata = { title: 'High-yield weekly dividend funds' };

export default function EtfList() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <h1 className="text-[2.25rem] leading-tight">High-yield funds that pay often</h1>
      <p className="mt-3 max-w-[60ch] text-muted">
        Daily, twice-weekly and weekly payers, with how much their price has moved since launch. Data as of{' '}
        {PRICES_AS_OF}.
      </p>
      <div className="mt-8 overflow-x-auto border-y border-border">
        <table className="w-full min-w-[640px] text-sm tabular">
          <thead className="text-muted">
            <tr className="border-b border-border text-right">
              <th scope="col" className="py-3 pr-4 text-left font-medium">Fund</th>
              <th scope="col" className="px-4 py-3 text-left font-medium">Pays</th>
              <th scope="col" className="px-4 py-3 font-medium">Price</th>
              <th scope="col" className="px-4 py-3 font-medium">Yield</th>
              <th scope="col" className="px-4 py-3 font-medium">Price change a year</th>
              <th scope="col" className="py-3 pl-4 font-medium">Total return a year</th>
            </tr>
          </thead>
          <tbody>
            {FUNDS.map((f) => (
              <tr key={f.ticker} className="border-t border-border/70 text-right first:border-t-0">
                <th scope="row" className="py-3 pr-4 text-left font-normal">
                  <a href={`/etf/${f.ticker.toLowerCase()}`} className="font-medium underline-offset-4 hover:underline">{f.ticker}</a>
                  <span className="ml-3 hidden text-muted md:inline">{f.name}</span>
                </th>
                <td className="px-4 py-3 text-left text-muted">{FREQ_LABEL[fundFrequency(f)]}</td>
                <td className="px-4 py-3">${f.price?.toFixed(2)}</td>
                <td className="px-4 py-3">{f.distributionYield !== null ? pct(f.distributionYield, 0) : '–'}</td>
                <td className={`px-4 py-3 ${f.priceChangeAnnualized !== null && f.priceChangeAnnualized < -0.0005 ? 'text-danger' : ''}`}>
                  {f.priceChangeAnnualized !== null ? pct(f.priceChangeAnnualized) : '–'}
                </td>
                <td className="py-3 pl-4">{f.totalReturnAnnualized !== null ? pct(f.totalReturnAnnualized) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
