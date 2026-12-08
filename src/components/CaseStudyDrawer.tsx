import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type PortfolioProject } from '../data/studioData';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { formatIndexFraction } from '../utils/carouselMath';
import { hasModifierKey } from '../utils/keyboard';

// aria-disabled (not disabled) keeps focus on the button when it reaches an end
const STEP_BUTTON_CLASS =
  'text-[11px] font-medium tracking-[0.04em] uppercase text-ink/70 hover:text-ink transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40 aria-disabled:opacity-35 aria-disabled:cursor-default aria-disabled:hover:text-ink/70';

interface CaseStudyDrawerProps {
  projects: readonly PortfolioProject[];
  selectedProject: PortfolioProject | null;
  failedImages: Record<string, boolean>;
  failedVideos: Record<string, boolean>;
  onImageError: (id: string) => void;
  onVideoError: (id: string) => void;
  onSelectProject: (project: PortfolioProject) => void;
  onClose: () => void;
}

export default function CaseStudyDrawer({
  projects,
  selectedProject,
  failedImages,
  failedVideos,
  onImageError,
  onVideoError,
  onSelectProject,
  onClose,
}: CaseStudyDrawerProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dialogRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useDialogA11y(Boolean(selectedProject), dialogRef, onClose);

  const rawIndex = selectedProject
    ? projects.findIndex((p) => p.id === selectedProject.id)
    : -1;
  const selectedIndex = rawIndex >= 0 ? rawIndex : 0;

  const stepProject = useCallback(
    (delta: -1 | 1) => {
      if (!selectedProject) return;
      const nextIdx = selectedIndex + delta;
      if (nextIdx < 0 || nextIdx >= projects.length) return;
      onSelectProject(projects[nextIdx]);
    },
    [onSelectProject, projects, selectedIndex, selectedProject]
  );

  // Support Left/Right arrow navigation between case-study plates
  useEffect(() => {
    if (!selectedProject) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (hasModifierKey(e)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepProject(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepProject(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject, stepProject]);

  // Respect prefers-reduced-motion for case-study video playback
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (prefersReducedMotion) {
      if (!vid.paused) vid.pause();
    } else if (vid.paused) {
      vid.play().catch(() => {
        // Ignore autoplay restriction errors
      });
    }
  }, [prefersReducedMotion, selectedProject?.id]);

  return (
    <AnimatePresence>
      {selectedProject && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs font-sans flex justify-end"
          onClick={onClose}
        >
          <motion.aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-title"
            tabIndex={-1}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] h-full bg-daylight text-ink p-7 md:p-10 overflow-y-auto flex flex-col justify-between shadow-2xl focus:outline-none"
          >
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-ink/10">
                <span className="text-[10.5px] font-medium tracking-[0.08em] uppercase text-ink/70">
                  Case Study —{' '}
                  {formatIndexFraction(selectedIndex, projects.length)}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[11px] font-medium tracking-[0.06em] uppercase text-ink hover:opacity-55 transition-opacity cursor-pointer whitespace-nowrap px-2 py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="mt-6 rounded-[12px] overflow-hidden aspect-[16/10] bg-[#0a0a0c]">
                {selectedProject.video && !failedVideos[selectedProject.id] ? (
                  <video
                    ref={videoRef}
                    src={selectedProject.video}
                    poster={selectedProject.poster}
                    aria-label={selectedProject.title}
                    preload="metadata"
                    autoPlay={!prefersReducedMotion}
                    controls={prefersReducedMotion}
                    loop
                    muted
                    playsInline
                    onError={() => onVideoError(selectedProject.id)}
                    className="w-full h-full object-cover block"
                  />
                ) : selectedProject.image &&
                  !failedImages[selectedProject.id] ? (
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    decoding="async"
                    onError={() => onImageError(selectedProject.id)}
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{ background: selectedProject.fallbackGradient }}
                  />
                )}
              </div>

              <div className="mt-6">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.04em] text-ink/70">
                  {[
                    selectedProject.client,
                    selectedProject.location,
                    selectedProject.year,
                  ]
                    .filter((part): part is string => Boolean(part))
                    .map((part, i) => (
                      <span key={part} className="contents">
                        {i > 0 && <span aria-hidden="true">·</span>}
                        <span>{part}</span>
                      </span>
                    ))}
                </div>

                <h2
                  id="case-study-title"
                  className="mt-2 text-[28px] font-normal tracking-tight text-ink leading-tight"
                >
                  {selectedProject.title}
                </h2>

                <p className="mt-3 text-[13.5px] leading-[1.6] text-ink/80">
                  {selectedProject.story}
                </p>

                {selectedProject.link && (
                  <a
                    href={selectedProject.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-ink/70 text-ink hover:bg-ink hover:text-daylight text-[11.5px] font-medium tracking-[0.02em] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45 focus-visible:ring-offset-2 focus-visible:ring-offset-daylight"
                  >
                    {selectedProject.link.label}
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>

              <div className="mt-7 pt-5 border-t border-ink/10">
                <div className="text-[10px] font-medium tracking-[0.08em] uppercase text-ink/70 mb-3">
                  {selectedProject.detailsHeading ?? 'Talent & Production Credits'}
                </div>
                <dl className="divide-y divide-ink/10">
                  <div className="py-2.5 flex items-center justify-between gap-4 text-[12px]">
                    <dt className="text-ink/70">Discipline</dt>
                    <dd className="font-medium text-ink text-right">
                      {selectedProject.discipline}
                    </dd>
                  </div>
                  {selectedProject.credits.map((credit) => (
                    <div
                      key={credit.role}
                      className="py-2.5 flex items-center justify-between gap-4 text-[12px]"
                    >
                      <dt className="text-ink/70">{credit.role}</dt>
                      <dd className="font-medium text-ink text-right">
                        {credit.name}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-ink/10 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => stepProject(-1)}
                aria-disabled={selectedIndex <= 0}
                className={STEP_BUTTON_CLASS}
              >
                ← Previous Plate
              </button>
              <button
                type="button"
                onClick={() => stepProject(1)}
                aria-disabled={selectedIndex >= projects.length - 1}
                className={STEP_BUTTON_CLASS}
              >
                Next Plate →
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
