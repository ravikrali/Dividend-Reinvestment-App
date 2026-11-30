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
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-2xl border border-warn/40 bg-surface/95 p-4 shadow-2xl backdrop-blur sm:right-6 sm:left-auto"
        >
          <p className="text-sm font-medium">Keep more of every payout</p>
          <p className="mt-1 text-sm text-muted">
            High-yield ETF payouts are mostly taxed as ordinary income. Holding them in a Roth IRA, traditional IRA or
            401(k) avoids tax on that dividend income.
          </p>
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={dismiss} className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-surface-2 hover:text-text">
              Got it
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
