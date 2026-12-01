import type { Metadata } from 'next';
import { UpgradeButton } from '@/components/PlanActions';
import { getViewer } from '@/lib/auth';

export const metadata: Metadata = { title: 'Pricing' };

// Prices are placeholders (see project decisions). Stripe finds them by lookup key; see lib/auth-config.ts.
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
    cta: { label: 'Create a free account', href: '/sign-in?next=/portfolios', kind: 'btn-secondary' },
  },
  {
    name: 'Pro',
    price: '$7.99',
    note: 'a month, or $69 a year',
    features: ['Everything in Account', 'Up to 10 portfolios', 'Risk scores for every fund', 'Email exit alerts (soon)', 'Analyst and sentiment notes (soon)', 'No ads'],
    cta: { label: 'Go Pro', href: null, kind: 'btn-primary' },
    featured: true,
  },
] as const;

export default async function Pricing() {
  const viewer = await getViewer();
  const signedIn = !!viewer.user;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <h1 className="text-[2.25rem] leading-tight sm:text-[2.75rem]">
        Start free. Go <span className="box">Pro</span> when you hold more than one fund.
      </h1>
      <p className="mt-4 max-w-[60ch] text-muted">Cancel any time from your account. Payments are handled by Stripe. Prices may change before launch.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {TIERS.map((t) => (
          <article
            key={t.name}
            id={t.name.toLowerCase()}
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
              {t.name === 'Pro' ? (
                viewer.plan === 'pro' ? (
                  <a href="/account" className="btn btn-secondary w-full">You’re on Pro</a>
                ) : (
                  <UpgradeButton signedIn={signedIn} />
                )
              ) : t.name === 'Account' && signedIn ? (
                <a href="/portfolios" className="btn btn-secondary w-full">Open your portfolios</a>
              ) : t.cta.href ? (
                <a href={t.cta.href} className={`btn ${t.cta.kind} w-full`}>{t.cta.label}</a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
