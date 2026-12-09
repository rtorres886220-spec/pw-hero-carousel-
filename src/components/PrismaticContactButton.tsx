import { useId } from 'react';

type PrismaticIconKind = 'mail' | 'arrow-right' | 'arrow-up-right';
type PrismaticSize = 'compact' | 'standard';

interface PrismaticOrbProps {
  icon: PrismaticIconKind;
  size: PrismaticSize;
  gradId: string;
}

function PrismaticOrb({ icon, size, gradId }: PrismaticOrbProps) {
  const outerSize =
    size === 'compact' ? 'w-[19px] h-[19px]' : 'w-[22px] h-[22px]';
  const capSize =
    size === 'compact' ? 'w-[16.5px] h-[16.5px]' : 'w-[19px] h-[19px]';

  return (
    <span
      className={`relative inline-flex items-center justify-center ${outerSize} rounded-full shrink-0 overflow-hidden bg-[#060314] isolate`}
    >
      <span
        aria-hidden="true"
        className="prism-orb-ring animate-prism-orbit pointer-events-none absolute inset-0 rounded-full"
      />
      <span
        aria-hidden="true"
        className="prism-orb-interference animate-prism-orbit-slow pointer-events-none absolute inset-0 rounded-full opacity-65 mix-blend-screen"
      />
      <span
        aria-hidden="true"
        className="prism-orb-attenuation pointer-events-none absolute inset-0 rounded-full"
      />

      <span
        className={`prism-orb-cap relative z-10 inline-flex items-center justify-center ${capSize} rounded-full`}
      >
        {icon === 'mail' ? (
          <svg
            width="9"
            height="9"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:scale-105"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="58%" stopColor="#e4e4e7" />
                <stop offset="100%" stopColor="#9ca3af" />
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
            width="9"
            height="9"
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
            width="9"
            height="9"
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
}

function PrismaticPillInner({
  label,
  icon,
  size,
  gradId,
}: PrismaticPillInnerProps) {
  const bodySizeClass =
    size === 'compact'
      ? 'gap-[6px] h-[23px] pl-[2px] pr-[9px]'
      : 'gap-[8px] h-[30px] pl-[3.5px] pr-[14px]';
  const sheenInsetClass =
    size === 'compact' ? 'inset-x-[7px]' : 'inset-x-[9px]';
  const labelTextClass =
    size === 'compact'
      ? 'text-[10.5px] tracking-[0.03em]'
      : 'text-[11px] tracking-[0.02em]';

  return (
    <span
      className={`prism-btn-body relative inline-flex items-center ${bodySizeClass} rounded-full overflow-hidden`}
    >
      <span
        aria-hidden="true"
        className={`prism-btn-sheen pointer-events-none absolute ${sheenInsetClass} top-0 h-[1px] opacity-55 group-hover:opacity-85 transition-opacity duration-200`}
      />

      <PrismaticOrb icon={icon} size={size} gradId={gradId} />

      <span
        className={`relative z-10 font-mono ${labelTextClass} font-light text-white/92 group-hover:text-white transition-colors duration-200 leading-none whitespace-nowrap`}
      >
        {label}
      </span>
    </span>
  );
}

const PRISMATIC_INTERACTIVE_CLASS =
  "prism-btn-rim group relative inline-flex items-center rounded-full p-[1px] cursor-pointer select-none shrink-0 transition-transform duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45 focus-visible:ring-offset-2 focus-visible:ring-offset-daylight after:content-[''] after:absolute after:-inset-y-[8px] after:-inset-x-[3px]";

interface PrismaticContactButtonProps {
  onClick: () => void;
}

export default function PrismaticContactButton({
  onClick,
}: PrismaticContactButtonProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Contact"
      className={PRISMATIC_INTERACTIVE_CLASS}
    >
      <PrismaticPillInner
        label="Contact"
        icon="mail"
        size="compact"
        gradId={`prismIconGrad-${uid}`}
      />
    </button>
  );
}

interface PrismaticActionButtonProps {
  label: string;
  onClick: () => void;
  icon?: PrismaticIconKind;
  size?: PrismaticSize;
  ariaLabel?: string;
}

export function PrismaticActionButton({
  label,
  onClick,
  icon = 'arrow-right',
  size = 'standard',
  ariaLabel,
}: PrismaticActionButtonProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={PRISMATIC_INTERACTIVE_CLASS}
    >
      <PrismaticPillInner
        label={label}
        icon={icon}
        size={size}
        gradId={`prismIconGrad-${uid}`}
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
}

export function PrismaticActionLink({
  href,
  label,
  icon = 'arrow-up-right',
  size = 'standard',
  external = true,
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
      />
    </a>
  );
}
