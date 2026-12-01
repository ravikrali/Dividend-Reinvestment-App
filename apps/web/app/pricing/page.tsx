import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Pricing' };

// Prices are placeholders until Stripe is connected (see project decisions).
const TIERS = [
  {
    name: 'Free',
    price: '$0',
    note: 'No account needed',
    features: ['DRIP calculator for every fund', 'Compare up to 3 funds', 'Weekly, monthly and yearly tables', 'Shows ads'],
    cta: { label: 'Use the calculator', href: '/#calculator', kind: 'btn-secondary' },
  },
  {
    name: 'Account',
    price: '$0',
    note: 'Free sign-in',
    features: ['Everything in Free', 'Save 1 portfolio', 'Fewer ads'],
    cta: { label: 'Coming soon', href: null, kind: 'btn-secondary' },
  },
  {
    name: 'Pro',
    price: '$7.99',
    note: 'a month, or $69 a year',
    features: ['Everything in Account', 'Up to 10 portfolios', 'Risk score breakdowns', 'Email exit alerts', 'Analyst and sentiment notes', 'No ads'],
    cta: { label: 'Coming soon', href: null, kind: 'btn-primary' },
    featured: true,
  },
] as const;

export default function Pricing() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <h1 className="text-[2.25rem] leading-tight sm:text-[2.75rem]">
        Start free. Go <span className="box">Pro</span> when you hold more than one fund.
      </h1>
      <p className="mt-4 max-w-[60ch] text-muted">Accounts and payments are being built. Prices may change before launch.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {TIERS.map((t) => (
          <article
            key={t.name}
            className={`panel flex flex-col p-6 sm:p-8 ${'featured' in t && t.featured ? 'ring-2 ring-accent' : ''}`}
          >
            <h2 className="text-lg">{t.name}</h2>
            <p className="mt-3">
              <span className="text-[2.25rem] font-extrabold tracking-tight tabular">{t.price}</span>
              <span className="ml-2 text-sm text-muted">{t.note}</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2 text-[0.9375rem]">
              {t.features.map((x) => (
                <li key={x} className="flex gap-2.5">
                  <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 flex-none rounded-full bg-accent" />
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-7">
              {t.cta.href ? (
                <a href={t.cta.href} className={`btn ${t.cta.kind} w-full`}>{t.cta.label}</a>
              ) : (
                <button type="button" disabled className={`btn ${t.cta.kind} w-full`}>{t.cta.label}</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
