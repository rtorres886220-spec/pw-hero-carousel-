import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
} from 'framer-motion';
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
import { type StudioView } from './components/StudioHeader';
import StudioHero from './components/StudioHero';
import {
  computeUnifiedScrollMetrics,
  mapCardIndexToScrollY,
} from './utils/carouselMath';
import { useSunScroll } from './hooks/useSunScroll';
import { getScrollBehavior, setRootSurfaceBackground } from './utils/scroll';
import {
  getScrollY,
  installSmoothScroll,
  scrollToY,
} from './utils/smoothScroll';

/** Stores the current scroll position on the current history entry. */
function rememberScrollPosition(): void {
  const state = window.history.state;
  const base = state && typeof state === 'object' ? state : {};
  window.history.replaceState({ ...base, scrollY: getScrollY() }, '');
}

function readSavedScrollY(state: unknown): number {
  if (state && typeof state === 'object' && 'scrollY' in state) {
    const y = (state as { scrollY: unknown }).scrollY;
    if (typeof y === 'number' && Number.isFinite(y)) return y;
  }
  return 0;
}

function readViewFromHash(): StudioView {
  if (typeof window === 'undefined') return 'hero';
  return window.location.hash.toLowerCase() === '#prices' ? 'prices' : 'hero';
}

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>(readViewFromHash);
  const [activeNavModal, setActiveNavModal] = useState<NavModalInfo | null>(
    null
  );
  const pendingScrollToCarouselRef = useRef<boolean>(false);
  // Scroll position to restore once a view swapped in by Back/Forward mounts
  const pendingRestoreYRef = useRef<number | null>(null);
  const activeViewRef = useRef<StudioView>(activeView);
  useEffect(() => {
    activeViewRef.current = activeView;
  }, [activeView]);
  const baseTitleRef = useRef<string>(
    typeof document !== 'undefined' && document.title
      ? document.title
      : 'Promptworks Studio'
  );

  useEffect(() => installSmoothScroll(), []);
  useSunScroll(activeView);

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
  // Back/Forward returns to the scroll position saved on that history entry.
  useEffect(() => {
    const syncViewFromLocation = (e: PopStateEvent) => {
      const nextView = readViewFromHash();
      const savedY = readSavedScrollY(e.state);
      pendingScrollToCarouselRef.current = false;
      setActiveNavModal(null);
      setRootSurfaceBackground(DAYLIGHT_BG);
      if (nextView === activeViewRef.current) {
        pendingRestoreYRef.current = null;
        scrollToY(savedY, false);
        return;
      }
      pendingRestoreYRef.current = savedY > 0 ? savedY : null;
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
      rememberScrollPosition();
      window.history.pushState(null, '', '#prices');
    }
    setActiveView('prices');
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
        rememberScrollPosition();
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
      setActiveNavModal(NAV_MODAL_DATA[key]);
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
      } else if (modalInfo.id === 'SERVICES') {
        openPrices();
      } else if (modalInfo.id === 'STUDIO' || modalInfo.id === 'TALENTS') {
        openHero(false);
      }
    },
    [openHero, openPrices]
  );

  // Once a view swapped in by Back/Forward mounts (and has measured its
  // height), return to the scroll position saved on that history entry.
  const restorePendingScroll = useCallback((): boolean => {
    const y = pendingRestoreYRef.current;
    if (y === null) return false;
    pendingRestoreYRef.current = null;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        scrollToY(y, false);
      });
    });
    return true;
  }, []);

  const handlePricesContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) restorePendingScroll();
    },
    [restorePendingScroll]
  );

  // Trigger deferred scroll to darkroom carousel once AnimatePresence mounts StudioHero
  const handleHeroContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      if (restorePendingScroll()) return;
      if (!pendingScrollToCarouselRef.current) return;
      pendingScrollToCarouselRef.current = false;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          scrollToFieldNotes();
        });
      });
    },
    [restorePendingScroll, scrollToFieldNotes]
  );

  return (
    <ErrorBoundary>
      {/* LazyMotion + m loads only the animation features this site uses */}
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <main className="w-full min-h-dvh bg-daylight">
            {/* Opacity-only view wrapper preserves position: sticky inside StudioHero */}
            <AnimatePresence mode="wait" initial={false}>
              {activeView === 'prices' ? (
                <m.div
                  key="prices-view"
                  ref={handlePricesContainerRef}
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
                </m.div>
              ) : (
                <m.div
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
                </m.div>
              )}
            </AnimatePresence>

            <NavPreviewModal
              modalInfo={activeNavModal}
              onClose={handleCloseNavModal}
              onAction={handleNavAction}
            />
          </main>
        </MotionConfig>
      </LazyMotion>
    </ErrorBoundary>
  );
}
