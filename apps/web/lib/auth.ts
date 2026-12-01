import { betterAuth } from 'better-auth';
import { headers } from 'next/headers';
import { authOptions } from './auth-config';
import { getEnv, superAdmins, type AppEnv } from './env';

const make = (env: AppEnv) => betterAuth(authOptions(env, env.DB));
export type Auth = ReturnType<typeof make>;

// Bindings are per request on Workers, so build the instance from the request's env.
export async function getAuth(): Promise<Auth> {
  return make(await getEnv());
}

export type Plan = 'free' | 'pro';

export interface Viewer {
  user: { id: string; name: string; email: string; image?: string | null } | null;
  plan: Plan | null;
  isAdmin: boolean;
}

/** Who is looking at this page, and what they can see. */
export async function getViewer(): Promise<Viewer> {
  const env = await getEnv();
  const auth = make(env);
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) return { user: null, plan: null, isAdmin: false };
  const { user } = session;
  const isAdmin = user.emailVerified && superAdmins(env).includes(user.email.toLowerCase());
  const row = await env.DB.prepare(
    "SELECT 1 FROM subscription WHERE referenceId = ? AND plan = 'pro' AND status IN ('active','trialing') LIMIT 1",
  )
    .bind(user.id)
    .first();
  return {
    user: { id: user.id, name: user.name, email: user.email, image: user.image },
    plan: row || isAdmin ? 'pro' : 'free',
    isAdmin,
  };
}
