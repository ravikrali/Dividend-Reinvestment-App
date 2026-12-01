import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NewPortfolio } from '@/components/NewPortfolio';
import { getViewer } from '@/lib/auth';
import { PORTFOLIO_LIMIT } from '@/lib/auth-config';
import { getEnv } from '@/lib/env';
import { money } from '@/lib/format';
import { listPortfolios } from '@/lib/portfolios';

export const metadata: Metadata = { title: 'Your portfolios', robots: { index: false } };

export default async function Portfolios() {
  const viewer = await getViewer();
  if (!viewer.user) redirect('/sign-in?next=/portfolios');
  const { DB } = await getEnv();
  const list = await listPortfolios(DB, viewer.user.id);
  const limit = PORTFOLIO_LIMIT[viewer.plan ?? 'free'];
  const atLimit = list.length >= limit;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.25rem] leading-tight">Your portfolios</h1>
          <p className="mt-3 text-muted">
            {list.length} of {limit} saved{viewer.plan === 'pro' ? '' : '. Pro saves up to 10'}.
          </p>
        </div>
      </div>

      {list.length > 0 && (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {list.map((p) => {
            const total = p.holdings.reduce((a, h) => a + h.amount, 0);
            return (
              <li key={p.id}>
                <a href={`/portfolios/${p.id}`} className="panel block p-6 transition-shadow hover:ring-2 hover:ring-accent sm:p-7">
                  <h2 className="text-xl">{p.name}</h2>
                  <p className="mt-2 text-muted tabular">
                    {money(total)} in {p.holdings.length} {p.holdings.length === 1 ? 'fund' : 'funds'}
                    {p.holdings.length > 0 && <>: {p.holdings.map((h) => h.ticker).join(', ')}</>}
                  </p>
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8">
        {atLimit ? (
          viewer.plan !== 'pro' && (
            <p className="text-muted">
              Free accounts keep 1 portfolio. <a href="/pricing" className="font-semibold text-accent underline underline-offset-4">Go Pro</a> to save up to 10.
            </p>
          )
        ) : (
          <NewPortfolio first={list.length === 0} />
        )}
      </div>
    </section>
  );
}
