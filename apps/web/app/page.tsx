import { Calculator } from '@/components/Calculator';
import { FUNDS, PRICES_AS_OF } from '@/lib/funds';

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20">
        <h1 className="max-w-[20ch] text-[2.5rem] leading-[1.08] sm:text-[3.25rem]">
          Let your dividends buy more dividends.
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg text-muted">
          A calculator for the {FUNDS.length} high-yield funds that pay weekly or more often. See what reinvesting adds,
          what NAV erosion takes away, and what you would actually earn.
        </p>
        <p className="mt-4 text-sm text-muted">Fund data as of {PRICES_AS_OF}.</p>
      </section>
      <Calculator />
    </>
  );
}
