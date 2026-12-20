import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, X } from 'lucide-react';

interface AuditProgressModalProps {
  isOpen: boolean;
  stage: string;
  onCancel: () => void;
}

export function AuditProgressModal({ isOpen, stage, onCancel }: AuditProgressModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-cyan-500/30 shadow-2xl text-center text-slate-900 dark:text-white"
        >
          {/* Close / Cancel Button */}
          <button
            onClick={onCancel}
            aria-label="Cancel audit"
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Spinner & Shield Graphic */}
          <div className="relative mx-auto w-16 h-16 mb-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-cyan-500/10 animate-ping"></div>
            <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-400/40 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shadow-inner">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            Auditing Website
          </h3>

          <p className="text-xs text-cyan-700 dark:text-cyan-300 font-mono min-h-[38px] px-2 flex items-center justify-center">
            {stage || 'Initializing technical scan...'}
          </p>

          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden my-4">
            <motion.div
              className="bg-gradient-to-r from-cyan-500 to-violet-500 h-full rounded-full"
              initial={{ width: '15%' }}
              animate={{ width: ['20%', '55%', '85%', '95%'] }}
              transition={{ duration: 8, ease: 'easeInOut' }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2 px-1">
            <span>Safe SSRF sandbox</span>
            <span>Est. 4–8 seconds</span>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-center">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700/80 transition-colors cursor-pointer"
            >
              Cancel Scan
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
