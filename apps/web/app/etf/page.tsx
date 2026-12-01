import type { Metadata } from 'next';
import { AdSlot } from '@/components/AdSlot';
import { ProLock } from '@/components/ProLock';
import { getViewer } from '@/lib/auth';
import { RiskMeter } from '@/components/RiskBadge';
import { FREQ_LABEL, FUNDS, fundFrequency, PRICES_AS_OF } from '@/lib/funds';
import { pct } from '@/lib/format';
import { riskScore } from '@/lib/risk';

export const metadata: Metadata = { title: 'High-yield weekly dividend funds' };

export default async function EtfList() {
  const viewer = await getViewer();
  const pro = viewer.plan === 'pro';
  const rows = FUNDS.map((f) => ({ f, risk: pro ? riskScore(f) : null }));
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <h1 className="text-[2.25rem] leading-tight sm:text-[2.75rem]">
        High-yield funds that <span className="box">pay often</span>
      </h1>
      <p className="mt-4 max-w-[62ch] text-muted">
        Daily, twice-weekly and weekly payers, with how much their price has moved since launch and a 1 to 10 risk score.
        Data as of {PRICES_AS_OF}. Not investment advice.
      </p>

      <div className="panel mt-8 overflow-x-auto p-2 sm:p-4">
        <table className="w-full min-w-[720px] text-sm tabular">
          <thead className="text-muted">
            <tr className="border-b border-border text-right">
              <th scope="col" className="py-3 pr-4 pl-3 text-left font-semibold">Fund</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold">Pays</th>
              <th scope="col" className="px-4 py-3 font-semibold">Price</th>
              <th scope="col" className="px-4 py-3 font-semibold">Yield</th>
              <th scope="col" className="px-4 py-3 font-semibold">Price change a year</th>
              <th scope="col" className="px-4 py-3 font-semibold">Total return a year</th>
              <th scope="col" className="py-3 pr-3 pl-4 text-left font-semibold">Risk</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ f, risk }) => (
              <tr key={f.ticker} className="border-t border-border/70 text-right first:border-t-0">
                <th scope="row" className="py-3 pr-4 pl-3 text-left font-normal">
                  <a href={`/etf/${f.ticker.toLowerCase()}`} className="font-bold text-accent underline-offset-4 hover:underline">{f.ticker}</a>
                  <span className="ml-3 hidden text-muted md:inline">{f.name}</span>
                </th>
                <td className="px-4 py-3 text-left text-muted">{FREQ_LABEL[fundFrequency(f)]}</td>
                <td className="px-4 py-3">${f.price?.toFixed(2)}</td>
                <td className="px-4 py-3 font-semibold">{f.distributionYield !== null ? pct(f.distributionYield, 0) : '–'}</td>
                <td className={`px-4 py-3 ${f.priceChangeAnnualized !== null && f.priceChangeAnnualized < -0.0005 ? 'text-danger' : ''}`}>
                  {f.priceChangeAnnualized !== null ? pct(f.priceChangeAnnualized) : '–'}
                </td>
                <td className="px-4 py-3">{f.totalReturnAnnualized !== null ? pct(f.totalReturnAnnualized) : '–'}</td>
                <td className="py-3 pr-3 pl-4 text-left">
                  {risk ? <RiskMeter risk={risk} size="sm" /> : <ProLock what="Risk score" signedIn={!!viewer.user} compact />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-[70ch] text-sm text-muted">
        Risk score blends price change since launch, the deepest fall from a high, weekly price swings, yield, fund size
        and track record. {pro ? 'Open a fund to see its inputs.' : 'Risk scores are part of Pro.'}
      </p>
      <AdSlot slot="fund-list" className="mt-10" hidden={!!viewer.user} />
    </section>
  );
}
