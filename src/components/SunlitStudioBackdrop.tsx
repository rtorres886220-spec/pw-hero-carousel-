import React, { useId } from 'react';

interface SunlitStudioBackdropProps {
  parallaxRef: React.RefObject<HTMLDivElement | null>;
}

const RIGHT_BRANCH_LEAVES: Array<[number, number, number, number, number]> = [
  // [x, y, rotateDeg, scale, opacity]
  [1410, 42, -148, 1.45, 0.92],
  [1325, 84, -122, 1.32, 0.88],
  [1245, 48, -162, 1.25, 0.82],
  [1175, 112, -134, 1.38, 0.9],
  [1092, 68, -155, 1.18, 0.78],
  [1028, 138, -128, 1.26, 0.84],
  [952, 96, -168, 1.05, 0.7],
  [1370, 178, -108, 1.52, 0.94],
  [1284, 192, -142, 1.36, 0.9],
  [1198, 224, -118, 1.42, 0.88],
  [1105, 245, -149, 1.28, 0.82],
  [1014, 272, -132, 1.22, 0.76],
  [922, 232, -158, 1.12, 0.68],
  [852, 286, -136, 1.02, 0.62],
  [1392, 312, -96, 1.48, 0.9],
  [1308, 338, -134, 1.38, 0.86],
  [1216, 362, -112, 1.34, 0.84],
  [1128, 396, -146, 1.24, 0.76],
  [1035, 418, -125, 1.14, 0.68],
  [1352, 464, -116, 1.42, 0.82],
  [1258, 492, -142, 1.32, 0.76],
  [1168, 528, -118, 1.18, 0.68],
  [1398, 588, -128, 1.36, 0.72],
  [1296, 622, -148, 1.22, 0.64],
  // Upper-center trailing canopy tips
  [842, 58, -146, 1.08, 0.56],
  [768, 114, -128, 0.96, 0.5],
  [688, 64, -158, 0.92, 0.44],
  [792, 198, -138, 1.04, 0.48],
];

const LEFT_CANOPY_LEAVES: Array<[number, number, number, number, number]> = [
  // [x, y, rotateDeg, scale, opacity]
  [76, 86, 38, 1.28, 0.72],
  [164, 134, 24, 1.18, 0.66],
  [248, 92, 48, 1.12, 0.58],
  [334, 152, 28, 1.06, 0.52],
  [112, 218, 16, 1.32, 0.68],
  [218, 248, 42, 1.2, 0.62],
  [316, 284, 22, 1.08, 0.52],
  [412, 206, 36, 0.96, 0.44],
  [64, 342, 28, 1.24, 0.62],
  [172, 376, 46, 1.14, 0.54],
  [274, 412, 18, 1.04, 0.46],
];

export default function SunlitStudioBackdrop({
  parallaxRef,
}: SunlitStudioBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const grainId = `paperGrain-${uid}`;
  const deepBlurId = `goboDeepBlur-${uid}`;
  const nearBlurId = `goboNearBlur-${uid}`;
  const leafShapeId = `botanicalLeaf-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0 overflow-hidden isolate"
    >
      {/* Layer 0: Warm Ivory Cotton-Paper Key Light & Sunlit Corridor */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 64% 62% at 38% 50%, #f6efe4 0%, #eee4d4 46%, #e1d4c1 84%, #d5c6b0 100%)',
        }}
      />

      {/* Directional Diagonal Afternoon Daylight Shaft & Shaded Perimeter */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(126deg, rgba(164, 146, 122, 0.34) 0%, rgba(255, 250, 242, 0.45) 28%, rgba(246, 238, 224, 0.22) 50%, rgba(182, 164, 140, 0.28) 76%, rgba(154, 136, 114, 0.42) 100%)',
        }}
      />

      {/* Layer 1: Tactile Cotton-Paper Mineral Grain & Fibers */}
      <svg
        className="absolute inset-0 w-full h-full block"
        preserveAspectRatio="none"
        style={{ mixBlendMode: 'multiply', opacity: 0.2 }}
      >
        <defs>
          <filter id={grainId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.65"
              numOctaves="4"
              seed="14"
              stitchTiles="stitch"
            />
            <feColorMatrix
              type="matrix"
              values="
                0.18 0 0 0 0.80
                0 0.16 0 0 0.77
                0 0 0.13 0 0.72
                0 0 0 0 1
              "
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter={`url(#${grainId})`} />
      </svg>

      {/* Layer 2: Optical Botanical Gobo & Window Shadow Projection */}
      <div
        ref={parallaxRef}
        className="absolute inset-[-8%]"
        style={{
          mixBlendMode: 'multiply',
          transformOrigin: 'center center',
        }}
      >
        {/* Deep Diagonal Window-Mullion & Outer Canopy Penumbra */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full block animate-gobo-sway-deep"
          style={{ opacity: 0.36 }}
        >
          <defs>
            <filter id={deepBlurId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>
          <g filter={`url(#${deepBlurId})`} fill="#736350">
            {/* Upper-Left Corner Shadow & Diagonal Mullion Bands */}
            <path d="M-120,-80 L250,-80 L40,260 L-120,380 Z" opacity="0.62" />
            <path d="M410,-100 L565,-110 L1210,960 L1035,980 Z" opacity="0.54" />
            <path d="M820,-100 L1560,-100 L1560,720 L1060,590 Z" opacity="0.52" />

            {/* Soft Diffuse Canopy Masses Under Foliage */}
            <ellipse cx="1160" cy="210" rx="250" ry="150" transform="rotate(-24 1160 210)" opacity="0.64" />
            <ellipse cx="1310" cy="430" rx="220" ry="140" transform="rotate(-32 1310 430)" opacity="0.58" />
            <ellipse cx="185" cy="235" rx="180" ry="105" transform="rotate(24 185 235)" opacity="0.48" />
          </g>
        </svg>

        {/* Distinct Pointed Botanical Leaf Branches (Soft Optical Penumbra) */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full block animate-gobo-sway-near"
          style={{ opacity: 0.44 }}
        >
          <defs>
            <filter id={nearBlurId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="11" />
            </filter>
            <path
              id={leafShapeId}
              d="M0,0 C20,-24 58,-24 86,0 C58,24 20,24 0,0 Z"
            />
          </defs>
          <g filter={`url(#${nearBlurId})`} fill="#6b5b48">
            {/* Branching Stems Sweeping In from Upper-Right & Upper-Left */}
            <path
              d="M1500,90 C1310,130 1135,215 960,340 C875,400 810,460 755,520"
              fill="none"
              stroke="#6b5b48"
              strokeWidth="11"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path
              d="M1480,295 C1325,290 1165,335 1020,425"
              fill="none"
              stroke="#6b5b48"
              strokeWidth="9"
              strokeLinecap="round"
              opacity="0.64"
            />
            <path
              d="M1260,155 C1120,120 970,135 820,200"
              fill="none"
              stroke="#6b5b48"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.52"
            />
            <path
              d="M-40,120 C115,170 245,245 365,345"
              fill="none"
              stroke="#6b5b48"
              strokeWidth="8"
              strokeLinecap="round"
              opacity="0.48"
            />

            {/* Clustered Pointed Foliage — Upper-Right & Mid-Right */}
            {RIGHT_BRANCH_LEAVES.map(([x, y, deg, s, op], idx) => (
              <use
                key={`r-${idx}`}
                href={`#${leafShapeId}`}
                transform={`translate(${x} ${y}) rotate(${deg}) scale(${s})`}
                opacity={op}
              />
            ))}

            {/* Scattered Organic Foliage — Upper-Left */}
            {LEFT_CANOPY_LEAVES.map(([x, y, deg, s, op], idx) => (
              <use
                key={`l-${idx}`}
                href={`#${leafShapeId}`}
                transform={`translate(${x} ${y}) rotate(${deg}) scale(${s})`}
                opacity={op}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
