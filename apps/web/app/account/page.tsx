import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ManageBillingButton, SignOutButton, UpgradeButton } from '@/components/PlanActions';
import { getViewer } from '@/lib/auth';
import { PORTFOLIO_LIMIT } from '@/lib/auth-config';
import { getEnv } from '@/lib/env';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

interface SubRow {
  status: string;
  billingInterval: string | null;
  periodEnd: string | number | null;
  cancelAtPeriodEnd: number | null;
}

const day = (v: string | number | null) =>
  v ? new Date(typeof v === 'number' ? v : v).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null;

export default async function Account({ searchParams }: { searchParams: Promise<{ upgraded?: string }> }) {
  const viewer = await getViewer();
  if (!viewer.user) redirect('/sign-in?next=/account');
  const { DB } = await getEnv();
  const [sub, count] = await Promise.all([
    DB.prepare(
      "SELECT status, billingInterval, periodEnd, cancelAtPeriodEnd FROM subscription WHERE referenceId = ? AND status IN ('active','trialing','past_due') ORDER BY periodEnd DESC LIMIT 1",
    )
      .bind(viewer.user.id)
      .first<SubRow>(),
    DB.prepare('SELECT COUNT(*) AS n FROM portfolio WHERE userId = ?').bind(viewer.user.id).first<{ n: number }>(),
  ]);
  const upgraded = (await searchParams).upgraded === '1';
  const pro = viewer.plan === 'pro';
  const limit = PORTFOLIO_LIMIT[viewer.plan ?? 'free'];

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <h1 className="text-[2.25rem] leading-tight">Your account</h1>
      <p className="mt-3 text-muted">{viewer.user.email}</p>

      {upgraded && (
        <p role="status" className="mt-6 rounded-[18px] bg-accent-soft px-5 py-4 font-semibold text-accent">
          {pro ? 'You’re on Pro. Thanks for supporting DivD.' : 'Payment received. Pro turns on as soon as Stripe confirms it, usually within a minute. Refresh to check.'}
        </p>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="plan-h" className="panel p-6 sm:p-8">
          <h2 id="plan-h" className="text-lg">Plan</h2>
          <p className="mt-3 text-[2rem] font-extrabold tracking-tight">{pro ? 'Pro' : 'Free account'}</p>
          {sub && (
            <p className="mt-1 text-sm text-muted">
              {sub.billingInterval === 'year' ? '$69 a year' : '$7.99 a month'}
              {sub.status === 'past_due' ? '. Payment failed: update your card.' : ''}
              {day(sub.periodEnd) ? `. ${sub.cancelAtPeriodEnd ? 'Ends' : 'Renews'} ${day(sub.periodEnd)}.` : '.'}
            </p>
          )}
          {viewer.isAdmin && !sub && <p className="mt-1 text-sm text-muted">Included with the admin account.</p>}
          <div className="mt-6">
            {sub ? <ManageBillingButton /> : !pro && <UpgradeButton signedIn className="max-w-[320px]" />}
          </div>
          {!pro && (
            <p className="mt-4 text-sm text-muted">Pro adds up to 10 portfolios, risk scores, exit alerts and no ads.</p>
          )}
        </section>

        <section aria-labelledby="pf-h" className="panel flex flex-col p-6 sm:p-8">
          <h2 id="pf-h" className="text-lg">Portfolios</h2>
          <p className="mt-3 text-[2rem] font-extrabold tracking-tight tabular">
            {count?.n ?? 0} <span className="text-lg font-semibold text-muted">of {limit}</span>
          </p>
          <div className="mt-6 flex-1">
            <a href="/portfolios" className="btn btn-secondary">Open portfolios</a>
          </div>
          <div className="mt-8 border-t border-border pt-4">
            <SignOutButton />
          </div>
        </section>
      </div>
    </section>
  );
}
