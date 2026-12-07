export interface PortfolioCredit {
  role: string;
  name: string;
}

export interface PortfolioProject {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  image?: string;
  video?: string;
  fallbackGradient: string;
  accentHex: string;
  year: string;
  client: string;
  discipline: string;
  location: string;
  story: string;
  credits: PortfolioCredit[];
}

export interface NavModalInfo {
  id: string;
  label: string;
  headline: string;
  description: string;
  highlights: { label: string; value: string }[];
  actionLabel: string;
}

export interface PricingTier {
  id: string;
  kicker: string;
  title: string;
  priceDisplay: string;
  priceIsNumeric: boolean;
  priceNote: string;
  description: string;
  deliverables: readonly string[];
  featured?: boolean;
}

export const AVISION_PROJECTS: PortfolioProject[] = [
  {
    id: 'gdi-marmores',
    tag: '01 · MADRID',
    title: 'GDI Mármores & Granitos',
    subtitle: 'Gold-foil stamped embossed linen presentation portfolio.',
    image: '/assets/aistudio/Screenshot_2026-12-07_1.00.15_AM_276afe83.png',
    fallbackGradient:
      'linear-gradient(145deg, #8b745d 0%, #4d3e30 58%, #1d1712 100%)',
    accentHex: '#C5A572',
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
    subtitle: 'Curated motion study across foil, paper, and luxury packaging.',
    video: '/assets/aistudio/Luxury_brand_design_video_montage_e2666f9d_20742093.mp4',
    fallbackGradient:
      'linear-gradient(145deg, #9f8e7a 0%, #5b4d3e 55%, #1c1814 100%)',
    accentHex: '#B69B74',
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
    subtitle: 'Blind-debossed custom wordmark with copper-gold filigree.',
    image: '/assets/aistudio/Screenshot_2026-12-07_12.59.10_AM_aa539bc2.png',
    fallbackGradient:
      'linear-gradient(145deg, #c2bbb1 0%, #867e73 58%, #34302b 100%)',
    accentHex: '#B78356',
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
    subtitle: 'Minimalist two-tone architectural cosmetic packaging system.',
    image: '/assets/aistudio/Screenshot_2026-12-07_12.57.37_AM_0bcc5fc2.png',
    fallbackGradient:
      'linear-gradient(145deg, #dfd6cb 0%, #9b8772 58%, #3f352b 100%)',
    accentHex: '#A68E74',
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

export const NAV_LINKS = ['STUDIO', 'PRICES', 'TALENTS', 'SERVICES', 'GALLERY'] as const;

export type NavLinkKey = (typeof NAV_LINKS)[number];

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
  },
  {
    id: 'studio-website',
    kicker: '02 · Starting',
    title: 'Studio Website',
    priceDisplay: '$397.00',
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
  },
] as const;

export const NAV_MODAL_DATA: Record<string, NavModalInfo> = {
  STUDIO: {
    id: 'STUDIO',
    label: '01 / Studio',
    headline: 'A multi-disciplinary creative house built around independent voices.',
    description:
      'Promptworks Studio operates across Paris, Milan, and London, uniting web design, editorial photography, movement direction, and interactive architecture under one roof.',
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
    headline: 'End-to-end digital conception through interactive flagship launch.',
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
      { label: 'Curated Works', value: '4 Featured Editions' },
      { label: 'Below Fold', value: 'Field Notes 3D Stack' },
      { label: 'Format', value: 'Optical Still Life & Web' },
    ],
    actionLabel: 'Scroll to Field Notes',
  },
  CONTACT: {
    id: 'CONTACT',
    label: 'New Business & Press',
    headline: 'Direct lines to our Paris, Milan, and London desks.',
    description:
      'Reach out for web design commissions, cultural partnerships, print licensing, or press inquiries.',
    highlights: [
      { label: 'Paris Studio', value: '14 Rue de Turenne, 75004' },
      { label: 'Milan Studio', value: 'Via Solferino 18, 20121' },
      { label: 'General', value: 'hello@promptworks.studio' },
    ],
    actionLabel: 'Close Notice',
  },
};
