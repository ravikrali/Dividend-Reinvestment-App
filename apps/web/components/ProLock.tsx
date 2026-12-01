/** Stand-in for Pro-only content. Nothing gated is sent to the browser, only this note. */
export function ProLock({ what, signedIn, compact = false }: { what: string; signedIn: boolean; compact?: boolean }) {
  if (compact) {
    return (
      <a href="/pricing#pro" className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent" title={`${what} is part of Pro`}>
        <LockIcon />
        Pro
      </a>
    );
  }
  return (
    <div className="rounded-[18px] bg-accent-soft/60 p-5">
      <p className="flex items-center gap-2 font-bold text-accent">
        <LockIcon />
        {what} is part of Pro
      </p>
      <p className="mt-1.5 text-sm text-muted">
        Pro is $7.99 a month or $69 a year, with up to 10 portfolios and no ads.
      </p>
      <a href={signedIn ? '/pricing#pro' : '/sign-in?next=/pricing%23pro'} className="btn btn-primary btn-sm mt-4">
        {signedIn ? 'See Pro' : 'Sign in to go Pro'}
      </a>
    </div>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
