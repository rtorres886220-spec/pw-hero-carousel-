export const DAYLIGHT_BG = '#f5f0e8';
export const DARKROOM_BG = '#000000';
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

export const NAV_LINKS = ['STUDIO', 'PRICES', 'SERVICES', 'GALLERY'] as const;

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
    tag: 'FLAGSHIP',
    title: 'PromptWorks Studio Flagship',
    image: '/assets/work/promptworks-flagship.webp',
    fallbackGradient:
      'linear-gradient(145deg, #dfd4c3 0%, #9b8c78 58%, #2e2923 100%)',
    year: '2026',
    client: 'PromptWorks Studio',
    discipline: 'Web Design & Interactive Architecture',
    story:
      'Editorial studio flagship set in warm sunlit linen, optical typographic hierarchy, and a horizontal 3D portfolio ribbon framed inside a plaster gallery wall.',
    credits: [
      { role: 'Creative Direction', name: 'PromptWorks Studio' },
      { role: 'Web Architecture', name: 'PromptWorks Engineering' },
      { role: 'Design System', name: 'Geist Optical Scale' },
    ],
  },
  {
    id: 'terra-studio',
    tag: 'SPATIAL',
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
      { role: 'Web Design', name: 'PromptWorks Studio' },
      { role: 'Spatial Direction', name: 'Terra Studio' },
      { role: 'Visual Systems', name: 'PromptWorks Engineering' },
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
    image: '/assets/work/aura-studio.webp',
    fallbackGradient:
      'linear-gradient(145deg, #d7c7b0 0%, #243b44 48%, #0c1418 100%)',
  },
  {
    id: 'oc-detailing',
    title: 'OC Detailing',
    image: '/assets/work/oc-detailing.webp',
    fallbackGradient:
      'linear-gradient(145deg, #d7c7b0 0%, #3a3127 48%, #100e0b 100%)',
  },
];

export const WORK_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'material-product-overview',
    tag: 'PRODUCT UI',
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
      href: '/assets/showcase/material.html',
    },
  },
  {
    id: 'agentworks-studio',
    tag: 'AGENTIC SYSTEMS',
    title: 'Agentworks',
    image: '/assets/work/agentworks-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #e6eaf2 0%, #a3adc2 58%, #343b4d 100%)',
    client: 'Agentworks · A PromptWorks studio',
    discipline: 'Agentic Systems · Web Design · Product UI',
    story:
      'PromptWorks’ agentic systems studio—designing, building, and operating bespoke multi-agent teams wired to your tools, grounded in your knowledge, tested against your real cases, and shipped with the full 10-layer production stack.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Agentworks · A PromptWorks studio' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Agentworks Showcase',
      href: '/assets/showcase/agentworks.html',
    },
  },
  {
    id: 'libra-design-system',
    tag: 'DESIGN SYSTEMS',
    title: 'PromptWorks Libra',
    image: '/assets/work/libra-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #dfe6f2 0%, #9aa7c0 58%, #2d3446 100%)',
    client: 'Libra · A PromptWorks studio',
    discipline: 'Design Systems · Typography · Token Architecture',
    story:
      'PromptWorks Libra — the hand-set design system practice of PromptWorks Studio: optical type scales, dual-polarity tokens, measured components, and 1:1 Figma-to-code parity shown across six colour systems drawn from one moodboard.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'Libra · A PromptWorks studio' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Libra Showcase',
      href: '/assets/showcase/libra.html',
    },
  },
  {
    id: 'osmolality-launch',
    tag: 'PRODUCT LAUNCH',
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
      label: 'View Osmolality Showcase',
      href: 'https://osmolality.promptworkstudio.com/',
    },
  },
  {
    id: 'vidioai-studio',
    tag: 'VIDEO PRODUCTION',
    title: 'VidioAi',
    image: '/assets/work/vidioai-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #2a2c31 0%, #131418 58%, #060607 100%)',
    client: 'VidioAi · A PromptWorks studio',
    discipline: 'Video Production · Web Design · Creative Tooling',
    story:
      'PromptWorks’ end-to-end video production practice—structured to deliver product launches, ads, explainers, social campaigns, training, investor films, and sales content at a polished, client-ready standard as fast as 24 hours.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'VidioAi · A PromptWorks studio' },
      { role: 'Scope', name: 'Web Design & Art Direction' },
    ],
    link: {
      label: 'View VidioAi Showcase',
      href: '/assets/showcase/vidioai.html',
    },
  },
  {
    id: 'sidekick-product-overview',
    tag: 'BROWSER AGENT UX',
    title: 'Sidekick',
    image: '/assets/work/sidekick-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #1f2c40 0%, #0f1622 58%, #05080d 100%)',
    client: 'PromptWorks',
    discipline: 'Product UI · Browser Agent UX · Web Design',
    story:
      'Product architecture and overview dossier for Sidekick—a Chrome side-panel companion built by PromptWorks that reads alongside you, acts only within user-grouped tabs, and verifies answers against the live page before they count.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'PromptWorks' },
      { role: 'Scope', name: 'Product UI & Design System' },
    ],
    link: {
      label: 'View Sidekick Showcase',
      href: '/assets/showcase/sidekick.html',
    },
  },
  {
    id: 'ink-scroll-film',
    tag: 'SCROLL FILM',
    title: 'Ink',
    image: '/assets/work/ink-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #e2dee3 0%, #8e8a97 58%, #121019 100%)',
    client: 'PromptWorks Studio',
    discipline: 'Scroll Film · Art Direction · Canvas Animation',
    story:
      'A short film of two drops of ink, blue and orange, falling through still water—played by the scroll. 805 frames, cut in a landscape and an upright crop, are drawn onto one canvas as you move, with Bodoni captions that fade in over the ink. Scroll back up and it plays backwards.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'PromptWorks Studio' },
      { role: 'Scope', name: 'Art Direction & Front-End' },
    ],
    link: {
      label: 'View Ink Showcase',
      href: '/assets/showcase/ink/index.html',
    },
  },
  {
    id: 'fireworks-after-dark',
    tag: 'KINETIC TYPE',
    title: 'Fireworks After Dark',
    image: '/assets/work/fireworks-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #2b2620 0%, #121010 58%, #050404 100%)',
    client: 'PromptWorks Studio',
    discipline: 'Scroll Film · Kinetic Type · Canvas Animation',
    story:
      'A night of fireworks over a sleeping town, scrubbed by the scroll: 242 frames on a single canvas, with a square crop for tall screens. The Bodoni title rolls like an odometer from “After dark” to “All at once”, landing on the final white burst.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'PromptWorks Studio' },
      { role: 'Scope', name: 'Art Direction & Front-End' },
    ],
    link: {
      label: 'View Fireworks After Dark Showcase',
      href: '/assets/showcase/fireworks-after-dark/index.html',
    },
  },
  {
    id: 'ink-scroll-scrubbed',
    tag: 'SCROLL STORY',
    title: 'Ink — Scroll-Scrubbed',
    image: '/assets/work/ink-scrubbed-poster.webp',
    fallbackGradient:
      'linear-gradient(145deg, #3a1f3a 0%, #141629 58%, #050507 100%)',
    client: 'PromptWorks Studio',
    discipline: 'Scroll Story · Art Direction · Canvas Animation',
    story:
      'Pink and blue ink in dark water, told in four acts—Release, Descent, Bloom, Dissolve—as you scroll. Two clips of 236 frames each, one wide and one upright, are joined by a dissolve through black; every third frame loads first so the film starts early, and the in-betweens fill in behind it.',
    detailsHeading: 'Project Details',
    credits: [
      { role: 'Client', name: 'PromptWorks Studio' },
      { role: 'Scope', name: 'Art Direction & Front-End' },
    ],
    link: {
      label: 'View Ink Scroll-Scrubbed Showcase',
      href: '/assets/showcase/ink-scroll-scrubbed/index.html',
    },
  },
];

// Back to front: Material sits at the front of the stack so scrolling back
// walks through Material, Agentworks, PromptWorks Libra, Osmolality, VidioAi, Sidekick,
// then the three scroll films behind them: Ink, Fireworks After Dark, Ink — Scroll-Scrubbed.
export const FIELD_NOTE_CARDS: readonly FieldNoteCardItem[] = [
  ...WORK_PROJECTS,
]
  .reverse()
  .map(
    (project): FieldNoteCardItem => ({
      id: project.id,
      projectId: project.id,
      tag: project.tag,
      title: project.title,
      image: project.image,
      fallbackGradient: project.fallbackGradient,
    })
  );

export const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'launch-special',
    title: 'Launch Special',
    priceDisplay: '$150',
    priceIsNumeric: true,
    priceNote: 'One-time payment',
    description:
      'A professionally designed one-page website to introduce your business, showcase what you offer, and make it easy for customers to get in touch.',
    deliverables: [
      'Custom visual direction for your brand',
      'Professional typography and color selection',
      'Responsive design for phones, tablets, and desktops',
      'Clear calls to action and contact options',
      'A streamlined path from design to launch',
    ],
    ctaLabel: 'Get started',
  },
  {
    id: 'studio-website',
    title: 'Full Website',
    priceDisplay: '$397',
    priceIsNumeric: true,
    priceNote: 'Starting price',
    description:
      'A complete website designed around your business, with the space to communicate your services, establish credibility, and turn visitors into customers.',
    deliverables: [
      'Custom layout and visual design',
      'Multiple sections tailored to your business',
      'Smooth scrolling and refined animations',
      'Responsive design across all screen sizes',
      'A polished, launch-ready experience',
    ],
    ctaLabel: 'Start a project',
    featured: true,
  },
  {
    id: 'custom-flagship',
    title: 'Fully Custom',
    priceDisplay: 'By Quote',
    priceIsNumeric: false,
    priceNote: 'Project-based pricing',
    description:
      'For more ambitious projects that call for something beyond a traditional website. We design and develop custom digital experiences around your goals, ideas, and requirements.',
    deliverables: [
      'Custom websites and web applications',
      'SaaS products, dashboards, and portals',
      'Interactive 3D and immersive experiences',
      'Art direction and creative development',
      'Project-specific scope and timeline',
    ],
    ctaLabel: 'Discuss your project',
  },
];

export const NAV_MODAL_DATA: Record<NavModalKey, NavModalInfo> = {
  STUDIO: {
    id: 'STUDIO',
    label: '01 / Studio',
    headline: 'A web design and development studio.',
    description:
      'PromptWorks Studio designs and builds websites, from a one-page site to custom web apps and interactive 3D. The same studio runs Agentworks (agentic systems), Libra (design systems) and VidioAi (video production).',
    highlights: [
      { label: 'Websites', value: 'One-page sites & full websites' },
      { label: 'Custom builds', value: 'Web apps, SaaS & 3D' },
      { label: 'Studio practices', value: 'Agentworks · Libra · VidioAi' },
      { label: 'Selected work', value: `${WORK_PROJECTS.length} projects in the gallery` },
    ],
    actionLabel: 'See the work',
  },
  SERVICES: {
    id: 'SERVICES',
    label: '02 / Services',
    headline: 'Three ways to work with us.',
    description:
      'A one-page website, a complete multi-section website, or a fully custom build: web apps, SaaS products, dashboards, portals and interactive 3D. Every site is designed for your business and works on phones, tablets and desktops.',
    highlights: PRICING_TIERS.map((tier) => ({
      label: tier.title,
      value: tier.priceIsNumeric
        ? `${tier.priceDisplay} · ${tier.priceNote}`
        : tier.priceNote,
    })),
    actionLabel: 'View prices',
  },
  GALLERY: {
    id: 'GALLERY',
    label: '03 / Gallery',
    headline: `${WORK_PROJECTS.length} projects, each shown in full.`,
    description:
      'Scroll past the hero into the dark gallery and open any card to see the project and its full page, top to bottom.',
    highlights: WORK_PROJECTS.map((project) => ({
      label: project.title,
      value: project.tag,
    })),
    actionLabel: 'Go to the gallery',
  },
  CONTACT: {
    id: 'CONTACT',
    label: 'New Project Inquiries',
    headline: "Tell us what you're looking to build.",
    description:
      "Whether you need a one-page website, a complete website, or something more custom, we'd like to hear about it. Share a few details below and we'll get back to you to discuss your project.",
    highlights: [
      { label: 'Launch Special', value: '$150 — One-time payment' },
      { label: 'Full Website', value: 'Starting at $397' },
      { label: 'Custom Projects', value: 'Project-based pricing' },
    ],
    actionLabel: 'Close Notice',
  },
};
