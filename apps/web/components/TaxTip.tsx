'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const KEY = 'divd-taxtip-dismissed';

/** Gentle, dismissible tip. Shown once the user picks a taxable account. */
export function TaxTip({ show }: { show: boolean }) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {}
  };

  return (
    <AnimatePresence>
      {show && !dismissed && (
        <motion.aside
          role="status"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm rounded-lg border border-border bg-surface p-5 shadow-[0_8px_24px_rgb(0_0_0/0.08)] sm:right-6 sm:left-auto"
        >
          <p className="font-medium">Keep more of every payout</p>
          <p className="mt-1 text-sm text-muted">
            High-yield ETF payouts are mostly taxed as ordinary income. Holding them in a Roth IRA, traditional IRA or
            401(k) avoids tax on that dividend income.
          </p>
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={dismiss} className="rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:border-text">
              Got it
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
