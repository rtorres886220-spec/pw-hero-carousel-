import { useEffect, type RefObject } from 'react';

interface UseWordmarkFitOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  textRef: RefObject<HTMLParagraphElement | null>;
  baselineProbeRef: RefObject<HTMLSpanElement | null>;
  onCapHeightChange: (capHeight: number) => void;
}

export function useWordmarkFit({
  containerRef,
  textRef,
  baselineProbeRef,
  onCapHeightChange,
}: UseWordmarkFitOptions): void {
  useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    let lastFittedWidth = -1;
    let fitRafId: number | null = null;
    let cancelled = false;

    const fitTextToFill = (force = false) => {
      const availableWidth = container.clientWidth;
      if (availableWidth <= 0) return;
      if (!force && availableWidth === lastFittedWidth) return;
      lastFittedWidth = availableWidth;

      const currentSize =
        parseFloat(window.getComputedStyle(textEl).fontSize) || 100;
      const boxWidth = textEl.getBoundingClientRect().width;
      const sideBearingFactor = 0.097;
      // Reserve right-side clearance so the final "O"'s 3D cutout edge never clips
      const extrudeRightFactor = 0.032;
      const currentInkWidth = Math.max(
        1,
        boxWidth - (sideBearingFactor - extrudeRightFactor) * currentSize
      );

      const nextSize =
        Math.floor(currentSize * (availableWidth / currentInkWidth) * 100) / 100;
      // Generous bottom breathing room so both the ~5px extrusion and soft warm cast shadow stay unclipped
      const cutoutBottomPad = Math.max(12, nextSize * 0.13);
      textEl.style.fontSize = `${nextSize}px`;
      textEl.style.marginLeft = `${-(0.073 * nextSize).toFixed(2)}px`;
      textEl.style.marginRight = `${-(0.024 * nextSize).toFixed(2)}px`;

      if (baselineProbeRef.current) {
        const pRect = textEl.getBoundingClientRect();
        const probeRect = baselineProbeRef.current.getBoundingClientRect();
        const descentPx = Math.max(0, pRect.bottom - probeRect.bottom);
        textEl.style.marginBottom = `${(cutoutBottomPad - descentPx).toFixed(2)}px`;
      }

      onCapHeightChange(nextSize * (112 / 163.6) + cutoutBottomPad);
    };

    fitTextToFill(true);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitTextToFill(true);
      });
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (fitRafId !== null) {
              window.cancelAnimationFrame(fitRafId);
            }
            fitRafId = window.requestAnimationFrame(() => {
              fitRafId = null;
              if (!cancelled) fitTextToFill(false);
            });
          })
        : null;
    observer?.observe(container);

    return () => {
      cancelled = true;
      if (fitRafId !== null) {
        window.cancelAnimationFrame(fitRafId);
      }
      observer?.disconnect();
    };
  }, [baselineProbeRef, containerRef, onCapHeightChange, textRef]);
}
