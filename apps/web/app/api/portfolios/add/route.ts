import { json, requireUser } from '@/lib/api';
import { createPortfolio, DEFAULT_SETTINGS, listPortfolios, MAX_HOLDINGS, parsePortfolioInput, updatePortfolio } from '@/lib/portfolios';

/**
 * From the calculator: put { ticker, amount } into the user's first portfolio,
 * creating "My portfolio" if they have none. An existing holding of the same
 * fund has its amount replaced, not added to, so saving twice is harmless.
 */
export async function POST(req: Request) {
  const r = await requireUser();
  if ('error' in r) return r.error;
  const body = (await req.json().catch(() => null)) as { ticker?: unknown; amount?: unknown } | null;
  const [first] = await listPortfolios(r.db, r.user.id);
  const holdings = (first?.holdings ?? []).filter((h) => h.ticker !== String(body?.ticker).toUpperCase());
  if (holdings.length >= MAX_HOLDINGS) return json({ error: `A portfolio holds up to ${MAX_HOLDINGS} funds.` }, 400);
  const input = parsePortfolioInput({
    name: first?.name ?? 'My portfolio',
    holdings: [...holdings, { ticker: body?.ticker, amount: body?.amount }],
    settings: first?.settings ?? DEFAULT_SETTINGS,
  });
  if (!input || input.holdings.length === holdings.length) return json({ error: 'Unknown fund.' }, 400);
  if (first) {
    await updatePortfolio(r.db, r.user.id, first.id, input);
    return json({ id: first.id, name: first.name });
  }
  const id = await createPortfolio(r.db, r.user.id, r.limit, input);
  return id ? json({ id, name: input.name }, 201) : json({ error: 'Could not save.' }, 500);
}
