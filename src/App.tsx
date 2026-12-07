import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  NAV_MODAL_DATA,
  type NavModalInfo,
} from './data/avisionPortfolio';
import AvisionHero from './components/AvisionHero';
import ErrorBoundary from './components/ErrorBoundary';
import NavPreviewModal from './components/NavPreviewModal';
import PricesPage from './components/PricesPage';
import { type StudioView } from './components/StudioHeader';
import { getScrollBehavior } from './utils/scroll';

const DAYLIGHT_BG = '#ede6db';
const VIEW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function readViewFromHash(): StudioView {
  if (typeof window === 'undefined') return 'hero';
  return window.location.hash.toLowerCase() === '#prices' ? 'prices' : 'hero';
}

function setRootDaylightBackground() {
  if (typeof document === 'undefined') return;
  document.documentElement.style.backgroundColor = DAYLIGHT_BG;
  document.body.style.backgroundColor = DAYLIGHT_BG;
}

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>(readViewFromHash);
  const [activeNavModal, setActiveNavModal] = useState<NavModalInfo | null>(
    null
  );
  const pendingScrollToCarouselRef = useRef<boolean>(false);
  const baseTitleRef = useRef<string>(
    typeof document !== 'undefined' && document.title
      ? document.title
      : 'Promptworks Studio'
  );

  const scrollToFieldNotes = useCallback(() => {
    const el = document.getElementById('avision-hero');
    if (!el) return;
    const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(el.offsetTop + maxScroll),
      behavior: getScrollBehavior(),
    });
  }, []);

  // Sync browser Back/Forward hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const nextView = readViewFromHash();
      setActiveNavModal(null);
      setRootDaylightBackground();
      setActiveView(nextView);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Keep page title and root surface tone in sync with active view
  useEffect(() => {
    if (activeView === 'prices') {
      setRootDaylightBackground();
      document.title = 'Prices — Promptworks Studio';
    } else {
      document.title = baseTitleRef.current;
    }
  }, [activeView]);

  const openPrices = useCallback(() => {
    setActiveNavModal(null);
    pendingScrollToCarouselRef.current = false;
    setRootDaylightBackground();

    if (activeView === 'prices') {
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      return;
    }

    if (window.location.hash.toLowerCase() !== '#prices') {
      window.history.pushState(null, '', '#prices');
    }
    setActiveView('prices');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView]);

  const openHero = useCallback(
    (scrollToCarouselAfter = false) => {
      setActiveNavModal(null);
      pendingScrollToCarouselRef.current = scrollToCarouselAfter;

      if (activeView === 'hero') {
        if (scrollToCarouselAfter) {
          pendingScrollToCarouselRef.current = false;
          scrollToFieldNotes();
        } else {
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        }
        return;
      }

      setRootDaylightBackground();
      if (window.location.hash) {
        window.history.pushState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      }
      setActiveView('hero');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeView, scrollToFieldNotes]
  );

  const handleNavSelect = useCallback(
    (key: string) => {
      if (key === 'PRICES') {
        openPrices();
        return;
      }
      const modalInfo = NAV_MODAL_DATA[key];
      if (modalInfo) {
        setActiveNavModal(modalInfo);
      }
    },
    [openPrices]
  );

  const handleCloseNavModal = useCallback(() => {
    setActiveNavModal(null);
  }, []);

  const handleNavAction = useCallback(
    (modalInfo: NavModalInfo) => {
      setActiveNavModal(null);
      if (modalInfo.id === 'GALLERY') {
        openHero(true);
      }
    },
    [openHero]
  );

  // Trigger deferred scroll to darkroom carousel once AnimatePresence mounts AvisionHero
  const handleHeroContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || !pendingScrollToCarouselRef.current) return;
      pendingScrollToCarouselRef.current = false;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          scrollToFieldNotes();
        });
      });
    },
    [scrollToFieldNotes]
  );

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <main className="w-full min-h-dvh bg-[#EDE6DB]">
          {/* Opacity-only view wrapper preserves position: sticky inside AvisionHero */}
          <AnimatePresence mode="wait" initial={false}>
            {activeView === 'prices' ? (
              <motion.div
                key="prices-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: VIEW_EASE }}
                className="w-full"
              >
                <PricesPage
                  onBackHome={() => openHero(false)}
                  onNavSelect={handleNavSelect}
                  isModalOpen={Boolean(activeNavModal)}
                />
              </motion.div>
            ) : (
              <motion.div
                key="hero-view"
                ref={handleHeroContainerRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: VIEW_EASE }}
                className="w-full"
              >
                <AvisionHero
                  onNavSelect={handleNavSelect}
                  externalModalOpen={Boolean(activeNavModal)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <NavPreviewModal
            modalInfo={activeNavModal}
            onClose={handleCloseNavModal}
            onAction={handleNavAction}
          />
        </main>
      </MotionConfig>
    </ErrorBoundary>
  );
}
