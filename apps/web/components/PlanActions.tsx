'use client';

import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

type Interval = 'month' | 'year';

/** Starts Stripe Checkout for Pro. Signed-out visitors go to sign-in first and come back here. */
export function UpgradeButton({ signedIn, className = '' }: { signedIn: boolean; className?: string }) {
  const [interval, setInterval] = useState<Interval>('year');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    if (!signedIn) {
      location.href = `/sign-in?next=${encodeURIComponent('/pricing#pro')}`;
      return;
    }
    setBusy(true);
    setError('');
    const { error } = await authClient.subscription.upgrade({
      plan: 'pro',
      annual: interval === 'year',
      successUrl: '/account?upgraded=1',
      cancelUrl: '/pricing',
    });
    // On success the browser is already on its way to Stripe.
    if (error) {
      setBusy(false);
      setError(error.message || 'Checkout is not available right now. Please try again later.');
    }
  }

  return (
    <div className={className}>
      <div role="radiogroup" aria-label="Billing" className="seg seg-sm w-full">
        {(['month', 'year'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={interval === v} onClick={() => setInterval(v)}>
            {v === 'month' ? '$7.99 a month' : '$69 a year'}
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary mt-3 w-full" onClick={go} disabled={busy}>
        {busy ? 'Opening checkout…' : signedIn ? 'Go Pro' : 'Sign in to go Pro'}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

/** Stripe's billing portal: change card, switch monthly/yearly, cancel, invoices. */
export function ManageBillingButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const { error } = await authClient.subscription.billingPortal({ returnUrl: '/account' });
          if (error) {
            setBusy(false);
            setError(error.message || 'Could not open billing.');
          }
        }}
      >
        {busy ? 'Opening…' : 'Manage billing'}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </>
  );
}

export function SignOutButton() {
  return (
    <button
      type="button"
      className="btn btn-quiet"
      onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => location.assign('/') } })}
    >
      Sign out
    </button>
  );
}
