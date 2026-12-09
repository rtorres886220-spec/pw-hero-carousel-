import { PrismaticActionLink } from '../../PrismaticContactButton';
import {
  BODY,
  DetailRows,
  LEDE,
  MONO_SMALL,
  Section,
  Statement,
  StudyFooter,
  TITLE,
} from '../kit';

/*
 * Copy is verbatim from the Osmolality⁺ launch page (smart-bottle- repo,
 * index.html). The live page tells the story on a scroll-driven 3D model;
 * here it is told with the same renders and cap-screen faces that page uses
 * for its no-WebGL version.
 */

const SITE_URL = 'https://osmolality.promptworkstudio.com/';

// The three faces of the lid display, matched to the phrases in "Read at full pace."
const SCREENS = [
  {
    src: '/assets/work/osmolality-oled-telemetry.webp',
    heading: 'Live telemetry',
    note: 'Drink cooling',
    alt: 'Lid display, Live Telemetry: 39°F, −14.2 kJ, sweat Na+ 1,140 mg/L, estimated gut load 78%, 64 oz goal 45%.',
  },
  {
    src: '/assets/work/osmolality-oled-fueling.webp',
    heading: 'Intra-workout',
    note: '2:1 carb targets',
    alt: 'Lid display, Intra-Workout: 65 g carbs, ratio (G:F) 2:1, 265 mOsm hypotonic, estimated emptying 19 mL/min.',
  },
  {
    src: '/assets/work/osmolality-oled-recovery.webp',
    heading: 'Recovery & CNS',
    note: 'Post-session recovery metrics',
    alt: 'Lid display, Recovery & CNS: 34 g protein, leucine 3.2 g, MPS hit, CNS 96%, HRV 74 ms, batch NSF #8492-A.',
  },
];

// Top of the stack to the bottom, as the live page labels the exploded model.
const CALLOUTS = [
  'Sapphire screen & dial',
  'Saliva & breath sensors',
  '585 mL ceramic liner',
  'Grip & sweat sensors',
  'Optical drink scanner',
  'Wireless charging dock',
];

const SPECS = [
  { label: 'Capacity', value: '585 mL (20 oz) · Double-wall ceramic-lined target' },
  { label: 'Body', value: '79 mm eight-sided coated steel · 73 mm cage-fit base' },
  { label: 'Height', value: '257 mm (268 mm on the charger) · 21 modeled parts' },
  { label: 'Grip sensors', value: 'Two-hand body water & heart rhythm (HRV), grip fatigue, sweat salt' },
  { label: 'Drink sensors', value: 'Sugar, protein, acidity, concentration, dissolved solids (TDS) + formula sync' },
  { label: 'Lid & power', value: '46.6 mm sapphire OLED · Grooved dial · UV-C cleaning light · Wireless Qi2 target' },
];

/** The renders are lit on black; they sit on the page as they were shot. */
function Render({
  src,
  alt,
  width,
  height,
  className = '',
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={`w-full h-auto block bg-[#050608] ${className}`}
    />
  );
}

export default function OsmolalityStudy() {
  return (
    <>
      <Section label="Product overview · Osmolality⁺">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:items-start">
          <div className="md:col-span-7">
            <Statement as="h2">Measure what you lose. Match what you drink.</Statement>
            <p className={`mt-6 ${LEDE}`}>
              Designed to analyze what’s in your drink, sample sweat salt, check
              two-hand hydration telemetry, and estimate gut load—all inside a
              double-wall steel and titanium design.
            </p>
          </div>
          <figure className="md:col-span-5 max-w-[420px] w-full md:ml-auto">
            <Render
              src="/assets/work/osmolality-hero.webp"
              alt="The bottle on its charging dock: black eight-sided body, two brushed titanium strips, a cyan-lit cap with a round display."
              width={1040}
              height={1300}
            />
          </figure>
        </div>
      </Section>

      <Section label="The lid">
        <Statement as="h2">Read at full pace.</Statement>
        <p className={`mt-6 ${LEDE}`}>
          A 46.6 mm AMOLED screen sits recessed under sapphire glass on the lid,
          controlled by a grooved rotating dial—never a wet touchscreen. It
          displays drink cooling, 2:1 carb targets, and post-session recovery
          metrics.
        </p>
        <figure className="mt-12 max-w-[640px]">
          <Render
            src="/assets/work/osmolality-cap.webp"
            alt="Close-up of the cap: grooved dial, cyan light rings and the round display under sapphire glass."
            width={1400}
            height={1400}
          />
        </figure>
        <ul className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10">
          {SCREENS.map((screen) => (
            <li key={screen.heading} className="border-t border-ink/15 pt-4">
              <img
                src={screen.src}
                alt={screen.alt}
                width={720}
                height={720}
                loading="lazy"
                decoding="async"
                className="w-full max-w-[320px] h-auto block bg-[#050608]"
              />
              <h3 className={`mt-4 ${TITLE}`}>{screen.heading}</h3>
              <p className={`mt-1 ${MONO_SMALL}`}>{screen.note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section label="The grip">
        <Statement as="h2">Hold with both hands to scan.</Statement>
        <p className={`mt-6 ${LEDE}`}>
          Touching the titanium side strips with one hand and the metal neck
          collar with the other closes the circuit for body-water balance and
          heart rhythm (HRV)—while built-in strain sensors track grip fatigue
          and the thumb pad samples palm sweat salt and lactate.
        </p>
      </Section>

      <Section label="Anatomy">
        <Statement as="h2">Twenty-one modular layers.</Statement>
        <p className={`mt-6 ${LEDE}`}>
          Designed around replaceable saliva and breath sensor pods in the cap,
          a double-wall ceramic-lined core, and an optical scanner in the
          base—targeted for a port-free, wireless build.
        </p>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          <figure className="md:col-span-5 lg:col-span-4">
            <div className="w-full max-w-[300px] mx-auto">
              <Render
                src="/assets/work/osmolality-exploded.webp"
                alt="Exploded view of all 21 parts stacked vertically, from the dock to the display bezel."
                width={780}
                height={1200}
              />
            </div>
          </figure>
          <ol className="md:col-span-7 lg:col-span-8 divide-y divide-ink/10 border-t border-b border-ink/10">
            {CALLOUTS.map((part, i) => (
              <li key={part} className="py-4 grid grid-cols-[34px_1fr] gap-2 items-baseline">
                <span className={`${MONO_SMALL} tabular-nums`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className={TITLE}>{part}</h3>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section label="The base">
        <Statement as="h2">Check the mix before you drink.</Statement>
        <p className={`mt-6 ${LEDE}`}>
          Light sensors, six gold probes, and cloudiness optics in the base
          measure drink concentration, sugar, protein load, and mineral solids
          (TDS)—paired with formula profiles for leucine targets and a UV-C
          light that cleans the inside. Charged on a wireless pad.
        </p>
        <figure className="mt-12 max-w-[760px]">
          <Render
            src="/assets/work/osmolality-base.webp"
            alt="Cutaway of the base: spectrometer window with gold probe pins, the copper charging coil and dock."
            width={1680}
            height={1400}
          />
        </figure>
      </Section>

      <Section label="Specs">
        <Statement as="h2">Specifications.</Statement>
        <div className="mt-10 max-w-[720px]">
          <DetailRows rows={SPECS} />
        </div>
      </Section>

      <Section label="Reserve">
        <Statement as="h2">Get early access.</Statement>
        <div className="mt-8">
          <PrismaticActionLink href={`${SITE_URL}#act-reserve`} label="Reserve" />
        </div>
        <p className={`mt-8 max-w-[60ch] ${BODY}`}>
          Hardware architecture in active R&amp;D. Visuals and specifications
          reflect target design; displayed readings are modeled examples subject
          to engineering validation. Not a medical device.
        </p>
      </Section>

      <StudyFooter left="Osmolality⁺ — Precision Athlete Hydration" />
    </>
  );
}
