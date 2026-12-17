import { useId, type CSSProperties } from 'react';

type PrismaticIconKind = 'mail' | 'arrow-right' | 'arrow-up-right';
type PrismaticSize = 'compact' | 'standard';

interface PrismaticOrbProps {
  icon: PrismaticIconKind;
  size: PrismaticSize;
  gradId: string;
  uiScale: number;
}

function RingLight() {
  return (
    <>
      <span className="closing-ring-a" />
      <span className="closing-ring-b" />
    </>
  );
}

/**
 * The orb: a black disc ringed by the same moving light as the darkroom's
 * closing Contact button (ClosingContactButton), at this size. --pill-u is the
 * unit the shared ring styles measure the line's width in.
 */
function PrismaticOrb({ icon, size, gradId, uiScale }: PrismaticOrbProps) {
  const baseOuter = size === 'compact' ? 19 : 22;
  const outerPx = Math.max(8, Math.round(baseOuter * uiScale * 100) / 100);
  const iconPx = Math.max(5, Math.round(9 * uiScale * 100) / 100);
  const ringUnitPx = Math.round(outerPx * 0.02 * 1000) / 1000;

  return (
    <span
      className="prism-orb relative inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden bg-black isolate"
      style={
        {
          width: `${outerPx}px`,
          height: `${outerPx}px`,
          '--pill-u': `${ringUnitPx}px`,
        } as CSSProperties
      }
    >
      <span aria-hidden="true" className="closing-orb-disc" />
      <span aria-hidden="true" className="closing-ring-spill">
        <RingLight />
      </span>
      <span aria-hidden="true" className="closing-ring-line">
        <RingLight />
      </span>

      <span className="relative z-10 inline-flex items-center justify-center">
        {icon === 'mail' ? (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:scale-105"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f4f3f7" />
                <stop offset="28%" stopColor="#dad9de" />
                <stop offset="56%" stopColor="#919097" />
                <stop offset="78%" stopColor="#c4c3ca" />
                <stop offset="100%" stopColor="#9a9a9c" />
              </linearGradient>
            </defs>
            <path
              d="M1.5 3.1C1.5 2.55 1.95 2.1 2.5 2.1H9.5C10.05 2.1 10.5 2.55 10.5 3.1V3.35L6 6.15L1.5 3.35V3.1Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M1.5 4.35V8.9C1.5 9.45 1.95 9.9 2.5 9.9H9.5C10.05 9.9 10.5 9.45 10.5 8.9V4.35L6.26 7C6.1 7.1 5.9 7.1 5.74 7L1.5 4.35Z"
              fill={`url(#${gradId})`}
            />
          </svg>
        ) : icon === 'arrow-right' ? (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:translate-x-[1px]"
          >
            <path
              d="M2.25 6H9.75M9.75 6L6.5 2.75M9.75 6L6.5 9.25"
              stroke="#f4f4f5"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:translate-x-[0.5px] group-hover:-translate-y-[0.5px]"
          >
            <path
              d="M3.25 8.75L8.75 3.25M8.75 3.25H4.25M8.75 3.25V7.75"
              stroke="#f4f4f5"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </span>
  );
}

interface PrismaticPillInnerProps {
  label: string;
  icon: PrismaticIconKind;
  size: PrismaticSize;
  gradId: string;
  uiScale: number;
  labelFontPx?: number;
}

function PrismaticPillInner({
  label,
  icon,
  size,
  gradId,
  uiScale,
  labelFontPx,
}: PrismaticPillInnerProps) {
  const isCompact = size === 'compact';
  const heightPx =
    Math.round((isCompact ? 25 : 32) * uiScale * 100) / 100;
  const gapPx = Math.round((isCompact ? 6 : 7.5) * uiScale * 100) / 100;
  const padLeftPx = Math.round((isCompact ? 2.5 : 3.5) * uiScale * 100) / 100;
  const padRightPx = Math.round((isCompact ? 10 : 13) * uiScale * 100) / 100;
  const sheenInsetPx = Math.round((isCompact ? 7 : 9) * uiScale * 100) / 100;
  const fontPx =
    labelFontPx ?? Math.round((isCompact ? 10.5 : 11) * uiScale * 100) / 100;
  const labelTracking = isCompact ? '0.03em' : '0.02em';

  return (
    <span
      className="prism-btn-body relative inline-flex items-center rounded-full overflow-hidden"
      style={{
        height: `${heightPx}px`,
        gap: `${gapPx}px`,
        paddingLeft: `${padLeftPx}px`,
        paddingRight: `${padRightPx}px`,
      }}
    >
      <span
        aria-hidden="true"
        className="prism-btn-sheen pointer-events-none absolute top-0 h-[1px] opacity-55 group-hover:opacity-85 transition-opacity duration-200"
        style={{
          left: `${sheenInsetPx}px`,
          right: `${sheenInsetPx}px`,
        }}
      />

      <PrismaticOrb icon={icon} size={size} gradId={gradId} uiScale={uiScale} />

      <span
        className="relative z-10 font-sans font-light text-white/92 group-hover:text-white transition-colors duration-200 leading-none whitespace-nowrap"
        style={{ fontSize: `${fontPx}px`, letterSpacing: labelTracking }}
      >
        {label}
      </span>
    </span>
  );
}

const PRISMATIC_INTERACTIVE_BASE_CLASS =
  "prism-btn-rim group relative inline-flex items-center rounded-full p-[1px] cursor-pointer select-none shrink-0 transition-transform duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 after:content-[''] after:absolute after:-inset-y-[10px] after:-inset-x-[4px]";

const PRISMATIC_INTERACTIVE_CLASS = `${PRISMATIC_INTERACTIVE_BASE_CLASS} focus-visible:ring-ink/45 focus-visible:ring-offset-daylight`;
const PRISMATIC_DARKROOM_CLASS = `${PRISMATIC_INTERACTIVE_BASE_CLASS} focus-visible:ring-white/50 focus-visible:ring-offset-darkroom`;

interface PrismaticContactButtonProps {
  onClick: () => void;
  uiScale?: number;
  labelFontPx?: number;
  tone?: 'daylight' | 'darkroom';
}

export default function PrismaticContactButton({
  onClick,
  uiScale = 1,
  labelFontPx,
  tone = 'daylight',
}: PrismaticContactButtonProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Contact"
      className={
        tone === 'darkroom'
          ? PRISMATIC_DARKROOM_CLASS
          : PRISMATIC_INTERACTIVE_CLASS
      }
    >
      <PrismaticPillInner
        label="Contact"
        icon="mail"
        size="compact"
        gradId={`prismIconGrad-${uid}`}
        uiScale={uiScale}
        labelFontPx={labelFontPx}
      />
    </button>
  );
}

interface PrismaticActionButtonProps {
  label: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  icon?: PrismaticIconKind;
  size?: PrismaticSize;
  ariaLabel?: string;
  uiScale?: number;
  labelFontPx?: number;
  tone?: 'daylight' | 'darkroom';
  /** -1 for a decorative copy (the hero CTA's wall reflection). */
  tabIndex?: number;
}

export function PrismaticActionButton({
  label,
  onClick,
  type = 'button',
  disabled,
  icon = 'arrow-right',
  size = 'standard',
  ariaLabel,
  uiScale = 1,
  labelFontPx,
  tabIndex,
  tone = 'daylight',
}: PrismaticActionButtonProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      tabIndex={tabIndex}
      className={`${tone === 'darkroom' ? PRISMATIC_DARKROOM_CLASS : PRISMATIC_INTERACTIVE_CLASS} disabled:opacity-60 disabled:cursor-default`}
    >
      <PrismaticPillInner
        label={label}
        icon={icon}
        size={size}
        gradId={`prismIconGrad-${uid}`}
        uiScale={uiScale}
        labelFontPx={labelFontPx}
      />
    </button>
  );
}

interface PrismaticActionLinkProps {
  href: string;
  label: string;
  icon?: PrismaticIconKind;
  size?: PrismaticSize;
  external?: boolean;
  uiScale?: number;
}

export function PrismaticActionLink({
  href,
  label,
  icon = 'arrow-up-right',
  size = 'standard',
  external = true,
  uiScale = 1,
}: PrismaticActionLinkProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={PRISMATIC_INTERACTIVE_CLASS}
    >
      <PrismaticPillInner
        label={label}
        icon={icon}
        size={size}
        gradId={`prismIconGrad-${uid}`}
        uiScale={uiScale}
      />
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}
