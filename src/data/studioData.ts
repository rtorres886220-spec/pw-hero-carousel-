export const DAYLIGHT_BG = '#ede6db';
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
  image?: string;
  video?: string;
  poster?: string;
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
  /** Set when the card is a project: a click opens its case study. */
  projectId?: string;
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
    id: 'gdi-marmores',
    tag: '01 · MADRID',
    title: 'GDI Mármores & Granitos',
    image: '/assets/work/gdi-marmores.webp',
    fallbackGradient:
      'linear-gradient(145deg, #8b745d 0%, #4d3e30 58%, #1d1712 100%)',
    year: '2026',
    client: 'GDI Mármores & Granitos',
    discipline: 'Brand Identity & Print Craft',
    location: 'Madrid',
    story:
      'Tactile architectural stone identity pairing hot-foil gilded serif typography with woven mineral-taupe linen packaging and sculpted directional shadow.',
    credits: [
      { role: 'Creative Direction', name: 'Promptworks Studio' },
      { role: 'Brand Identity', name: 'GDI Design Unit' },
      { role: 'Print Craft', name: 'Atelier Papel' },
      { role: 'Art Direction', name: 'Madrid Studio' },
    ],
  },
  {
    id: 'luxury-montage',
    tag: '02 · MOTION',
    title: 'Atelier Brand Reel',
    video: '/assets/work/atelier-brand-reel.mp4',
    poster: '/assets/work/atelier-brand-reel-poster.jpg',
    fallbackGradient:
      'linear-gradient(145deg, #9f8e7a 0%, #5b4d3e 55%, #1c1814 100%)',
    year: '2026',
    client: 'Promptworks Archive',
    discipline: 'Motion Direction & Brand Film',
    location: 'Paris / Milan',
    story:
      'A continuous motion showcase capturing warm natural studio light sweeping across embossed stationery, gilded monograms, and architectural cosmetic packaging.',
    credits: [
      { role: 'Motion Direction', name: 'Promptworks Studio' },
      { role: 'Cinematography', name: 'Studio Light' },
      { role: 'Color Grading', name: 'Tone Lab' },
      { role: 'Production', name: 'Promptworks Film' },
    ],
  },
  {
    id: 'marysabell-joyeria',
    tag: '03 · VALENCIA',
    title: 'Marysabell Joyería',
    image: '/assets/work/marysabell-joyeria.webp',
    fallbackGradient:
      'linear-gradient(145deg, #c2bbb1 0%, #867e73 58%, #34302b 100%)',
    year: '2026',
    client: 'Marysabell Joyería y Bisutería',
    discipline: 'Typography & Packaging Identity',
    location: 'Valencia',
    story:
      'Fine jewelry identity built around razor-thin geometric letterforms impressed into raw cotton stock and anchored by a bespoke metallic ornamental flourish.',
    credits: [
      { role: 'Brand Identity', name: 'Promptworks Studio' },
      { role: 'Custom Type', name: 'Type Foundry' },
      { role: 'Foil & Paper', name: 'Impresiones Sur' },
      { role: 'Creative Tech', name: 'Valencia Desk' },
    ],
  },
  {
    id: 'la-flou-skincare',
    tag: '04 · WARSAW',
    title: 'La Flou Face Cream',
    image: '/assets/work/la-flou-skincare.webp',
    fallbackGradient:
      'linear-gradient(145deg, #dfd6cb 0%, #9b8772 58%, #3f352b 100%)',
    year: '2026',
    client: 'La Flou Cosmetics',
    discipline: 'Packaging & Digital Flagship',
    location: 'Warsaw',
    story:
      'Warm alabaster and roasted taupe carton architecture designed with restrained serif typography, crisp wave monogramming, and sunlit botanical shadows.',
    credits: [
      { role: 'Packaging Design', name: 'Promptworks Studio' },
      { role: 'Art Direction', name: 'La Flou Paris' },
      { role: 'Still Life', name: 'North Light' },
      { role: 'Production', name: 'Warsaw Lab' },
    ],
  },
];

// Selected work: six case studies transferred from the PW portfolio repo
// (src/data/portfolio.ts). They are the Field Notes carousel's project cards.
// Year and location are not in the source, so they are left unset rather than invented.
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
    link: { label: 'View Libra Showcase', href: '/assets/aistudio/Libra_showcase__1__1ed8e1b1.html' },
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
    link: { label: 'View Agentworks Showcase', href: '/assets/aistudio/Agentworks_8db8565e.html' },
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
    link: { label: 'View Material Showcase', href: '/assets/aistudio/Material_Product_Overview_2f53fc65.html' },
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
    link: { label: 'Visit Osmolality Site', href: 'https://osmolality.promptworkstudio.com/' },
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
    link: { label: 'View VidioAi Showcase', href: '/assets/aistudio/VidioAi_4b0768b1.html' },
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
    link: { label: 'View Sidekick Showcase', href: '/assets/aistudio/sidekick-product-overview_7e344b90.html' },
  },
];

// FAKE: the seven picsum.photos entries are third-party stock placeholders, not
// studio work. Swap them for self-hosted images before launch; each card falls
// back to its gradient if the remote image fails to load.
// Back to front: the first project sits right behind the front Window Modes
// card, so scrolling back through the stack walks the work in order.
export const FIELD_NOTE_CARDS: readonly FieldNoteCardItem[] = [
  ...[...WORK_PROJECTS].reverse().map(
    (project): FieldNoteCardItem => ({
      id: project.id,
      tag: project.tag,
      title: project.title,
      image: project.image ?? '',
      fallbackGradient: project.fallbackGradient,
      projectId: project.id,
    })
  ),
  {
    id: 'window-modes',
    // Date taken from the screenshot's capture date (2026-12-07)
    tag: 'DEC 07',
    title: 'Window Modes',
    image: '/assets/work/window-modes.webp',
    fallbackGradient:
      'linear-gradient(145deg, #c7b6a1 0%, #6f5f4d 58%, #211c17 100%)',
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
      'A multi-disciplinary creative house built around independent voices.',
    description:
      'Promptworks Studio operates across Paris and Milan, uniting web design, editorial photography, movement direction, and interactive architecture under one roof.',
    highlights: [
      { label: 'Founded', value: '2021 — Paris & Milan' },
      { label: 'Disciplines', value: 'Web Design · Direction · Production' },
      { label: 'Roster', value: '34 Represented Creatives' },
    ],
    actionLabel: 'Explore Active Works',
  },
  TALENTS: {
    id: 'TALENTS',
    label: '03 / Talent Roster',
    headline: 'Web architects, image-makers, stylists, and motion directors.',
    description:
      'We nurture distinct visual signatures rather than house formulas, pairing emerging artists with fashion houses and cultural institutions.',
    highlights: [
      { label: 'Digital Directors', value: '14 Global Creatives' },
      { label: 'Set & Light', value: '8 Spatial Designers' },
      { label: 'Movement', value: '12 Choreographers & Stylists' },
    ],
    actionLabel: 'Browse Portfolio Strip',
  },
  SERVICES: {
    id: 'SERVICES',
    label: '04 / Capabilities',
    headline:
      'End-to-end digital conception through interactive flagship launch.',
    description:
      'Every commission spans visual identity, bespoke web design, spatial 3D capture, color grading, and interactive engineering.',
    highlights: [
      { label: 'Digital', value: 'Web Design & Interactive Systems' },
      { label: 'Production', value: 'Darkroom & Spatial Still Life' },
      { label: 'Post', value: 'Motion Grading & Sound Design' },
    ],
    actionLabel: 'Return to Showcase',
  },
  GALLERY: {
    id: 'GALLERY',
    label: '05 / Gallery Archive',
    headline: 'Selected plates from recent monographs and interactive flagships.',
    description:
      'Step through the centered portfolio band or continue downward to the Field Notes 3D depth-stacked photographic archive.',
    highlights: [
      { label: 'Curated Works', value: '6 Case Studies' },
      { label: 'Below Fold', value: 'Field Notes 3D Stack' },
      { label: 'Format', value: 'Optical Still Life & Web' },
    ],
    actionLabel: 'Scroll to Field Notes',
  },
  CONTACT: {
    id: 'CONTACT',
    label: 'New Business & Press',
    headline: 'Direct lines to our Paris and Milan desks.',
    description:
      'Reach out for web design commissions, cultural partnerships, print licensing, or press inquiries.',
    highlights: [
      { label: 'Paris Studio', value: '14 Rue de Turenne, 75004' },
      { label: 'Milan Studio', value: 'Via Solferino 18, 20121' },
      {
        label: 'General',
        value: STUDIO_EMAIL,
        href: `mailto:${STUDIO_EMAIL}`,
      },
    ],
    actionLabel: 'Close Notice',
  },
};
