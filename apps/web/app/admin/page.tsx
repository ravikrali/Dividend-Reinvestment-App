import type { Metadata } from 'next';
import { getViewer } from '@/lib/auth';
import { getEnv } from '@/lib/env';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

// Served at admin.divd.app (see middleware.ts). Only SUPERADMIN_EMAILS accounts get past the check.
export default async function Admin() {
  const viewer = await getViewer();
  if (!viewer.isAdmin) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="text-2xl">DivD Admin</h1>
        <p className="mt-2 text-muted">
          {viewer.user ? 'This account does not have admin access.' : 'Sign in with the admin account first.'}
        </p>
        {!viewer.user && <a href="https://www.divd.app/sign-in?next=/account" className="btn btn-primary mt-6">Sign in</a>}
      </section>
    );
  }
  const { DB } = await getEnv();
  const q = (sql: string, ...args: unknown[]) => DB.prepare(sql).bind(...args).first<{ n: number }>().then((r) => r?.n ?? 0);
  const [users, week, portfolios, pro] = await Promise.all([
    q('SELECT COUNT(*) AS n FROM "user"'),
    // Better Auth stores dates as ISO text.
    q('SELECT COUNT(*) AS n FROM "user" WHERE createdAt >= ?', new Date(Date.now() - 7 * 864e5).toISOString()),
    q('SELECT COUNT(*) AS n FROM portfolio'),
    q("SELECT COUNT(*) AS n FROM subscription WHERE status IN ('active','trialing')"),
  ]);
  const stats: [string, number][] = [
    ['Accounts', users],
    ['New this week', week],
    ['Saved portfolios', portfolios],
    ['Pro subscribers', pro],
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl">DivD Admin</h1>
      <p className="mt-2 text-sm text-muted">Signed in as {viewer.user!.email}.</p>
      <dl className="panel mt-8 grid grid-cols-2 gap-6 p-6 sm:grid-cols-4 sm:p-8">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-1 text-[2rem] font-extrabold tabular">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
