import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  DAYLIGHT_BG,
  EDITORIAL_EASE,
  FIELD_NOTE_CARDS,
  NAV_MODAL_DATA,
  type NavActionKey,
  type NavModalInfo,
} from './data/studioData';
import ErrorBoundary from './components/ErrorBoundary';
import NavPreviewModal from './components/NavPreviewModal';
import PricesPage from './components/PricesPage';
import WorkPage from './components/WorkPage';
import { type StudioView } from './components/StudioHeader';
import StudioHero from './components/StudioHero';
import {
  computeUnifiedScrollMetrics,
  mapCardIndexToScrollY,
} from './utils/carouselMath';
import { getScrollBehavior, setRootSurfaceBackground } from './utils/scroll';
import { installSmoothScroll, scrollToY } from './utils/smoothScroll';

function readViewFromHash(): StudioView {
  if (typeof window === 'undefined') return 'hero';
  const hash = window.location.hash.toLowerCase();
  if (hash === '#prices') return 'prices';
  if (hash === '#work') return 'work';
  return 'hero';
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

  useEffect(() => installSmoothScroll(), []);

  const scrollToFieldNotes = useCallback(() => {
    const el = document.getElementById('studio-hero');
    if (!el) return;
    const metrics = computeUnifiedScrollMetrics(
      window.innerHeight,
      FIELD_NOTE_CARDS.length
    );
    const targetTop = mapCardIndexToScrollY(
      FIELD_NOTE_CARDS.length - 1,
      el.offsetTop,
      metrics,
      FIELD_NOTE_CARDS.length
    );
    scrollToY(targetTop, getScrollBehavior() === 'smooth');
  }, []);

  // popstate fires for Back/Forward over pushState entries and for hash-only
  // navigations (it precedes hashchange), so it alone covers every case; also
  // listening to hashchange ran this sync twice per navigation.
  useEffect(() => {
    const syncViewFromLocation = () => {
      const nextView = readViewFromHash();
      pendingScrollToCarouselRef.current = false;
      setActiveNavModal(null);
      setRootSurfaceBackground(DAYLIGHT_BG);
      setActiveView(nextView);
      scrollToY(0, false);
    };

    window.addEventListener('popstate', syncViewFromLocation);
    return () => {
      window.removeEventListener('popstate', syncViewFromLocation);
    };
  }, []);

  // Pause all ambient CSS keyframe animations while the browser tab is hidden
  useEffect(() => {
    const syncVisibility = () => {
      document.documentElement.classList.toggle('page-hidden', document.hidden);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      document.documentElement.classList.remove('page-hidden');
    };
  }, []);

  // Keep document title and root surface tone aligned with active view
  useEffect(() => {
    if (activeView === 'prices') {
      setRootSurfaceBackground(DAYLIGHT_BG);
      document.title = 'Prices — Promptworks Studio';
    } else if (activeView === 'work') {
      setRootSurfaceBackground(DAYLIGHT_BG);
      document.title = 'Selected Work — Promptworks Studio';
    } else {
      document.title = baseTitleRef.current;
    }
  }, [activeView]);

  const openPrices = useCallback(() => {
    setActiveNavModal(null);
    pendingScrollToCarouselRef.current = false;
    setRootSurfaceBackground(DAYLIGHT_BG);

    if (activeView === 'prices') {
      scrollToY(0, getScrollBehavior() === 'smooth');
      return;
    }

    if (window.location.hash.toLowerCase() !== '#prices') {
      window.history.pushState(null, '', '#prices');
    }
    setActiveView('prices');
    scrollToY(0, false);
  }, [activeView]);

  const openWork = useCallback(() => {
    setActiveNavModal(null);
    pendingScrollToCarouselRef.current = false;
    setRootSurfaceBackground(DAYLIGHT_BG);

    if (activeView === 'work') {
      scrollToY(0, getScrollBehavior() === 'smooth');
      return;
    }

    if (window.location.hash.toLowerCase() !== '#work') {
      window.history.pushState(null, '', '#work');
    }
    setActiveView('work');
    scrollToY(0, false);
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
          scrollToY(0, getScrollBehavior() === 'smooth');
        }
        return;
      }

      setRootSurfaceBackground(DAYLIGHT_BG);
      if (window.location.hash) {
        window.history.pushState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      }
      setActiveView('hero');
      scrollToY(0, false);
    },
    [activeView, scrollToFieldNotes]
  );

  const handleNavSelect = useCallback(
    (key: NavActionKey) => {
      if (key === 'PRICES') {
        openPrices();
        return;
      }
      if (key === 'WORK') {
        openWork();
        return;
      }
      setActiveNavModal(NAV_MODAL_DATA[key]);
    },
    [openPrices, openWork]
  );

  const handleCloseNavModal = useCallback(() => {
    setActiveNavModal(null);
  }, []);

  const handleNavAction = useCallback(
    (modalInfo: NavModalInfo) => {
      setActiveNavModal(null);
      if (modalInfo.id === 'GALLERY') {
        openHero(true);
      } else if (
        modalInfo.id === 'STUDIO' ||
        modalInfo.id === 'TALENTS' ||
        modalInfo.id === 'SERVICES'
      ) {
        openHero(false);
      }
    },
    [openHero]
  );

  // Trigger deferred scroll to darkroom carousel once AnimatePresence mounts StudioHero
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
        <main className="w-full min-h-dvh bg-daylight">
          {/* Opacity-only view wrapper preserves position: sticky inside StudioHero */}
          <AnimatePresence mode="wait" initial={false}>
            {activeView === 'prices' ? (
              <motion.div
                key="prices-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                className="w-full"
              >
                <PricesPage
                  onBackHome={() => openHero(false)}
                  onNavSelect={handleNavSelect}
                  isModalOpen={Boolean(activeNavModal)}
                />
              </motion.div>
            ) : activeView === 'work' ? (
              <motion.div
                key="work-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                className="w-full"
              >
                <WorkPage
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
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                className="w-full"
              >
                <StudioHero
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
