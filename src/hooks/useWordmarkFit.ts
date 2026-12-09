import { useEffect, type RefObject } from 'react';
import { HERO_CAP_HEIGHT_RATIO } from '../utils/carouselMath';

interface UseWordmarkFitOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  textRef: RefObject<HTMLParagraphElement | null>;
  baselineProbeRef: RefObject<HTMLSpanElement | null>;
  targetFontPx: number;
  maxCapHeadlineFontPx: number;
  stageScale: number;
  onCapHeightChange: (capHeight: number) => void;
}

export function useWordmarkFit({
  containerRef,
  textRef,
  baselineProbeRef,
  targetFontPx,
  maxCapHeadlineFontPx,
  stageScale,
  onCapHeightChange,
}: UseWordmarkFitOptions): void {
  useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    let lastFittedKey = '';
    let fitRafId: number | null = null;
    let cancelled = false;

    const fitCenteredWatermark = (force = false) => {
      const availableWidth = container.clientWidth;
      if (availableWidth <= 0) return;

      const key = `${availableWidth}|${targetFontPx.toFixed(2)}|${maxCapHeadlineFontPx.toFixed(2)}|${stageScale.toFixed(4)}`;
      if (!force && key === lastFittedKey) return;
      lastFittedKey = key;

      const currentSize =
        parseFloat(window.getComputedStyle(textEl).fontSize) || targetFontPx;
      const boxWidth = textEl.getBoundingClientRect().width;
      const sideBearingFactor = 0.082;
      const currentInkWidth = Math.max(
        1,
        boxWidth - sideBearingFactor * currentSize
      );

      const maxFitSize =
        Math.floor(currentSize * (availableWidth / currentInkWidth) * 100) /
        100;
      // Keep watermark letter cap height strictly smaller than the primary headline
      const headlineCapGuard =
        Math.floor(maxCapHeadlineFontPx * 0.88 * 100) / 100;
      const nextSize = Math.max(
        8,
        Math.min(targetFontPx, maxFitSize, headlineCapGuard)
      );

      const bottomPad = Math.max(8, Math.round(nextSize * 0.16));
      const extraTopGap = Math.max(10, Math.round(24 * stageScale));

      textEl.style.fontSize = `${nextSize}px`;
      textEl.style.marginLeft = '0px';
      textEl.style.marginRight = '0px';

      if (baselineProbeRef.current) {
        const pRect = textEl.getBoundingClientRect();
        const probeRect = baselineProbeRef.current.getBoundingClientRect();
        const descentPx = Math.max(0, pRect.bottom - probeRect.bottom);
        textEl.style.marginBottom = `${(bottomPad - descentPx).toFixed(2)}px`;
      }

      onCapHeightChange(
        nextSize * HERO_CAP_HEIGHT_RATIO + bottomPad + extraTopGap
      );
    };

    fitCenteredWatermark(true);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitCenteredWatermark(true);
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
              if (!cancelled) fitCenteredWatermark(false);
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
  }, [
    baselineProbeRef,
    containerRef,
    maxCapHeadlineFontPx,
    onCapHeightChange,
    stageScale,
    targetFontPx,
    textRef,
  ]);
}
