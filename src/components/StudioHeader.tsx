import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  NAV_LINKS,
  type NavActionKey,
} from '../data/studioData';
import { useDialogA11y } from '../hooks/useDialogA11y';
import PrismaticContactButton from './PrismaticContactButton';

export type StudioView = 'hero' | 'prices';

// Matches Tailwind's `md` breakpoint (48rem), where the mobile overlay is hidden
const DESKTOP_MEDIA_QUERY = '(min-width: 48rem)';

interface StudioHeaderProps {
  headerRef?: RefObject<HTMLElement | null>;
  activeView: StudioView;
  onHomeClick: () => void;
  onNavSelect: (key: NavActionKey) => void;
  onMobileMenuChange?: (open: boolean) => void;
  paused?: boolean;
}

export default function StudioHeader({
  headerRef,
  activeView,
  onHomeClick,
  onNavSelect,
  onMobileMenuChange,
  paused = false,
}: StudioHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDivElement | null>(null);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    onMobileMenuChange?.(mobileMenuOpen);
  }, [mobileMenuOpen, onMobileMenuChange]);

  useEffect(() => {
    return () => {
      onMobileMenuChange?.(false);
    };
  }, [onMobileMenuChange]);

  // The overlay is md:hidden, so a resize into the desktop layout would leave an
  // invisible dialog holding the focus trap and scroll lock. Close it instead.
  // (It can only be opened below md, where its toggle button is visible.)
  useEffect(() => {
    if (!mobileMenuOpen || !window.matchMedia) return;
    const desktopQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    desktopQuery.addEventListener('change', handleChange);
    return () => desktopQuery.removeEventListener('change', handleChange);
  }, [mobileMenuOpen]);

  useDialogA11y(mobileMenuOpen, mobileDialogRef, closeMobileMenu);

  const handleMobileNavSelect = (key: NavActionKey) => {
    setMobileMenuOpen(false);
    onNavSelect(key);
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`px-5 md:px-10 lg:px-[64px] py-3.5 md:py-4 flex items-center justify-between gap-4 md:gap-8 relative z-30 ${
          paused || mobileMenuOpen ? 'chrome-paused' : ''
        }`}
      >
        <div className="flex items-center gap-3.5 sm:gap-4 md:gap-5 md:-translate-y-[2px] font-mono text-[11px] font-light tracking-[0.05em] text-ink shrink-0">
          <PrismaticContactButton onClick={() => onNavSelect('CONTACT')} />
          <button
            type="button"
            aria-current={activeView === 'prices' ? 'page' : undefined}
            onClick={() => onNavSelect('PRICES')}
            className={`relative min-h-[40px] px-1.5 -mx-1.5 inline-flex items-center lg:text-[11.5px] tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40 ${
              activeView === 'prices' ? 'opacity-100' : 'hover:opacity-50'
            }`}
          >
            <span className="relative">
              PRICES
              {activeView === 'prices' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[4px] h-[1px] bg-ink"
                />
              )}
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 md:-translate-y-[2px] items-center gap-5 lg:gap-[48px] font-mono text-[11px] lg:text-[11.5px] font-light tracking-[0.06em] text-ink"
        >
          {NAV_LINKS.filter((link) => link !== 'PRICES').map((link) => (
            <button
              key={link}
              type="button"
              onClick={() => onNavSelect(link)}
              className="relative min-h-[40px] px-1.5 -mx-1.5 inline-flex items-center uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
            >
              {link}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-studio-nav"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden min-h-[40px] px-1.5 -mx-1.5 inline-flex items-center font-mono text-[11px] font-light tracking-[0.05em] text-ink uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
          >
            {mobileMenuOpen ? 'CLOSE' : 'MENU'}
          </button>
          <a
            href="#studio-hero"
            aria-label="Promptworks Studio Home"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onHomeClick();
            }}
            className="min-h-[40px] px-1.5 -mr-1.5 inline-flex items-center font-sans text-[19px] md:text-[21px] font-light tracking-[0.06em] text-ink whitespace-nowrap shrink-0 leading-none md:-translate-y-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
          >
            PW
          </a>
        </div>
      </header>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={closeMobileMenu}
                className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs md:hidden font-sans flex justify-end"
              >
                <motion.div
                  id="mobile-studio-nav"
                  ref={mobileDialogRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Mobile Navigation"
                  tabIndex={-1}
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[300px] h-full bg-daylight text-ink px-6 py-4 flex flex-col justify-between shadow-2xl border-l border-ink/15 focus:outline-none"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-ink/10">
                      <span className="font-sans text-[19px] font-light tracking-[0.06em] leading-none">
                        PW
                      </span>
                      <button
                        type="button"
                        onClick={closeMobileMenu}
                        className="min-h-[44px] px-2 -mr-2 inline-flex items-center font-mono text-[11px] font-light tracking-[0.06em] uppercase text-ink/75 hover:text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                      >
                        Close
                      </button>
                    </div>

                    <nav
                      aria-label="Mobile Primary Navigation"
                      className="mt-5 flex flex-col divide-y divide-ink/10"
                    >
                      {NAV_LINKS.map((link, idx) => {
                        const isCurrent =
                          activeView === 'prices' && link === 'PRICES';
                        return (
                          <button
                            key={link}
                            type="button"
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={() => handleMobileNavSelect(link)}
                            className="min-h-[48px] py-3.5 flex items-center justify-between text-left uppercase cursor-pointer transition-opacity hover:opacity-55 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                          >
                            <span className="font-mono text-[11px] font-light tracking-[0.08em] text-ink/70 tabular-nums">
                              0{idx + 1}
                            </span>
                            <span
                              className={`text-[15px] tracking-[0.06em] ${
                                isCurrent
                                  ? 'font-normal underline underline-offset-4'
                                  : 'font-light'
                              }`}
                            >
                              {link}
                            </span>
                          </button>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="pt-3 border-t border-ink/10 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-light uppercase tracking-[0.06em] text-ink/70">
                      Inquiries
                    </span>
                    <button
                      type="button"
                      onClick={() => handleMobileNavSelect('CONTACT')}
                      className="min-h-[44px] px-2 -mr-2 inline-flex items-center font-mono text-[11px] font-light uppercase tracking-[0.06em] text-ink underline underline-offset-4 cursor-pointer hover:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                    >
                      Contact Desk
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
