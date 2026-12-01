/** Only same-site paths, so a crafted ?next= can't bounce people to another site. */
export function safeNext(next: unknown, fallback = '/portfolios'): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}
