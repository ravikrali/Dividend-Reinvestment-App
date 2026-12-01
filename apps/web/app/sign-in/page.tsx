import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/SignInForm';
import { getViewer } from '@/lib/auth';
import { getEnv } from '@/lib/env';
import { safeNext } from '@/lib/safe-next';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const [viewer, env] = await Promise.all([getViewer(), getEnv()]);
  if (viewer.user) redirect(next);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-[440px]">
        <h1 className="text-[2.25rem] leading-tight">Sign in to <span className="box">save</span> your plan</h1>
        <p className="mt-4 text-muted">
          A free account keeps 1 portfolio and shows fewer ads. No password: we email you a link, or use Google.
        </p>
        <div className="panel mt-8 p-6 sm:p-8">
          <SignInForm next={next} google={Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)} error={sp.error} />
        </div>
        <p className="mt-5 text-sm text-muted">
          By signing in you agree that DivD is an estimate tool for US investors and not investment advice.
        </p>
      </div>
    </section>
  );
}
