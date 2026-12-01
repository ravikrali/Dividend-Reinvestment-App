'use client';

import { useState } from 'react';

export function NewPortfolio({ first }: { first: boolean }) {
  const [name, setName] = useState(first ? 'My portfolio' : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/portfolios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, holdings: [], settings: {} }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
    if (res.ok && data.id) location.assign(`/portfolios/${data.id}`);
    else {
      setBusy(false);
      setError(data.error ?? 'Could not create it.');
    }
  }

  return (
    <form onSubmit={create} className="panel max-w-[560px] p-6 sm:p-7">
      <label htmlFor="pf-name" className="block text-sm font-semibold">{first ? 'Start your first portfolio' : 'New portfolio'}</label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          id="pf-name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Roth IRA income"
          className="control min-w-0 flex-1"
        />
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create'}</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </form>
  );
}
