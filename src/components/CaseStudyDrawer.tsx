import { memo, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { SHOWCASE_PAGES } from '../data/showcasePages';
import {
  DAYLIGHT_BG,
  EDITORIAL_EASE,
  type PortfolioProject,
} from '../data/studioData';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { formatIndexFraction } from '../utils/carouselMath';
import { hasModifierKey } from '../utils/keyboard';
import { setOverlaySurface } from '../utils/scroll';
import { PrismaticActionLink } from './PrismaticContactButton';
import ShowcaseSheet from './caseStudy/ShowcaseSheet';
import PromptWorksSignature from './PromptWorksSignature';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

// aria-disabled (not disabled) keeps focus on the button when it reaches an end
const STEP_BUTTON_CLASS =
  'min-h-[40px] px-2 -mx-2 inline-flex items-center font-sans text-[11px] font-light tracking-[0.05em] uppercase text-ink/80 hover:text-ink transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40 aria-disabled:opacity-35 aria-disabled:cursor-default aria-disabled:hover:text-ink/80';

interface CaseStudyDrawerProps {
  projects: readonly PortfolioProject[];
  selectedProject: PortfolioProject | null;
  failedImages: Record<string, boolean>;
  onImageError: (id: string) => void;
  onSelectProject: (project: PortfolioProject) => void;
  onClose: () => void;
}

function CaseStudyDrawer({
  projects,
  selectedProject,
  failedImages,
  onImageError,
  onSelectProject,
  onClose,
}: CaseStudyDrawerProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const isOpen = Boolean(selectedProject);
  useDialogA11y(isOpen, dialogRef, onClose);

  // The drawer is daylight even when it opens over the darkroom.
  useEffect(() => {
    if (!isOpen) return;
    setOverlaySurface(DAYLIGHT_BG);
    return () => setOverlaySurface(null);
  }, [isOpen]);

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
      // Typing in a case-study field must move the caret, not the plate.
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return;
      }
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

  // A new plate opens at its top, not wherever the last case study was scrolled to.
  const selectedId = selectedProject?.id;
  useEffect(() => {
    if (selectedId) dialogRef.current?.scrollTo({ top: 0 });
  }, [selectedId]);

  if (typeof document === 'undefined') {
    return null;
  }

  const metaParts = selectedProject
    ? [
        selectedProject.client,
        selectedProject.location,
        selectedProject.year,
      ].filter((part): part is string => Boolean(part))
    : [];

  const showcase = selectedProject
    ? SHOWCASE_PAGES[selectedProject.id]
    : undefined;

  const storyBlock = selectedProject && (
    <div>
      <p className="text-[15px] md:text-[16px] font-light leading-[1.65] text-ink/85 max-w-[46ch]">
        {selectedProject.story}
      </p>

      {selectedProject.link && (
        <div className="mt-6">
          <PrismaticActionLink
            href={selectedProject.link.href}
            label={selectedProject.link.label}
          />
        </div>
      )}
    </div>
  );

  const creditsBlock = selectedProject && (
    <div>
      <div className="font-sans text-[11px] font-light tracking-[0.07em] uppercase text-ink/75 mb-3">
        {selectedProject.detailsHeading ?? 'Project Credits'}
      </div>
      <dl className="divide-y divide-ink/10 border-t border-ink/10">
        <div className="py-2.5 flex items-center justify-between gap-4 text-[12.5px]">
          <dt className="font-sans text-ink/70 font-light uppercase tracking-[0.04em] text-[10.5px]">
            Discipline
          </dt>
          <dd className="font-light text-ink text-right">
            {selectedProject.discipline}
          </dd>
        </div>
        {selectedProject.credits.map((credit) => (
          <div
            key={credit.role}
            className="py-2.5 flex items-center justify-between gap-4 text-[12.5px]"
          >
            <dt className="font-sans text-ink/70 font-light uppercase tracking-[0.04em] text-[10.5px]">
              {credit.role}
            </dt>
            <dd className="font-light text-ink text-right">{credit.name}</dd>
          </div>
        ))}
      </dl>
    </div>
  );

  return createPortal(
    <AnimatePresence>
      {selectedProject && (
        <m.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0.14 : 0.28,
            ease: EDITORIAL_EASE,
          }}
          className="fixed inset-0 z-50 bg-daylight text-ink font-sans overflow-y-auto overscroll-contain focus:outline-none"
        >
          {/* Fixed Sunlit Cotton-Paper Backdrop */}
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
          >
            <SunlitStudioBackdrop />
          </div>

          <div className="relative z-10 min-h-dvh w-full px-5 md:px-10 lg:px-[64px] py-3 flex flex-col justify-between gap-6 md:gap-8">
            {/* Single-Row Top Bar: the studio's name sits on the right, as in the site header */}
            {/* Under 360px wide the key hint goes and the gaps close up, so the
                three items fit (no Esc key on those phones anyway). */}
            <header className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-4 max-[359px]:gap-2 md:gap-8">
              <button
                type="button"
                onClick={onClose}
                className="justify-self-start min-h-[40px] px-2 -ml-2 inline-flex items-center font-sans text-[11px] font-light tracking-[0.05em] uppercase text-ink hover:opacity-55 transition-opacity cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
              >
                Close<span className="max-[359px]:hidden">&nbsp;[ESC]</span>
              </button>

              <span className="font-sans text-[11px] font-light tracking-[0.06em] uppercase text-ink/75 tabular-nums whitespace-nowrap">
                Case Study —{' '}
                {formatIndexFraction(selectedIndex, projects.length)}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Back to Showcase"
                className="justify-self-end min-h-[40px] px-2 -mr-2 inline-flex items-center text-ink whitespace-nowrap shrink-0 leading-none cursor-pointer hover:opacity-65 transition-opacity focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
              >
                <PromptWorksSignature className="h-[24px] md:h-[28px] w-auto" />
              </button>
            </header>

            {/* Asymmetric Hero-Matched Display Header & Showcase Grid */}
            <div className="w-full flex-1 flex flex-col justify-center gap-7 md:gap-9">
              <m.div
                key={`header-${selectedProject.id}`}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
                className="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-5"
              >
                <h2
                  id="case-study-title"
                  className="display-hero-mona text-[clamp(2.25rem,4.8vw,4.75rem)] leading-[0.92] tracking-[-0.04em] -ml-[0.03em] text-ink select-none text-balance"
                >
                  {selectedProject.title}
                </h2>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <p className="max-w-[300px] font-sans text-[11px] leading-[1.45] font-light tracking-[0.02em] uppercase text-ink sm:text-right">
                    {selectedProject.discipline}
                  </p>
                  {metaParts.length > 0 && (
                    <p className="max-w-[300px] font-sans text-[10.5px] leading-[1.4] font-light tracking-[0.03em] uppercase text-ink/75 sm:text-right">
                      {metaParts.join(' · ')}
                    </p>
                  )}
                </div>
              </m.div>

              <m.div
                key={`content-${selectedProject.id}`}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.38,
                  delay: prefersReducedMotion ? 0 : 0.04,
                  ease: EDITORIAL_EASE,
                }}
                className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border-t border-b border-ink/15"
              >
                {showcase ? (
                  <>
                    {/* Story and the way out to the live page, credits beside */}
                    <div className="lg:col-span-7 py-6 lg:py-8 lg:pr-10">
                      {storyBlock}
                    </div>
                    <div className="lg:col-span-5 py-6 lg:py-8 lg:pl-10 border-t lg:border-t-0 lg:border-l border-ink/15 flex flex-col justify-end">
                      {creditsBlock}
                    </div>
                  </>
                ) : (
                  <>
                    {/* Left Column: Sharp Architectural 16:9 Media Stage */}
                    <div className="lg:col-span-7 py-6 lg:py-8 lg:pr-10 flex items-center">
                      <div className="w-full aspect-[16/9] rounded-none overflow-hidden bg-[#0a0a0c]">
                        {selectedProject.image &&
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
                            style={{
                              background: selectedProject.fallbackGradient,
                            }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Right Column: Editorial Story, Prismatic CTA & Hairline Credits */}
                    <div className="lg:col-span-5 py-6 lg:py-8 lg:pl-10 border-t lg:border-t-0 lg:border-l border-ink/15 flex flex-col justify-between gap-8">
                      {storyBlock}
                      {creditsBlock}
                    </div>
                  </>
                )}
              </m.div>

              {/* The project's own page, top to bottom */}
              {showcase && (
                <m.div
                  key={`sheet-${selectedProject.id}`}
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: prefersReducedMotion ? 0 : 0.08,
                    ease: EDITORIAL_EASE,
                  }}
                  className="w-full"
                >
                  <ShowcaseSheet
                    page={showcase}
                    title={selectedProject.title}
                  />
                </m.div>
              )}
            </div>

            {/* Bottom Plate Stepping Footer */}
            <footer className="w-full flex items-center justify-between gap-4 pt-1 pb-1">
              <button
                type="button"
                onClick={() => stepProject(-1)}
                aria-disabled={selectedIndex <= 0}
                className={STEP_BUTTON_CLASS}
              >
                ← Previous Plate
              </button>

              <span className="hidden sm:inline font-sans text-[10.5px] font-light tracking-[0.06em] uppercase text-ink/65 tabular-nums whitespace-nowrap">
                {selectedProject.tag}
              </span>

              <button
                type="button"
                onClick={() => stepProject(1)}
                aria-disabled={selectedIndex >= projects.length - 1}
                className={STEP_BUTTON_CLASS}
              >
                Next Plate →
              </button>
            </footer>
          </div>

        </m.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

// Props are stable, so the hero's own re-renders (header tone) skip this.
export default memo(CaseStudyDrawer);
