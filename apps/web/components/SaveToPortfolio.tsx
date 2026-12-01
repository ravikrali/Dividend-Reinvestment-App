'use client';

import { useState } from 'react';
import { money } from '@/lib/format';

type State = { kind: 'idle' | 'busy' } | { kind: 'done'; id: string; name: string } | { kind: 'error'; message: string; upgrade?: boolean };

/** Adds the calculator's fund and amount to the user's first portfolio (made on first save). */
export function SaveToPortfolio({ ticker, amount }: { ticker: string; amount: number }) {
  const [state, setState] = useState<State>({ kind: 'idle' });

  async function save() {
    setState({ kind: 'busy' });
    const res = await fetch('/api/portfolios/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker, amount }),
    }).catch(() => null);
    if (res?.status === 401) {
      location.href = `/sign-in?next=${encodeURIComponent(location.pathname + '#calculator')}`;
      return;
    }
    const data = (await res?.json().catch(() => null)) as { id?: string; name?: string; error?: string; code?: string } | null;
    if (!res?.ok || !data?.id) {
      setState({ kind: 'error', message: data?.error ?? 'Could not save. Try again.', upgrade: data?.code === 'limit' });
      return;
    }
    setState({ kind: 'done', id: data.id, name: data.name ?? 'your portfolio' });
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2" aria-live="polite">
      <button type="button" className="btn btn-secondary btn-sm" onClick={save} disabled={state.kind === 'busy'}>
        {state.kind === 'busy' ? 'Saving…' : `Save ${money(amount)} of ${ticker} to my portfolio`}
      </button>
      {state.kind === 'done' && (
        <p className="text-sm text-muted">
          Saved to <a className="font-semibold text-accent underline underline-offset-4" href={`/portfolios/${state.id}`}>{state.name}</a>.
        </p>
      )}
      {state.kind === 'error' && (
        <p className="text-sm text-danger">
          {state.message}{' '}
          {state.upgrade && <a className="font-semibold underline underline-offset-4" href="/pricing">See Pro</a>}
        </p>
      )}
    </div>
  );
}
