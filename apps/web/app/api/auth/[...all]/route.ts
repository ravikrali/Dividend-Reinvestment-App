import { getAuth } from '@/lib/auth';

// All Better Auth endpoints: magic links, Google, sessions, Stripe checkout and webhook (/api/auth/stripe/webhook).
const handle = async (req: Request) => (await getAuth()).handler(req);
export { handle as GET, handle as POST };
