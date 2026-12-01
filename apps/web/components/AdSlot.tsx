/**
 * Reserved ad space. Renders a quiet, labelled placeholder with a fixed height
 * so pages do not shift when AdSense (or a sponsored post) fills it later.
 * Pages pass `hidden`: signed-in users see fewer slots, Pro sees none.
 */
export function AdSlot({ slot, hidden = false, className = '' }: { slot: string; hidden?: boolean; className?: string }) {
  if (hidden) return null;
  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slot}
      className={`flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-[24px] border-[1.5px] border-dashed border-border px-4 py-5 text-center ${className}`}
    >
      <span className="text-[0.6875rem] font-bold tracking-[0.08em] text-muted uppercase">Advertisement</span>
      <span className="text-sm text-muted">Ad space reserved</span>
    </aside>
  );
}
