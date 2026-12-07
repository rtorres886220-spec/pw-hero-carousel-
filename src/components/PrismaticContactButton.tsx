import React, { useId } from 'react';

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
      className="group relative inline-flex items-center rounded-full p-[1px] cursor-pointer select-none shrink-0 transition-transform duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/45"
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.18) 28%, rgba(255,255,255,0.06) 62%, rgba(255,255,255,0.38) 100%)',
        boxShadow:
          '0 4px 12px rgba(0, 0, 0, 0.22), 0 1px 3px rgba(0, 0, 0, 0.16), inset 0 0.5px 0 rgba(255, 255, 255, 0.35)',
      }}
    >
      {/* Inner Obsidian Glass Pill Body */}
      <span
        className="relative inline-flex items-center gap-[6px] h-[23px] pl-[2px] pr-[9px] rounded-full overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, #1b1c20 0%, #0d0e11 48%, #050507 100%)',
          boxShadow:
            'inset 0 1px 0.75px rgba(255, 255, 255, 0.16), inset 0 -1px 1px rgba(255, 255, 255, 0.05)',
        }}
      >
        {/* Subtle horizontal specular sheen across top of pill */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[7px] top-0 h-[1px] opacity-55 group-hover:opacity-85 transition-opacity duration-200"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.4) 35%, rgba(255,255,255,0.14) 75%, rgba(255,255,255,0) 100%)',
          }}
        />

        {/* Circular Chromatic Orb Badge */}
        <span className="relative inline-flex items-center justify-center w-[19px] h-[19px] rounded-full shrink-0 overflow-hidden">
          {/* Ultra-Tight Micro Halo Confined to Ring Edge */}
          <span
            aria-hidden="true"
            className="animate-prism-orbit pointer-events-none absolute inset-0 rounded-full opacity-45 blur-[0.75px]"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(255,108,45,0.95) 0deg, rgba(255,214,130,0.9) 28deg, rgba(255,255,255,0.95) 48deg, rgba(56,189,248,0.9) 82deg, rgba(20,184,166,0.45) 118deg, rgba(10,12,16,0) 155deg, rgba(168,85,247,0.75) 215deg, rgba(59,130,246,0.8) 252deg, rgba(255,255,255,0.8) 285deg, rgba(251,146,60,0.6) 322deg, rgba(255,108,45,0.95) 360deg)',
            }}
          />

          {/* Crisp Hairline Prismatic Ring */}
          <span
            aria-hidden="true"
            className="animate-prism-orbit pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, #ff6a2b 0deg, #ffd27d 30deg, #ffffff 52deg, #38bdf8 86deg, #0ea5e9 112deg, rgba(255,255,255,0.12) 152deg, rgba(255,255,255,0.06) 190deg, #a855f7 224deg, #3b82f6 258deg, #ffffff 292deg, #fb923c 330deg, #ff6a2b 360deg)',
            }}
          />

          {/* Secondary Counter-Glint Specular Layer */}
          <span
            aria-hidden="true"
            className="animate-prism-orbit-slow pointer-events-none absolute inset-0 rounded-full opacity-55 mix-blend-screen"
            style={{
              background:
                'conic-gradient(from 140deg, rgba(255,255,255,0) 0deg, rgba(255,255,255,0.85) 24deg, rgba(34,211,238,0.5) 50deg, rgba(255,255,255,0) 90deg, rgba(255,255,255,0) 360deg)',
            }}
          />

          {/* Dark Recessed Metallic Center Cap (leaves ~0.75px tight thin ring) */}
          <span
            className="relative z-10 inline-flex items-center justify-center w-[17.5px] h-[17.5px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 38% 28%, #2a2c32 0%, #141519 48%, #07080a 100%)',
              boxShadow:
                'inset 0 0.75px 0.75px rgba(255, 255, 255, 0.2), inset 0 -1px 1.25px rgba(0, 0, 0, 0.9)',
            }}
          >
            {/* Glossy Metallic Contact Envelope Icon */}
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

        {/* Crisp Lit Label */}
        <span className="relative z-10 text-[10px] font-medium tracking-[0.01em] text-white/92 group-hover:text-white transition-colors duration-200 leading-none">
          Contact
        </span>
      </span>
    </button>
  );
}
