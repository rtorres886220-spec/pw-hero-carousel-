import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useDialogA11y } from '../hooks/useDialogA11y';
import {
  computeLightboxFlipDelta,
  computeLightboxTargetFrame,
  type CardRectSnapshot,
} from '../utils/carouselMath';

export interface LightboxImageItem {
  id: string;
  title: string;
  image: string;
  fallbackGradient: string;
}

export type LightboxBackdropTone = 'daylight' | 'darkroom';

interface FieldNoteLightboxProps {
  items: readonly LightboxImageItem[];
  activeIndex: number;
  direction: -1 | 0 | 1;
  originSnapshot: CardRectSnapshot | null;
  backdropTone: LightboxBackdropTone;
  failedImages: Record<string, boolean>;
  onImageError: (id: string) => void;
  onStep: (delta: -1 | 1) => void;
  getReturnSnapshot: (index: number) => CardRectSnapshot | null;
  onCloseComplete: (closedIndex: number) => void;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const OPEN_DURATION_S = 0.46;
const CLOSE_DURATION_S = 0.38;
const REDUCED_DURATION_S = 0.16;

export default function FieldNoteLightbox({
  items,
  activeIndex,
  direction,
  originSnapshot,
  backdropTone,
  failedImages,
  onImageError,
  onStep,
  getReturnSnapshot,
  onCloseComplete,
}: FieldNoteLightboxProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeFinishedRef = useRef<boolean>(false);
  const closingIndexRef = useRef<number>(activeIndex);

  const [phase, setPhase] = useState<'opening' | 'open' | 'closing'>('opening');
  const [returnSnapshot, setReturnSnapshot] = useState<CardRectSnapshot | null>(
    null
  );
  const [viewport, setViewport] = useState<{ width: number; height: number }>(
    () => ({
      width: typeof window !== 'undefined' ? window.innerWidth : 1440,
      height: typeof window !== 'undefined' ? window.innerHeight : 900,
    })
  );

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const targetFrame = useMemo(
    () => computeLightboxTargetFrame(viewport.width, viewport.height, 16 / 10, 12),
    [viewport.height, viewport.width]
  );

  const originDelta = useMemo(
    () => computeLightboxFlipDelta(originSnapshot, targetFrame),
    [originSnapshot, targetFrame]
  );

  const returnDelta = useMemo(
    () => computeLightboxFlipDelta(returnSnapshot, targetFrame),
    [returnSnapshot, targetFrame]
  );

  const finishClose = useCallback(() => {
    if (closeFinishedRef.current) return;
    closeFinishedRef.current = true;
    onCloseComplete(closingIndexRef.current);
  }, [onCloseComplete]);

  const requestClose = useCallback(() => {
    if (phase === 'closing') return;
    closingIndexRef.current = activeIndex;
    const latest = getReturnSnapshot(activeIndex);
    setReturnSnapshot(latest);
    setPhase('closing');
  }, [activeIndex, getReturnSnapshot, phase]);

  // Safety fallback in case an interrupted animation skips onAnimationComplete
  useEffect(() => {
    if (phase !== 'closing') return;
    const timeoutMs = prefersReducedMotion
      ? Math.round(REDUCED_DURATION_S * 1000) + 120
      : Math.round(CLOSE_DURATION_S * 1000) + 160;
    const id = window.setTimeout(finishClose, timeoutMs);
    return () => window.clearTimeout(id);
  }, [finishClose, phase, prefersReducedMotion]);

  useDialogA11y(true, dialogRef, requestClose);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'closing') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        onStep(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        onStep(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStep, phase]);

  const activeItem = items[activeIndex];
  if (!activeItem || typeof document === 'undefined') {
    return null;
  }

  const isClosing = phase === 'closing';
  const useSpatialOpen = !prefersReducedMotion && originDelta !== null;
  const useSpatialClose = !prefersReducedMotion && returnDelta !== null;

  const initialFrameState = useSpatialOpen
    ? {
        x: originDelta.translateX,
        y: originDelta.translateY,
        scaleX: originDelta.scaleX,
        scaleY: originDelta.scaleY,
        opacity: 1,
      }
    : {
        x: 0,
        y: 0,
        scaleX: prefersReducedMotion ? 1 : 0.94,
        scaleY: prefersReducedMotion ? 1 : 0.94,
        opacity: 0,
      };

  const animateFrameState = isClosing
    ? useSpatialClose
      ? {
          x: returnDelta.translateX,
          y: returnDelta.translateY,
          scaleX: returnDelta.scaleX,
          scaleY: returnDelta.scaleY,
          opacity: 1,
        }
      : {
          x: 0,
          y: 0,
          scaleX: prefersReducedMotion ? 1 : 0.94,
          scaleY: prefersReducedMotion ? 1 : 0.94,
          opacity: 0,
        }
    : {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
      };

  const frameDuration = prefersReducedMotion
    ? REDUCED_DURATION_S
    : isClosing
      ? useSpatialClose
        ? CLOSE_DURATION_S
        : 0.28
      : OPEN_DURATION_S;

  const veilColor =
    backdropTone === 'daylight'
      ? 'rgba(17, 17, 17, 0.56)'
      : 'rgba(0, 0, 0, 0.86)';

  const imageFailed = Boolean(failedImages[activeItem.id]);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={activeItem.title}
      tabIndex={-1}
      onClick={requestClose}
      className="fixed inset-0 z-[100] select-none focus:outline-none cursor-zoom-out"
    >
      {/* Adaptive Atmospheric Backdrop Veil */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: isClosing ? 0 : 1 }}
        transition={{
          duration: prefersReducedMotion
            ? REDUCED_DURATION_S
            : isClosing
              ? CLOSE_DURATION_S * 0.88
              : OPEN_DURATION_S * 0.9,
          ease: EDITORIAL_EASE,
        }}
        className="absolute inset-0 backdrop-blur-md"
        style={{ backgroundColor: veilColor }}
      />

      {/* Centered Framed Image Plate (zero text, zero controls) */}
      <motion.div
        initial={initialFrameState}
        animate={animateFrameState}
        transition={{
          duration: frameDuration,
          ease: EDITORIAL_EASE,
        }}
        onAnimationComplete={() => {
          if (isClosing) {
            finishClose();
          } else if (phase === 'opening') {
            setPhase('open');
          }
        }}
        onClick={(e) => e.stopPropagation()}
        className="fixed overflow-hidden cursor-default"
        style={{
          left: `${targetFrame.left}px`,
          top: `${targetFrame.top}px`,
          width: `${targetFrame.width}px`,
          height: `${targetFrame.height}px`,
          borderRadius: `${targetFrame.borderRadius}px`,
          transformOrigin: 'center center',
          background: activeItem.fallbackGradient,
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.56)',
          outline: '1px solid rgba(255, 255, 255, 0.08)',
          outlineOffset: '-1px',
          willChange: 'transform, opacity',
        }}
      >
        <AnimatePresence initial={false} mode="sync" custom={direction}>
          <motion.div
            key={activeItem.id}
            custom={direction}
            variants={{
              enter: (dir: -1 | 0 | 1) => ({
                opacity: dir === 0 ? 1 : 0,
                x: prefersReducedMotion || dir === 0 ? 0 : dir * 28,
              }),
              center: { opacity: 1, x: 0 },
              exit: (dir: -1 | 0 | 1) => ({
                opacity: 0,
                x: prefersReducedMotion || dir === 0 ? 0 : dir * -28,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: prefersReducedMotion ? 0.14 : 0.28,
              ease: EDITORIAL_EASE,
            }}
            className="absolute inset-0 w-full h-full"
            style={{ background: activeItem.fallbackGradient }}
          >
            {!imageFailed && (
              <img
                src={activeItem.image}
                alt={activeItem.title}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => onImageError(activeItem.id)}
                className="w-full h-full object-cover block select-none"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Smooth depth-scrim clear on open & restore on close */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: originSnapshot?.scrimAlpha ?? 0 }}
          animate={{
            opacity: isClosing ? (returnSnapshot?.scrimAlpha ?? 0) : 0,
          }}
          transition={{
            duration: prefersReducedMotion
              ? REDUCED_DURATION_S
              : isClosing
                ? CLOSE_DURATION_S * 0.92
                : OPEN_DURATION_S * 0.88,
            ease: EDITORIAL_EASE,
          }}
          className="absolute inset-0 bg-black pointer-events-none"
        />
      </motion.div>
    </div>,
    document.body
  );
}
