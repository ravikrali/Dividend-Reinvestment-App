import { json, requireUser } from '@/lib/api';
import { createPortfolio, listPortfolios, parsePortfolioInput } from '@/lib/portfolios';

export async function GET() {
  const r = await requireUser();
  if ('error' in r) return r.error;
  return json({ portfolios: await listPortfolios(r.db, r.user.id), limit: r.limit });
}

export async function POST(req: Request) {
  const r = await requireUser();
  if ('error' in r) return r.error;
  const input = parsePortfolioInput(await req.json().catch(() => null));
  if (!input) return json({ error: 'Give the portfolio a name.' }, 400);
  const id = await createPortfolio(r.db, r.user.id, r.limit, input);
  if (!id) {
    const msg = r.viewer.plan === 'pro'
      ? `You can save up to ${r.limit} portfolios.`
      : 'Free accounts can save 1 portfolio. Go Pro to save up to 10.';
    return json({ error: msg, code: 'limit' }, 403);
  }
  return json({ id }, 201);
}
