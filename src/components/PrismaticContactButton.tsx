import { useId } from 'react';

interface PrismaticContactButtonProps {
  onClick: () => void;
}

export default function PrismaticContactButton({
  onClick,
}: PrismaticContactButtonProps) {
  const uid = useId().replace(/:/g, '');
  const iconGradId = `contactIconGrad-${uid}`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Contact"
      className="prism-btn-rim group relative inline-flex items-center rounded-full p-[1px] cursor-pointer select-none shrink-0 transition-transform duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/45"
    >
      <span className="prism-btn-body relative inline-flex items-center gap-[6px] h-[23px] pl-[2px] pr-[9px] rounded-full overflow-hidden">
        <span
          aria-hidden="true"
          className="prism-btn-sheen pointer-events-none absolute inset-x-[7px] top-0 h-[1px] opacity-55 group-hover:opacity-85 transition-opacity duration-200"
        />

        {/* Circular iridescent thin-film orb badge */}
        <span className="relative inline-flex items-center justify-center w-[19px] h-[19px] rounded-full shrink-0 overflow-hidden bg-[#060314] isolate">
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

          <span className="prism-orb-cap relative z-10 inline-flex items-center justify-center w-[16.5px] h-[16.5px] rounded-full">
            <svg
              width="9"
              height="9"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:scale-105"
            >
              <defs>
                <linearGradient id={iconGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="58%" stopColor="#e4e4e7" />
                  <stop offset="100%" stopColor="#9ca3af" />
                </linearGradient>
              </defs>
              <path
                d="M1.5 3.1C1.5 2.55 1.95 2.1 2.5 2.1H9.5C10.05 2.1 10.5 2.55 10.5 3.1V3.35L6 6.15L1.5 3.35V3.1Z"
                fill={`url(#${iconGradId})`}
              />
              <path
                d="M1.5 4.35V8.9C1.5 9.45 1.95 9.9 2.5 9.9H9.5C10.05 9.9 10.5 9.45 10.5 8.9V4.35L6.26 7C6.1 7.1 5.9 7.1 5.74 7L1.5 4.35Z"
                fill={`url(#${iconGradId})`}
              />
            </svg>
          </span>
        </span>

        <span className="relative z-10 text-[10px] font-medium tracking-[0.01em] text-white/92 group-hover:text-white transition-colors duration-200 leading-none">
          Contact
        </span>
      </span>
    </button>
  );
}
