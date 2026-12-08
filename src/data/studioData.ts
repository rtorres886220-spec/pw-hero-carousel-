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
  year: string;
  client: string;
  discipline: string;
  location: string;
  story: string;
  credits: readonly PortfolioCredit[];
}

interface FieldNoteCardItem {
  id: string;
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

// FAKE: the seven picsum.photos entries are third-party stock placeholders, not
// studio work. Swap them for self-hosted images before launch; each card falls
// back to its gradient if the remote image fails to load.
export const FIELD_NOTE_CARDS: readonly FieldNoteCardItem[] = [
  {
    id: 'jan-11',
    tag: 'JAN 11',
    title: 'Basalt Tide',
    image: 'https://picsum.photos/id/14/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #1c242b 0%, #0d1115 100%)',
  },
  {
    id: 'feb-02',
    tag: 'FEB 02',
    title: 'Alpine Frost',
    image: 'https://picsum.photos/id/29/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #27313d 0%, #101419 100%)',
  },
  {
    id: 'mar-16',
    tag: 'MAR 16',
    title: 'Squall Glass',
    image: 'https://picsum.photos/id/41/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #232b2f 0%, #0e1113 100%)',
  },
  {
    id: 'apr-08',
    tag: 'APR 08',
    title: 'Avenue Mist',
    image: 'https://picsum.photos/id/70/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #252b25 0%, #0e100e 100%)',
  },
  {
    id: 'may-30',
    tag: 'MAY 30',
    title: 'Timber Dusk',
    image: 'https://picsum.photos/id/83/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #32281f 0%, #120e0b 100%)',
  },
  {
    id: 'jun-12',
    tag: 'JUN 12',
    title: 'Long Path',
    image: 'https://picsum.photos/id/17/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #2f2c22 0%, #11100c 100%)',
  },
  {
    id: 'jul-27',
    tag: 'JUL 27',
    title: 'Grey Sound',
    image: 'https://picsum.photos/id/11/1200/750',
    fallbackGradient: 'linear-gradient(145deg, #20262b 0%, #0c0e10 100%)',
  },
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
      { label: 'Curated Works', value: '4 Featured Editions' },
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
