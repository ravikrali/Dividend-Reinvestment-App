import { Calculator } from '@/components/Calculator';
import { FUNDS, PRICES_AS_OF } from '@/lib/funds';
import { getViewer } from '@/lib/auth';

export default async function Home() {
  const viewer = await getViewer();
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
        <h1 className="max-w-[18ch] text-[2.5rem] leading-[1.06] sm:text-[3.5rem]">
          Watch every <span className="box whitespace-nowrap">weekly payout</span> buy more shares.
        </h1>
        <p className="mt-6 max-w-[58ch] text-lg text-muted">
          A DRIP calculator for the {FUNDS.length} high-yield funds that pay weekly or more often. See what reinvesting
          adds, what NAV erosion takes away, and what you would actually earn.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href="#calculator" className="btn btn-primary">Calculate my income</a>
          <a href="/etf" className="btn btn-secondary">Compare funds</a>
        </div>
        <p className="mt-6 text-sm text-muted">Fund data as of {PRICES_AS_OF}. Not investment advice.</p>
      </section>
      <Calculator showAds={viewer.plan !== 'pro'} />
    </>
  );
}
