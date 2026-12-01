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
          className="panel fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm p-6 sm:right-6 sm:left-auto"
        >
          <p className="font-bold">Keep more of every payout</p>
          <p className="mt-1 text-sm text-muted">
            High-yield ETF payouts are mostly taxed as ordinary income. Holding them in a Roth IRA, traditional IRA or
            401(k) avoids tax on that dividend income.
          </p>
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={dismiss} className="btn btn-secondary btn-sm">
              Got it
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
