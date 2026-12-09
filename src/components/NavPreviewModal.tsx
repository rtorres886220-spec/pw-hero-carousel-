import { useRef } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { EDITORIAL_EASE, type NavModalInfo } from '../data/studioData';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { PrismaticActionButton } from './PrismaticContactButton';
import ContactForm from './ContactForm';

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
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs font-sans flex items-center justify-center p-6"
          onClick={onClose}
        >
          <m.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="nav-modal-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain bg-daylight text-ink p-7 md:p-9 rounded-none shadow-2xl border border-ink/15 focus:outline-none"
          >
            <div className="flex items-center justify-between pb-3 border-b border-ink/12">
              <span className="font-mono text-[11px] font-light tracking-[0.06em] uppercase text-ink/75">
                {modalInfo.label}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-2 -mr-2 inline-flex items-center font-mono text-[11px] font-light tracking-[0.05em] uppercase text-ink/75 hover:text-ink cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
              >
                Close
              </button>
            </div>

            <h2
              id="nav-modal-title"
              className="mt-5 font-display display-hero-axis text-[23px] leading-[1.25] tracking-[-0.025em] text-ink text-balance"
            >
              {modalInfo.headline}
            </h2>

            <p className="mt-3 text-[14px] font-light leading-[1.6] text-ink/85">
              {modalInfo.description}
            </p>

            <dl className="mt-6 divide-y divide-ink/10 border-t border-b border-ink/10">
              {modalInfo.highlights.map((item) => (
                <div
                  key={item.label}
                  className="py-2.5 flex items-center justify-between text-[12.5px] gap-4"
                >
                  <dt className="font-mono text-ink/70 font-light uppercase tracking-[0.04em] text-[10.5px]">
                    {item.label}
                  </dt>
                  <dd className="font-light text-ink text-right">
                    {item.href ? (
                      <a
                        href={item.href}
                        className="inline-flex items-center min-h-[36px] underline underline-offset-4 decoration-ink/30 hover:decoration-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                      >
                        {item.value}
                      </a>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {modalInfo.id === 'CONTACT' ? (
              <ContactForm onClose={onClose} />
            ) : (
              <div className="mt-7 flex justify-end">
                <PrismaticActionButton
                  label={modalInfo.actionLabel}
                  onClick={() => onAction(modalInfo)}
                />
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
