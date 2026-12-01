import type { Risk } from '@/lib/risk';

/** Ten-step meter. Steps fill in rust; the number is the label, so color is never the only cue. */
export function RiskMeter({ risk, size = 'md' }: { risk: Risk; size?: 'sm' | 'md' }) {
  const h = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2.5 w-3';
  return (
    <span className="inline-flex items-center gap-2" title={`Risk ${risk.score} of 10, ${risk.band.toLowerCase()}`}>
      <span aria-hidden className="inline-flex gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`${h} rounded-full ${i < risk.score ? 'bg-accent' : 'bg-accent-soft'}`} />
        ))}
      </span>
      <span className="font-bold tabular">
        {risk.score}
        <span className="sr-only"> of 10, {risk.band.toLowerCase()} risk</span>
      </span>
    </span>
  );
}
