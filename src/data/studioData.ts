export const DAYLIGHT_BG = '#e9d8bf';
export const DARKROOM_BG = '#000000';
export const STUDIO_EMAIL = 'hello@promptworks.studio';
export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PortfolioCredit {
  role: string;
  name: string;
}

export interface PortfolioProject {
  id: string;
  tag: string;
  title: string;
  image: string;
  fallbackGradient: string;
  year?: string;
  client: string;
  discipline: string;
  location?: string;
  story: string;
  credits: readonly PortfolioCredit[];
  /** Overrides the drawer's credits heading. */
  detailsHeading?: string;
  /** Outbound link shown under the story in the drawer. */
  link?: { label: string; href: string };
}

interface FieldNoteCardItem {
  id: string;
  projectId: string;
  tag: string;
  title: string;
  image: string;
  fallbackGradient: string;
}

export const NAV_LINKS = [
  'STUDIO',
  'PRICES',
  'TALENTS',
  'SERVICES',
  'GALLERY',
] as const;

type NavLinkKey = (typeof NAV_LINKS)[number];
export type NavActionKey = NavLinkKey | 'CONTACT';
type NavModalKey = Exclude<NavActionKey, 'PRICES'>;

interface NavModalHighlight {
  label: string;
  value: string;
  href?: string;
}

export interface NavModalInfo {
  id: NavModalKey;
  label: string;
  headline: string;
  description: string;
  highlights: readonly NavModalHighlight[];
  actionLabel: string;
}

interface PricingTier {
  id: string;
  kicker: string;
  title: string;
  priceDisplay: string;
  priceIsNumeric: boolean;
  priceNote: string;
  description: string;
  deliverables: readonly string[];
  ctaLabel: string;
  featured?: boolean;
}

export const STUDIO_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'promptworks-flagship',
    tag: '01 · FLAGSHIP',
    title: 'Promptworks Studio Flagship',
    image: '/assets/work/promptworks-flagship.webp',
    fallbackGradient:
      'linear-gradient(145deg, #dfd4c3 0%, #9b8c78 58%, #2e2923 100%)',
    year: '2026',
    client: 'Promptworks Studio',
    discipline: 'Web Design & Interactive Architecture',
    story:
      'Editorial studio flagship set in warm sunlit linen, optical typographic hierarchy, and a horizontal 3D portfolio ribbon framed inside a plaster gallery wall.',
    credits: [
      { role: 'Creative Direction', name: 'Promptworks Studio' },
      { role: 'Web Architecture', name: 'Promptworks Engineering' },
      { role: 'Design System', name: 'Geist Optical Scale' },
    ],
  },
  {
    id: 'terra-studio',
    tag: '02 · SPATIAL',
    title: 'Terra Studio',
    image: '/assets/work/terra-studio.webp',
    fallbackGradient:
      'linear-gradient(145deg, #5c656c 0%, #2a3134 58%, #101415 100%)',
    year: '2026',
    client: 'Terra Studio',
    discipline: 'Architecture & Spatial Web Design',
    story:
      'Atmospheric architectural flagship pairing twilight concrete-and-timber residential photography with balanced geometric display typography and mist-toned palette contrast.',
    credits: [
      { role: 'Web Design', name: 'Promptworks Studio' },
      { role: 'Spatial Direction', name: 'Terra Studio' },
      { role: 'Visual Systems', name: 'Promptworks Engineering' },
    ],
  },
];

interface HeroShowcasePlate {
  id: string;
  title: string;
  image: string;
  fallbackGradient: string;
}

export const HERO_RIGHT_SHOWCASE_PLATES: readonly HeroShowcasePlate[] = [
  {
    id: 'aura-studio',
    title: 'Aura Studio',
    image:
      '/assets/aistudio/Screenshot_2026-12-08_4.55.58_AM.png_1f2d1002_2K.jpg_2bfbf8e6_a5d5d771.jpg',
    fallbackGradient:
      'linear-gradient(145deg, #d7c7b0 0%, #243b44 48%, #0c1418 100%)',
  },
  {
    id: 'oc-detailing',
    title: 'OC Detailing',
    image:
      '/assets/aistudio/Editing_image_for_car_detailing_60264693_2K_a3f7a05e.jpg',
    fallbackGradient:
      'linear-gradient(145deg, #d7c7b0 0%, #3a3127 48%, #100e0b 100%)',
  },
];

export const WORK_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'libra-design-system',
    tag: '01 · DESIGN SYSTEMS',
    title: 'Promptworks Libra',
    image: '/assets/work/libra-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #dfe6f2 0%, #9aa7c0 58%, #2d3446 100%)',
    client: 'Libra · A Promptworks studio',
    discipline: 'Design Systems · Typography · Token Architecture',
    story:
      'Promptworks Libra — the hand-set design system practice of Promptworks Studio: optical type scales, dual-polarity tokens, measured components, and 1:1 Figma-to-code parity shown across six colour systems drawn from one moodboard.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Libra · A Promptworks studio' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Libra Showcase',
      href: '/assets/aistudio/Libra_showcase__1__1ed8e1b1.html',
    },
  },
  {
    id: 'agentworks-studio',
    tag: '02 · AGENTIC SYSTEMS',
    title: 'Agentworks',
    image: '/assets/work/agentworks-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #e6eaf2 0%, #a3adc2 58%, #343b4d 100%)',
    client: 'Agentworks · A Promptworks studio',
    discipline: 'Agentic Systems · Web Design · Product UI',
    story:
      'Promptworks’ agentic systems studio—designing, building, and operating bespoke multi-agent teams wired to your tools, grounded in your knowledge, tested against your real cases, and shipped with the full 10-layer production stack.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Agentworks · A Promptworks studio' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Agentworks Showcase',
      href: '/assets/aistudio/Agentworks_8db8565e.html',
    },
  },
  {
    id: 'material-product-overview',
    tag: '03 · PRODUCT UI',
    title: 'Material',
    image: '/assets/work/material-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #eeeeea 0%, #a9a79f 58%, #36342f 100%)',
    client: 'Material',
    discipline: 'Product UI · Web Design · Design System',
    story:
      'Product flagship and interactive specification dossier for Material—an SEC filing monitor that checks 9 EDGAR form types every 6 hours, flags 16 categories of disclosure change, and links every claim back to the exact verbatim passage.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Material' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Material Showcase',
      href: '/assets/aistudio/Material_Product_Overview_2f53fc65.html',
    },
  },
  {
    id: 'osmolality-launch',
    tag: '04 · PRODUCT LAUNCH',
    title: 'Osmolality',
    image: '/assets/work/osmolality-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #2a2d33 0%, #121418 58%, #050607 100%)',
    client: 'Osmolality⁺',
    discipline: 'Product Launch · Web Design · Real-Time 3D',
    story:
      'Launch site for Osmolality⁺, a precision athlete-hydration bottle designed to analyze what’s in your drink, sample sweat salt, check two-hand hydration telemetry, and estimate gut load—all inside a double-wall steel and titanium design, shown on a live 3D model of the bottle.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Osmolality⁺' },
      { role: 'Scope', name: 'Web Design & Art Direction' },
    ],
    link: {
      label: 'Visit Osmolality Site',
      href: 'https://osmolality.promptworkstudio.com/',
    },
  },
  {
    id: 'vidioai-studio',
    tag: '05 · VIDEO PRODUCTION',
    title: 'VidioAi',
    image: '/assets/work/vidioai-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #2a2c31 0%, #131418 58%, #060607 100%)',
    client: 'VidioAi · A Promptworks Studio',
    discipline: 'Video Production · Web Design · Creative Tooling',
    story:
      'Promptworks’ end-to-end video production practice—structured to deliver product launches, ads, explainers, social campaigns, training, investor films, and sales content at a polished, client-ready standard as fast as 24 hours.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'VidioAi · A Promptworks Studio' },
      { role: 'Scope', name: 'Web Design & Art Direction' },
    ],
    link: {
      label: 'View VidioAi Showcase',
      href: '/assets/aistudio/VidioAi_4b0768b1.html',
    },
  },
  {
    id: 'sidekick-product-overview',
    tag: '06 · BROWSER AGENT UX',
    title: 'Sidekick',
    image: '/assets/work/sidekick-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #1f2c40 0%, #0f1622 58%, #05080d 100%)',
    client: 'PROMPTWORKS',
    discipline: 'Product UI · Browser Agent UX · Web Design',
    story:
      'Product architecture and overview dossier for Sidekick—a Chrome side-panel companion built by PROMPTWORKS that reads alongside you, acts only within user-grouped tabs, and verifies answers against the live page before they count.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'PROMPTWORKS' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Sidekick Showcase',
      href: '/assets/aistudio/sidekick-product-overview_7e344b90.html',
    },
  },
];

export const WINDOW_MODES_PROJECT: PortfolioProject = {
  id: 'window-modes',
  tag: 'DEC 07 · STUDIO STUDY',
  title: 'Window Modes',
  image: '/assets/work/window-modes.webp',
  fallbackGradient:
    'linear-gradient(145deg, #c7b6a1 0%, #6f5f4d 58%, #211c17 100%)',
  year: '2026',
  client: 'Promptworks Studio',
  discipline: 'Daylight Lighting Study · Surface System',
  detailsHeading: 'Study Details',
  story:
    'Architectural light and surface study exploring warm oat-linen paper, natural gobo window shadows, and contrast ratios calibrated for sharp digital exhibition plates.',
  credits: [
    { role: 'Lighting & Palette', name: 'Promptworks Studio' },
    { role: 'System Architecture', name: 'Promptworks Engineering' },
  ],
};

export const DARKROOM_DRAWER_PROJECTS: readonly PortfolioProject[] = [
  ...WORK_PROJECTS,
  WINDOW_MODES_PROJECT,
];

// Back to front: the first project sits right behind the front Window Modes
// card, so scrolling back through the stack walks the work in order.
export const FIELD_NOTE_CARDS: readonly FieldNoteCardItem[] = [
  ...[...WORK_PROJECTS].reverse().map(
    (project): FieldNoteCardItem => ({
      id: project.id,
      projectId: project.id,
      tag: project.tag,
      title: project.title,
      image: project.image,
      fallbackGradient: project.fallbackGradient,
    })
  ),
  {
    id: WINDOW_MODES_PROJECT.id,
    projectId: WINDOW_MODES_PROJECT.id,
    tag: 'DEC 07',
    title: WINDOW_MODES_PROJECT.title,
    image: WINDOW_MODES_PROJECT.image,
    fallbackGradient: WINDOW_MODES_PROJECT.fallbackGradient,
  },
];

export const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'launch-special',
    kicker: '01 · Special',
    title: 'Launch Special',
    priceDisplay: '$150',
    priceIsNumeric: true,
    priceNote: 'Limited special · One-time',
    description:
      'A focused single-page digital presence crafted to establish immediate editorial clarity.',
    deliverables: [
      'Single-page hero showcase',
      'Curated typography & warm palette',
      'Mobile-responsive layout',
      'Fast turnaround delivery',
    ],
    ctaLabel: 'Claim the launch special',
  },
  {
    id: 'studio-website',
    kicker: '02 · Starting',
    title: 'Studio Website',
    priceDisplay: '$397',
    priceIsNumeric: true,
    priceNote: 'Starting at · Project scope',
    description:
      'A multi-section editorial website engineered with refined motion and balanced hierarchy.',
    deliverables: [
      'Multi-section bespoke layout',
      'Custom motion & smooth transitions',
      'Responsive grid engineering',
      'Launch-ready optimization',
    ],
    ctaLabel: 'Start a project',
    featured: true,
  },
  {
    id: 'custom-flagship',
    kicker: '03 · Bespoke',
    title: 'Custom Flagship',
    priceDisplay: 'Contact Us',
    priceIsNumeric: false,
    priceNote: 'Tailored quote · Full scope',
    description:
      'End-to-end interactive architecture, art direction, and tailored creative production.',
    deliverables: [
      'Full-scale digital flagship',
      'Interactive 3D & art direction',
      'Dedicated studio partnership',
      'Custom scope & timeline',
    ],
    ctaLabel: 'Request a quote',
  },
];

export const NAV_MODAL_DATA: Record<NavModalKey, NavModalInfo> = {
  STUDIO: {
    id: 'STUDIO',
    label: '01 / Studio',
    headline:
      'A focused web design and engineering house built for architectural clarity.',
    description:
      'Promptworks Studio unites bespoke interface design, measured typographic systems, and zero-lag interactive engineering under one roof.',
    highlights: [
      { label: 'Focus', value: 'Flagships & Design Systems' },
      { label: 'Disciplines', value: 'Web Design · Motion · Code' },
      { label: 'Delivery', value: 'Fast Turnaround & Custom Scope' },
    ],
    actionLabel: 'Explore Showcase',
  },
  TALENTS: {
    id: 'TALENTS',
    label: '03 / Studio Craft',
    headline: 'Design directors, creative engineers, and motion specialists.',
    description:
      'Senior specialists work directly with founders and independent brands—pairing custom editorial typography with durable production systems.',
    highlights: [
      { label: 'Interface', value: 'Typography & Design Systems' },
      { label: 'Interactive', value: '3D WebGL & Scroll Motion' },
      { label: 'Engineering', value: 'TypeScript & Speed Optimization' },
    ],
    actionLabel: 'Explore Showcase',
  },
  SERVICES: {
    id: 'SERVICES',
    label: '04 / Capabilities',
    headline:
      'End-to-end digital conception through launch-ready flagship delivery.',
    description:
      'Every commission spans visual identity, bespoke web design, interactive motion choreography, responsive engineering, and launch tuning.',
    highlights: [
      { label: 'Flagships', value: 'Launch & Marketing Websites' },
      { label: 'Systems', value: 'Token & Component Libraries' },
      { label: 'Motion', value: 'Interactive Stages & Polish' },
    ],
    actionLabel: 'View Pricing Packages',
  },
  GALLERY: {
    id: 'GALLERY',
    label: '05 / Gallery Archive',
    headline: 'Selected digital flagships, studies, and product interfaces.',
    description:
      'Browse the horizontal hero ribbon or descend into the darkroom depth-stack archive to inspect full interactive case studies.',
    highlights: [
      { label: 'Curated Studies', value: '7 Depth-Stack Plates' },
      { label: 'Below Fold', value: 'Darkroom 3D Archive' },
      { label: 'Format', value: 'Web Flagships & Design Systems' },
    ],
    actionLabel: 'Scroll to Field Notes',
  },
  CONTACT: {
    id: 'CONTACT',
    label: 'New Business & Commissions',
    headline: 'Direct desk for web builds, launches, and custom flagships.',
    description:
      'Reach out to book a Launch Special, scope a full Studio Website, or discuss a bespoke digital product showcase.',
    highlights: [
      { label: 'Launch Turnaround', value: 'Fast-Track Single Page Builds' },
      { label: 'Starting At', value: '$150 Launch Special' },
      {
        label: 'Direct Email',
        value: STUDIO_EMAIL,
        href: `mailto:${STUDIO_EMAIL}`,
      },
    ],
    actionLabel: 'Close Notice',
  },
};
