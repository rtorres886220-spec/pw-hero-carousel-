import { useMemo, type ReactNode } from 'react';

// Sub-pixel stepped text-shadow count for smooth continuous extrusion walls
const EXTRUSION_STEPS = 9;

interface Matte3DTextProps {
  children: ReactNode;
  trailing?: ReactNode;
  /** Uniform oblique horizontal extrusion behind the flat 2D face (in em, positive = right) */
  extrudeXEm: number;
  /** Uniform oblique vertical extrusion behind the flat 2D face (in em, positive = down) */
  extrudeYEm: number;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * Shaded warm satin-charcoal extrusion wall (darker than the uniform front face
 * for crisp separation, with subtle warm ambient bounce near the back seam).
 */
function sampleObliqueWallColor(t: number): string {
  if (t <= 0.8) {
    const k = t / 0.8;
    const r = lerpChannel(31, 20, k);
    const g = lerpChannel(29, 18, k);
    const b = lerpChannel(26, 16, k);
    return `rgb(${r}, ${g}, ${b})`;
  }
  const k = (t - 0.8) / 0.2;
  const r = lerpChannel(20, 28, k);
  const g = lerpChannel(18, 25, k);
  const b = lerpChannel(16, 21, k);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Renders flat, stationary 0°-tilt 2D display typography with a uniform oblique
 * 3D extrusion and warm two-layer sunlit linen cast shadow seated directly behind it.
 */
export default function Matte3DText({
  children,
  trailing,
  extrudeXEm,
  extrudeYEm,
}: Matte3DTextProps) {
  const extrusionShadow = useMemo(() => {
    const parts: string[] = [];
    for (let i = 1; i <= EXTRUSION_STEPS; i += 1) {
      const t = i / EXTRUSION_STEPS;
      const ox = (extrudeXEm * t).toFixed(4);
      const oy = (extrudeYEm * t).toFixed(4);
      parts.push(`${ox}em ${oy}em 0 ${sampleObliqueWallColor(t)}`);
    }
    return parts.join(', ');
  }, [extrudeXEm, extrudeYEm]);

  const wallShadow = useMemo(() => {
    const bx = extrudeXEm;
    const by = extrudeYEm;
    return [
      `${bx.toFixed(4)}em ${(by + 0.035).toFixed(4)}em 0.145em rgba(118, 100, 78, 0.24)`,
    ].join(', ');
  }, [extrudeXEm, extrudeYEm]);

  return (
    <span className="relative inline-block">
      <span
        aria-hidden="true"
        className="matte-3d-wall-shadow pointer-events-none select-none absolute inset-0 inline-block"
        style={{ textShadow: wallShadow }}
      >
        {children}
      </span>

      <span
        aria-hidden="true"
        className="matte-3d-extrude pointer-events-none select-none absolute inset-0 inline-block"
        style={{ textShadow: extrusionShadow }}
      >
        {children}
      </span>

      <span className="matte-3d-face relative inline-block">
        {children}
        {trailing}
      </span>
    </span>
  );
}
