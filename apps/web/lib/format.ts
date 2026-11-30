const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money = (n: number) => (n === 0 || Math.abs(n) >= 1000 ? usd0.format(n) : usd2.format(n));
// Hand-rolled so server (Node ICU) and browser render identical text.
export const moneyCompact = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const fmt = (v: number, u: string) => `${sign}$${Number(v.toFixed(1))}${u}`;
  if (a >= 1e9) return fmt(a / 1e9, 'B');
  if (a >= 1e6) return fmt(a / 1e6, 'M');
  if (a >= 1e3) return fmt(a / 1e3, 'K');
  return `${sign}$${Math.round(a)}`;
};
export const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;
export const num = (n: number, d = 2) => n.toLocaleString('en-US', { maximumFractionDigits: d });
