import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PortfolioEditor } from '@/components/PortfolioEditor';
import { getViewer } from '@/lib/auth';
import { getEnv } from '@/lib/env';
import { FUNDS } from '@/lib/funds';
import { getPortfolio } from '@/lib/portfolios';
import { riskScore } from '@/lib/risk';

export const metadata: Metadata = { title: 'Portfolio', robots: { index: false } };

export default async function PortfolioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer.user) redirect(`/sign-in?next=/portfolios/${encodeURIComponent(id)}`);
  const { DB } = await getEnv();
  const p = await getPortfolio(DB, viewer.user.id, id);
  if (!p) notFound();
  // Risk scores leave the server only for Pro.
  const risk = viewer.plan === 'pro' ? Object.fromEntries(FUNDS.map((f) => [f.ticker, riskScore(f).score])) : null;
  return <PortfolioEditor initial={p} risk={risk} />;
}
