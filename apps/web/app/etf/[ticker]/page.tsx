import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calculator } from '@/components/Calculator';
import { ProLock } from '@/components/ProLock';
import { RiskMeter } from '@/components/RiskBadge';
import { getViewer } from '@/lib/auth';
import { FREQ_LABEL, FUNDS, fundFrequency, getFund, PRICES_AS_OF } from '@/lib/funds';
import { money, pct } from '@/lib/format';
import { riskScore } from '@/lib/risk';

export function generateStaticParams() {
  return FUNDS.map((f) => ({ ticker: f.ticker.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ ticker: string }> }): Promise<Metadata> {
  const f = getFund((await params).ticker);
  return f ? { title: `${f.ticker} DRIP calculator`, description: f.name } : {};
}

export default async function EtfPage({ params }: { params: Promise<{ ticker: string }> }) {
  const f = getFund((await params).ticker);
  if (!f) notFound();
  const viewer = await getViewer();
  const risk = viewer.plan === 'pro' ? riskScore(f) : null;
  const facts: [string, string][] = [
    ['Pays', FREQ_LABEL[fundFrequency(f)]],
    ['Price', `$${f.price?.toFixed(2)}`],
    ['Yield', f.distributionYield !== null ? pct(f.distributionYield) : '–'],
    ['Expense ratio', f.expenseRatio !== null ? pct(f.expenseRatio, 2) : '–'],
    ['Fund size', f.aumMillions !== null ? money(f.aumMillions * 1e6) : '–'],
    ['Launched', f.inceptionDate ?? '–'],
    ['Price change since launch', f.priceChangeSinceInception !== null ? pct(f.priceChangeSinceInception) : '–'],
    ['Total return / yr', f.totalReturnAnnualized !== null ? pct(f.totalReturnAnnualized) : '–'],
  ];
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 sm:pt-16">
        <a href="/etf" className="btn btn-quiet btn-sm -ml-2">← All funds</a>
        <p className="mt-4 text-sm font-semibold text-muted">{f.issuer}</p>
        <h1 className="mt-2 text-[2.25rem] leading-tight sm:text-[2.75rem]">
          <span className="text-accent">{f.ticker}</span> {f.name}
        </h1>
        <p className="mt-4 max-w-[65ch] text-muted">{f.strategy}</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <dl className="panel grid grid-cols-2 content-center gap-x-8 gap-y-7 p-6 sm:grid-cols-4 sm:p-8">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm font-medium text-muted">{k}</dt>
                <dd className="mt-1 text-lg font-bold tabular">{v}</dd>
              </div>
            ))}
          </dl>
          <section aria-labelledby="risk-h" className="panel p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="risk-h" className="text-lg">Risk score</h2>
              {risk && <span className="text-sm font-semibold text-muted">{risk.band}</span>}
            </div>
            {risk ? (
              <>
                <div className="mt-3 text-lg">
                  <RiskMeter risk={risk} />
                </div>
                <dl className="mt-5 space-y-2 text-sm">
                  {risk.factors.map((x) => (
                    <div key={x.key} className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted">{x.label}</dt>
                      <dd className="font-semibold tabular">{x.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <div className="mt-4">
                <p className="mb-4 text-sm text-muted">
                  A 1 to 10 score from price change since launch, deepest fall, price swings, yield, fund size and track record.
                </p>
                <ProLock what="The risk score" signedIn={!!viewer.user} />
              </div>
            )}
            <p className="mt-4 text-xs text-muted">1 is calmer, 10 is wilder, compared across income funds. Not a rating or a recommendation.</p>
          </section>
        </div>
        <p className="mt-4 text-sm text-muted">Data as of {PRICES_AS_OF}. {f.yieldBasis}.</p>
      </section>
      <Calculator initialTicker={f.ticker} showAds={viewer.plan !== 'pro'} />
    </>
  );
}
