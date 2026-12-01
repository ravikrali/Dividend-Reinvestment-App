import { getCloudflareContext } from '@opennextjs/cloudflare';

/** Settings and secrets. Secrets are set with `wrangler secret put` (prod) or .dev.vars (local). */
export interface AppEnv {
  DB: D1Database;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET?: string;
  EMAIL_FROM: string;
  RESEND_API_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** Comma-separated. These accounts get Pro and the admin site. */
  SUPERADMIN_EMAILS?: string;
}

export async function getEnv(): Promise<AppEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as AppEnv;
}

export function superAdmins(env: AppEnv): string[] {
  return (env.SUPERADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
