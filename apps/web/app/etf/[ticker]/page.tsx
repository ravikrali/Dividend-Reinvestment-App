import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calculator } from '@/components/Calculator';
import { FREQ_LABEL, FUNDS, fundFrequency, getFund, PRICES_AS_OF } from '@/lib/funds';
import { money, pct } from '@/lib/format';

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
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:px-6">
        <p className="text-sm text-muted">{f.issuer}</p>
        <h1 className="mt-2 text-[2.25rem] leading-tight">
          {f.ticker} <span className="text-muted">{f.name}</span>
        </h1>
        <p className="mt-4 max-w-[65ch] text-muted">{f.strategy}</p>
        <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-y border-border py-6 sm:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="mt-1 text-lg font-medium tabular">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted">Data as of {PRICES_AS_OF}. {f.yieldBasis}.</p>
      </section>
      <Calculator initialTicker={f.ticker} />
    </>
  );
}
