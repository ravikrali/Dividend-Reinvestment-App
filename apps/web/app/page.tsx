import { Calculator } from '@/components/Calculator';
import { FUNDS, PRICES_AS_OF } from '@/lib/funds';

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--accent)_18%,transparent),transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-6 sm:pt-24">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Weekly income, compounded</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Watch your dividends buy more dividends.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted text-pretty">
            Model {FUNDS.length} high-yield funds that pay weekly or more often, see the real cost of NAV erosion, and
            compare reinvesting against taking the cash.
          </p>
          <a href="#calculator" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-bg transition hover:brightness-110 active:scale-[0.98]">
            Start calculating
          </a>
          <p className="mt-3 text-xs text-muted">Fund data as of {PRICES_AS_OF}.</p>
        </div>
      </section>
      <Calculator />
    </>
  );
}
