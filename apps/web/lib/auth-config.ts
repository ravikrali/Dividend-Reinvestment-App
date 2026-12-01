import type { BetterAuthOptions } from 'better-auth';
import { magicLink } from 'better-auth/plugins/magic-link';
import { nextCookies } from 'better-auth/next-js';
import { stripe } from '@better-auth/stripe';
import Stripe from 'stripe';
import { magicLinkEmail, sendEmail } from './email';
import type { AppEnv } from './env';

/** Pro is one plan with a monthly and a yearly price, found in Stripe by lookup key (no price ids in code). */
export const PRO_PLAN = {
  name: 'pro',
  lookupKey: 'divd_pro_monthly',
  annualDiscountLookupKey: 'divd_pro_yearly',
  limits: { portfolios: 10 },
};

export const PORTFOLIO_LIMIT = { free: 1, pro: 10 } as const;

/**
 * Better Auth options for one request's env. Kept apart from lib/auth.ts so the
 * migration script (scripts/auth-schema.mts) can build the same schema in Node.
 */
export function authOptions(env: AppEnv, database: BetterAuthOptions['database']) {
  const stripeClient = new Stripe(env.STRIPE_SECRET_KEY || 'sk_test_not_configured', {
    httpClient: Stripe.createFetchHttpClient(),
  });
  const base = env.BETTER_AUTH_URL;
  return {
    appName: 'DivD',
    baseURL: base,
    secret: env.BETTER_AUTH_SECRET,
    database,
    trustedOrigins: [base, base.replace('://www.', '://'), 'https://admin.divd.app'],
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: 'select_account' as const } }
        : {},
    rateLimit: { enabled: true, storage: 'database' as const, customRules: { '/sign-in/magic-link': { window: 60, max: 3 } } },
    advanced: {
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      // One sign-in covers www.divd.app and admin.divd.app.
      crossSubDomainCookies: { enabled: new URL(base).hostname.endsWith('divd.app'), domain: 'divd.app' },
    },
    plugins: [
      magicLink({
        expiresIn: 600,
        sendMagicLink: async ({ email, url }) => {
          await sendEmail(env, { to: email, ...magicLinkEmail(url) });
        },
      }),
      stripe({
        stripeClient,
        stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET ?? '',
        createCustomerOnSignUp: false,
        subscription: { enabled: true, plans: [PRO_PLAN] },
      }),
      nextCookies(),
    ],
  } satisfies BetterAuthOptions;
}
