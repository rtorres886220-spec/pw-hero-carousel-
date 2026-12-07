import React, { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { type NavModalInfo } from '../data/avisionPortfolio';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface NavPreviewModalProps {
  modalInfo: NavModalInfo | null;
  onClose: () => void;
  onAction: (modalInfo: NavModalInfo) => void;
}

export default function NavPreviewModal({
  modalInfo,
  onClose,
  onAction,
}: NavPreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(Boolean(modalInfo), dialogRef, onClose);

  return (
    <AnimatePresence>
      {modalInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-[#111111]/40 backdrop-blur-xs flex items-center justify-center p-6"
          onClick={onClose}
          style={{
            fontFamily:
              "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="nav-modal-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] bg-[#EDE6DB] text-[#111111] p-7 md:p-9 rounded-[16px] shadow-2xl border border-[#111111]/10"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#111111]/10">
              <span className="text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#111111]/60">
                {modalInfo.label}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-medium tracking-[0.05em] uppercase text-[#111111]/75 hover:text-[#111111] cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
            </div>

            <h2
              id="nav-modal-title"
              className="mt-5 text-[22px] font-normal leading-[1.25] tracking-tight text-[#111111]"
            >
              {modalInfo.headline}
            </h2>

            <p className="mt-3 text-[13px] leading-[1.6] text-[#111111]/75">
              {modalInfo.description}
            </p>

            <dl className="mt-6 divide-y divide-[#111111]/10 border-t border-b border-[#111111]/10">
              {modalInfo.highlights.map((item) => (
                <div
                  key={item.label}
                  className="py-2.5 flex items-center justify-between text-[12px] gap-4"
                >
                  <dt className="text-[#111111]/55 uppercase tracking-[0.04em] text-[10.5px]">
                    {item.label}
                  </dt>
                  <dd className="font-medium text-[#111111] text-right">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => onAction(modalInfo)}
                className="px-5 py-2 rounded-full bg-[#111111] hover:bg-[#111111]/85 text-[#F3F3F2] text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {modalInfo.actionLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
