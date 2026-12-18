import type { ReactNode, RefObject } from 'react';

interface SunlitStudioBackdropProps {
  containerRef?: RefObject<HTMLDivElement | null>;
  /**
   * The room is scaled every frame (hero camera push): keep it on its own
   * compositor layer so that scale never repaints the room.
   */
  layered?: boolean;
  /** Extra wall layers, painted over the paper (the hero's identity scene). */
  children?: ReactNode;
}

/**
 * The daylight wall of the home hero and the case-study drawer: warm-white
 * paper lit from the upper right (key light + daylight shaft) under a fine
 * linen grain. The prices page paints the same light (`.prices-wall`).
 */
export default function SunlitStudioBackdrop({
  containerRef,
  layered = false,
  children,
}: SunlitStudioBackdropProps) {
  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none z-0 overflow-hidden isolate${
        layered ? ' will-change-transform' : ''
      }`}
    >
      <div className="backdrop-paper-keylight absolute inset-0" />
      <div className="backdrop-daylight-shaft absolute inset-0" />
      <div className="backdrop-paper-grain absolute inset-0" />
      {children}
    </div>
  );
}
