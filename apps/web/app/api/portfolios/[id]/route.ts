import { json, requireUser } from '@/lib/api';
import { deletePortfolio, getPortfolio, parsePortfolioInput, updatePortfolio } from '@/lib/portfolios';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const r = await requireUser();
  if ('error' in r) return r.error;
  const p = await getPortfolio(r.db, r.user.id, (await params).id);
  return p ? json({ portfolio: p }) : json({ error: 'Not found.' }, 404);
}

export async function PUT(req: Request, { params }: Ctx) {
  const r = await requireUser();
  if ('error' in r) return r.error;
  const input = parsePortfolioInput(await req.json().catch(() => null));
  if (!input) return json({ error: 'Give the portfolio a name.' }, 400);
  const ok = await updatePortfolio(r.db, r.user.id, (await params).id, input);
  return ok ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}

export async function DELETE(_: Request, { params }: Ctx) {
  const r = await requireUser();
  if ('error' in r) return r.error;
  const ok = await deletePortfolio(r.db, r.user.id, (await params).id);
  return ok ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}
