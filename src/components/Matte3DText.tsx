import { useMemo, type ReactNode } from 'react';

interface Matte3DTextProps {
  children: ReactNode;
  trailing?: ReactNode;
  display?: 'block' | 'inline-block';
  className?: string;
  /** Uniform oblique horizontal extrusion behind the flat 2D face (in em, positive = right) */
  extrudeXEm: number;
  /** Uniform oblique vertical extrusion behind the flat 2D face (in em, positive = down) */
  extrudeYEm: number;
  /** Sub-pixel stepped text-shadow count for smooth continuous extrusion walls */
  steps?: number;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * Shaded warm satin-graphite extrusion wall (darker than the uniform front face
 * for crisp separation, with gentle warm plaster bounce near the back seam).
 */
function sampleObliqueWallColor(t: number): string {
  if (t <= 0.8) {
    const k = t / 0.8;
    const r = lerpChannel(31, 19, k);
    const g = lerpChannel(30, 18, k);
    const b = lerpChannel(28, 17, k);
    return `rgb(${r}, ${g}, ${b})`;
  }
  const k = (t - 0.8) / 0.2;
  const r = lerpChannel(19, 25, k);
  const g = lerpChannel(18, 23, k);
  const b = lerpChannel(17, 20, k);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Renders flat, stationary 0°-tilt 2D display typography with a uniform oblique
 * 3D extrusion and warm two-layer sunlit wall shadow seated directly behind it.
 */
export default function Matte3DText({
  children,
  trailing,
  display = 'inline-block',
  className = '',
  extrudeXEm,
  extrudeYEm,
  steps = 9,
}: Matte3DTextProps) {
  const displayClass = display === 'block' ? 'block' : 'inline-block';

  const extrusionShadow = useMemo(() => {
    const parts: string[] = [];
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const ox = (extrudeXEm * t).toFixed(4);
      const oy = (extrudeYEm * t).toFixed(4);
      parts.push(`${ox}em ${oy}em 0 ${sampleObliqueWallColor(t)}`);
    }
    return parts.join(', ');
  }, [extrudeXEm, extrudeYEm, steps]);

  const wallShadow = useMemo(() => {
    const bx = extrudeXEm;
    const by = extrudeYEm;
    return [
      `${(bx + 0.006).toFixed(4)}em ${(by + 0.008).toFixed(4)}em 0.018em rgba(56, 45, 34, 0.42)`,
      `${(bx + 0.026).toFixed(4)}em ${(by + 0.036).toFixed(4)}em 0.085em rgba(107, 91, 72, 0.25)`,
      `${(bx + 0.064).toFixed(4)}em ${(by + 0.088).toFixed(4)}em 0.20em rgba(115, 99, 80, 0.16)`,
    ].join(', ');
  }, [extrudeXEm, extrudeYEm]);

  return (
    <span className={`relative ${displayClass} ${className}`}>
      <span
        aria-hidden="true"
        className={`matte-3d-wall-shadow pointer-events-none select-none absolute inset-0 ${displayClass}`}
        style={{ textShadow: wallShadow }}
      >
        {children}
      </span>

      <span
        aria-hidden="true"
        className={`matte-3d-extrude pointer-events-none select-none absolute inset-0 ${displayClass}`}
        style={{ textShadow: extrusionShadow }}
      >
        {children}
      </span>

      <span className={`matte-3d-face relative ${displayClass}`}>
        {children}
        {trailing}
      </span>
    </span>
  );
}
