import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { MONO_LABEL } from './kit';

// Each study loads only when its plate opens, so the home page bundle stays the same size.
const STUDIES: Record<string, LazyExoticComponent<ComponentType>> = {
  'material-product-overview': lazy(() => import('./studies/MaterialStudy')),
  'agentworks-studio': lazy(() => import('./studies/AgentworksStudy')),
  'libra-design-system': lazy(() => import('./studies/LibraStudy')),
  'osmolality-launch': lazy(() => import('./studies/OsmolalityStudy')),
  'vidioai-studio': lazy(() => import('./studies/VidioAiStudy')),
  'sidekick-product-overview': lazy(() => import('./studies/SidekickStudy')),
};

export const CASE_STUDY_DETAILS_ID = 'case-study-details';

export function hasCaseStudyDetails(projectId: string): boolean {
  return projectId in STUDIES;
}

export default function CaseStudyDetails({ projectId }: { projectId: string }) {
  const Study = STUDIES[projectId];
  if (!Study) return null;
  return (
    <div
      id={CASE_STUDY_DETAILS_ID}
      className="relative z-10 w-full px-5 md:px-10 lg:px-[64px] pb-6"
    >
      <Suspense
        fallback={
          <div className={`border-t border-ink/15 py-12 ${MONO_LABEL}`}>
            Loading case study
          </div>
        }
      >
        <Study />
      </Suspense>
    </div>
  );
}
