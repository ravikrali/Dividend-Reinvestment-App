import { getEnv } from './env';
import { getViewer } from './auth';
import { PORTFOLIO_LIMIT } from './auth-config';

export const json = (data: unknown, status = 200) => Response.json(data, { status });

/** Signed-in user plus their D1 handle and portfolio limit, or a 401 response. */
export async function requireUser() {
  const viewer = await getViewer();
  if (!viewer.user) return { error: json({ error: 'Sign in first.' }, 401) } as const;
  const env = await getEnv();
  return { viewer, user: viewer.user, db: env.DB, limit: PORTFOLIO_LIMIT[viewer.plan ?? 'free'] } as const;
}
