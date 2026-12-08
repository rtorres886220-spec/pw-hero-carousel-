import { useCallback, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  EDITORIAL_EASE,
  STUDIO_EMAIL,
  WORK_PROJECTS,
  type NavActionKey,
  type PortfolioProject,
} from '../data/studioData';
import { useGoboParallax } from '../hooks/useGoboParallax';
import CaseStudyDrawer from './CaseStudyDrawer';
import StudioHeader from './StudioHeader';
import SunlitStudioBackdrop from './SunlitStudioBackdrop';

const COLUMNS = 3;

interface WorkPageProps {
  onBackHome: () => void;
  onNavSelect: (key: NavActionKey) => void;
  isModalOpen: boolean;
}

export default function WorkPage({
  onBackHome,
  onNavSelect,
  isModalOpen,
}: WorkPageProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const goboParallaxRef = useRef<HTMLDivElement | null>(null);
  const overlayOpen = isModalOpen || mobileMenuOpen || Boolean(selectedProject);

  useGoboParallax(goboParallaxRef, overlayOpen, prefersReducedMotion);

  const closeSelectedProject = useCallback(() => setSelectedProject(null), []);
  const handleImageError = useCallback((id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  }, []);
  const handleVideoError = useCallback((id: string) => {
    setFailedVideos((prev) => ({ ...prev, [id]: true }));
  }, []);

  return (
    <section
      id="work-page"
      aria-label="Promptworks Studio Selected Work"
      className="relative w-full min-h-dvh bg-daylight text-ink font-sans flex flex-col justify-between overflow-hidden"
    >
      <SunlitStudioBackdrop
        parallaxRef={goboParallaxRef}
        paused={overlayOpen}
      />

      <StudioHeader
        activeView="work"
        onHomeClick={onBackHome}
        onNavSelect={onNavSelect}
        onMobileMenuChange={setMobileMenuOpen}
        paused={overlayOpen}
      />

      <div className="relative z-10 flex-1 w-full px-5 md:px-10 lg:px-[64px] pt-6 md:pt-8 pb-6 flex flex-col justify-between gap-10 md:gap-12">
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="w-full flex flex-col sm:flex-row sm:items-stretch justify-between gap-6"
        >
          <h1 className="font-display display-prices-axis text-[clamp(2.5rem,5.7vw,6.25rem)] leading-[0.85] tracking-[-0.05em] -ml-[0.03em] uppercase text-ink select-none">
            <span className="block">SELECTED</span>
            <span className="block">
              <span className="invisible select-none" aria-hidden="true">
                S
              </span>
              WORK
            </span>
          </h1>

          <div className="flex flex-col justify-between sm:items-end gap-4">
            <p className="max-w-[265px] text-[10.5px] leading-[1.35] font-medium tracking-[0.01em] uppercase text-ink sm:text-right">
              SIX CASE STUDIES ACROSS DESIGN SYSTEMS, AGENTIC PRODUCTS, WEB
              DESIGN, AND REAL-TIME 3D LAUNCHES.
            </p>

            <button
              type="button"
              onClick={onBackHome}
              className="self-start sm:self-end text-[10.5px] font-medium tracking-[0.06em] uppercase text-ink/70 hover:text-ink transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
            >
              ← Back to Showcase
            </button>
          </div>
        </motion.div>

        <div
          role="list"
          aria-label="Selected projects"
          className="w-full grid grid-cols-1 md:grid-cols-3 items-stretch border-t border-ink/15"
        >
          {WORK_PROJECTS.map((project, index) => {
            const col = index % COLUMNS;
            const imageFailed = Boolean(failedImages[project.id]);
            return (
              <motion.article
                key={project.id}
                role="listitem"
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.44,
                  delay: prefersReducedMotion ? 0 : 0.06 + index * 0.05,
                  ease: EDITORIAL_EASE,
                }}
                className={`border-b border-ink/15 transition-colors duration-200 hover:bg-ink/[0.018] ${
                  col < COLUMNS - 1 ? 'md:border-r' : ''
                } ${
                  col === 0
                    ? 'md:pr-5 lg:pr-10'
                    : col === 1
                      ? 'md:px-5 lg:px-10'
                      : 'md:pl-5 lg:pl-10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  aria-haspopup="dialog"
                  aria-label={`${project.tag} — ${project.title}`}
                  className="w-full h-full py-8 md:py-10 flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
                >
                  <span className="flex items-center justify-between gap-4 text-[10.5px] font-medium tracking-[0.07em] uppercase text-ink/70">
                    <span>{project.tag.split(' · ')[0]}</span>
                    <span>{project.tag.split(' · ')[1]}</span>
                  </span>

                  <span
                    className="mt-6 block w-full rounded-[12px] overflow-hidden aspect-[16/10] md:aspect-auto md:h-[clamp(130px,15.5vw,225px)]"
                    style={{ background: project.fallbackGradient }}
                  >
                    {project.image && !imageFailed ? (
                      <img
                        src={project.image}
                        alt=""
                        loading={index < COLUMNS ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        onError={() => handleImageError(project.id)}
                        className="w-full h-full object-cover block select-none"
                      />
                    ) : null}
                  </span>

                  <span className="mt-6 block text-[22px] font-normal leading-[1.25] tracking-tight text-ink">
                    {project.title}
                  </span>

                  <span className="mt-3 block text-[12.5px] leading-[1.6] text-ink/75 max-w-[34ch]">
                    {project.summary}
                  </span>

                  <span className="mt-6 pt-4 border-t border-ink/10 flex items-center justify-between gap-4 text-[10.5px] font-medium tracking-[0.05em] uppercase text-ink/70">
                    <span>{project.client}</span>
                    <span className="text-ink whitespace-nowrap">
                      View <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </button>
              </motion.article>
            );
          })}
        </div>

        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.4,
            delay: prefersReducedMotion ? 0 : 0.2,
            ease: EDITORIAL_EASE,
          }}
          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10.5px] font-medium tracking-[0.04em] uppercase text-ink/70"
        >
          <span>Select any project to open its case study</span>
          <a
            href={`mailto:${STUDIO_EMAIL}`}
            className="text-ink tracking-[0.03em] whitespace-nowrap underline underline-offset-4 decoration-ink/25 hover:decoration-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink/40"
          >
            {STUDIO_EMAIL}
          </a>
        </motion.footer>
      </div>

      <CaseStudyDrawer
        projects={WORK_PROJECTS}
        selectedProject={selectedProject}
        failedImages={failedImages}
        failedVideos={failedVideos}
        onImageError={handleImageError}
        onVideoError={handleVideoError}
        onSelectProject={setSelectedProject}
        onClose={closeSelectedProject}
      />
    </section>
  );
}
