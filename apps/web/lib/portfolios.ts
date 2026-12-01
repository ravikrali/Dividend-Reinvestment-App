import { FUNDS } from './funds';

export interface Holding {
  ticker: string;
  /** Dollars invested today. */
  amount: number;
}

export interface PortfolioSettings {
  years: number;
  annualContribution: number;
}

export interface Portfolio {
  id: string;
  name: string;
  holdings: Holding[];
  settings: PortfolioSettings;
  updatedAt: string;
}

export const DEFAULT_SETTINGS: PortfolioSettings = { years: 5, annualContribution: 0 };
const TICKERS = new Set(FUNDS.map((f) => f.ticker));
export const MAX_HOLDINGS = 25;

const num = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

/** Cleans what the browser sent. Unknown tickers and duplicate rows are dropped. */
export function parsePortfolioInput(body: unknown): { name: string; holdings: Holding[]; settings: PortfolioSettings } | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, 60) : '';
  if (!name) return null;
  const seen = new Set<string>();
  const holdings: Holding[] = [];
  for (const h of Array.isArray(b.holdings) ? b.holdings : []) {
    const t = typeof h?.ticker === 'string' ? h.ticker.toUpperCase() : '';
    if (!TICKERS.has(t) || seen.has(t)) continue;
    seen.add(t);
    holdings.push({ ticker: t, amount: num(h.amount, 0, 100_000_000, 0) });
    if (holdings.length >= MAX_HOLDINGS) break;
  }
  const s = (b.settings ?? {}) as Record<string, unknown>;
  const settings: PortfolioSettings = {
    years: Math.round(num(s.years, 1, 30, DEFAULT_SETTINGS.years)),
    annualContribution: num(s.annualContribution, 0, 10_000_000, 0),
  };
  return { name, holdings, settings };
}

interface Row {
  id: string;
  name: string;
  holdings: string;
  settings: string;
  updatedAt: string;
}

const fromRow = (r: Row): Portfolio => ({
  id: r.id,
  name: r.name,
  holdings: JSON.parse(r.holdings),
  settings: { ...DEFAULT_SETTINGS, ...JSON.parse(r.settings) },
  updatedAt: r.updatedAt,
});

export async function listPortfolios(db: D1Database, userId: string): Promise<Portfolio[]> {
  const { results } = await db
    .prepare('SELECT id, name, holdings, settings, updatedAt FROM portfolio WHERE userId = ? ORDER BY createdAt')
    .bind(userId)
    .all<Row>();
  return results.map(fromRow);
}

export async function getPortfolio(db: D1Database, userId: string, id: string): Promise<Portfolio | null> {
  const r = await db
    .prepare('SELECT id, name, holdings, settings, updatedAt FROM portfolio WHERE id = ? AND userId = ?')
    .bind(id, userId)
    .first<Row>();
  return r ? fromRow(r) : null;
}

/** Inserts only while the user is under their limit (checked in the same statement). */
export async function createPortfolio(
  db: D1Database,
  userId: string,
  limit: number,
  input: { name: string; holdings: Holding[]; settings: PortfolioSettings },
): Promise<string | null> {
  const id = crypto.randomUUID();
  const res = await db
    .prepare(
      `INSERT INTO portfolio (id, userId, name, holdings, settings)
       SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM portfolio WHERE userId = ?2) < ?6`,
    )
    .bind(id, userId, input.name, JSON.stringify(input.holdings), JSON.stringify(input.settings), limit)
    .run();
  return res.meta.changes ? id : null;
}

export async function updatePortfolio(
  db: D1Database,
  userId: string,
  id: string,
  input: { name: string; holdings: Holding[]; settings: PortfolioSettings },
): Promise<boolean> {
  const res = await db
    .prepare(
      "UPDATE portfolio SET name = ?, holdings = ?, settings = ?, updatedAt = datetime('now') WHERE id = ? AND userId = ?",
    )
    .bind(input.name, JSON.stringify(input.holdings), JSON.stringify(input.settings), id, userId)
    .run();
  return res.meta.changes > 0;
}

export async function deletePortfolio(db: D1Database, userId: string, id: string): Promise<boolean> {
  const res = await db.prepare('DELETE FROM portfolio WHERE id = ? AND userId = ?').bind(id, userId).run();
  return res.meta.changes > 0;
}
