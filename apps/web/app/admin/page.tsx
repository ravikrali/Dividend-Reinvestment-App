import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

// Served at admin.divd.app (see middleware.ts). Sign-in and SuperAdmin checks
// arrive with the auth milestone; until then this page shows no data.
export default function Admin() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">DivD Admin</h1>
      <p className="mt-2 text-sm text-muted">Sign-in and the metrics dashboard are coming in a later milestone.</p>
    </section>
  );
}
