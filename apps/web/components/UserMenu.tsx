'use client';

import { authClient } from '@/lib/auth-client';

/** Header sign-in state. Client-side so pages without user data can stay cached. */
export function UserMenu() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <span className="inline-block h-9 w-[76px]" aria-hidden />;
  if (!data) {
    return (
      <a href="/sign-in" className="btn btn-secondary btn-sm ml-1">Sign in</a>
    );
  }
  const initial = (data.user.name || data.user.email).trim().charAt(0).toUpperCase();
  return (
    <>
      <a href="/portfolios" className="rounded-full px-3 py-2 text-muted transition-colors hover:text-text">Portfolios</a>
      <a
        href="/account"
        className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-navy text-sm font-bold text-white dark:text-[var(--bg)]"
        aria-label="Your account"
        title={data.user.email}
      >
        {initial}
      </a>
    </>
  );
}
