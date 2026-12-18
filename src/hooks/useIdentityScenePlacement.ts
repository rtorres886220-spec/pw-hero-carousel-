import { useLayoutEffect, type RefObject } from 'react';
import {
  computeIdentityScenePlacement,
  type IdentitySceneAnchors,
  type ScenePiecePlacement,
} from '../utils/identityScene';

interface IdentityScenePlacementOptions {
  /** Piece boxes, each holding its image */
  laptopRef: RefObject<HTMLDivElement | null>;
  devicesRef: RefObject<HTMLDivElement | null>;
  /** Hero text grid (lifted by scroll; its own transform is cancelled out) */
  typoGridRef: RefObject<HTMLDivElement | null>;
  /** Headline + offer row; its height is set by the hero's layout pass */
  topBlockRef: RefObject<HTMLDivElement | null>;
  conversionBlockRef: RefObject<HTMLDivElement | null>;
  headerRef: RefObject<HTMLElement | null>;
  stageScale: number;
  conversionScale: number;
  isPhoneLayout: boolean;
}

/**
 * Reads where the hero text sits at rest and places the two identity-scene
 * pieces in the free wall around it. Runs again whenever the text block,
 * header or offer change size, on resize, and once the fonts are in.
 */
export function useIdentityScenePlacement({
  laptopRef,
  devicesRef,
  typoGridRef,
  topBlockRef,
  conversionBlockRef,
  headerRef,
  stageScale,
  conversionScale,
  isPhoneLayout,
}: IdentityScenePlacementOptions): void {
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    let disposed = false;

    const measure = (): IdentitySceneAnchors | null => {
      const grid = typoGridRef.current;
      const offer = conversionBlockRef.current;
      const header = headerRef.current;
      const h1 = grid?.querySelector('h1');
      if (!grid || !offer || !header || !h1 || h1.children.length < 2) return null;
      const [eyebrow, price, body] = Array.from(offer.children);
      if (!eyebrow || !price || !body) return null;

      // Rects relative to the grid, then the grid's untransformed offset in
      // the hero frame: cancels the scroll lift and the sticky position.
      const g = grid.getBoundingClientRect();
      const ox = grid.offsetLeft - g.left;
      const oy = grid.offsetTop - g.top;
      const webRange = document.createRange();
      webRange.selectNodeContents(h1.children[0]);
      const web = webRange.getBoundingClientRect();
      const h = h1.getBoundingClientRect();
      const design = h1.children[1].getBoundingClientRect();
      const e = eyebrow.getBoundingClientRect();
      const p = price.getBoundingClientRect();
      const b = body.getBoundingClientRect();

      return {
        viewW: grid.offsetParent instanceof HTMLElement
          ? grid.offsetParent.clientWidth
          : window.innerWidth,
        headerBottom: header.offsetTop + header.offsetHeight,
        headlineLeft: h.left + ox,
        headlineBottom: h.bottom + oy,
        webRight: web.right + ox,
        designTop: design.top + oy,
        eyebrowLeft: e.left + ox,
        offerRight: Math.max(e.right, p.right) + ox,
        bodyTop: b.top + oy,
      };
    };

    const apply = (box: HTMLDivElement | null, p: ScenePiecePlacement) => {
      const img = box?.querySelector('img');
      if (!box || !img) return;
      if (!p.visible) {
        box.style.visibility = 'hidden';
        delete box.dataset.content;
        return;
      }
      const s = box.style;
      s.left = `${p.left.toFixed(2)}px`;
      s.top = `${p.top.toFixed(2)}px`;
      s.width = `${p.width.toFixed(2)}px`;
      s.height = `${p.height.toFixed(2)}px`;
      // Pick the file for the size it is shown at; srcset goes on only once
      // the size is known, so the browser fetches one file.
      img.sizes = `${Math.ceil(p.width)}px`;
      if (!img.getAttribute('srcset') && img.dataset.srcset) {
        img.srcset = img.dataset.srcset;
      }
      s.visibility = 'visible';
      const c = p.content;
      box.dataset.content = [c.left, c.top, c.right, c.bottom]
        .map((v) => v.toFixed(1))
        .join(',');
    };

    const place = () => {
      rafId = 0;
      if (disposed) return;
      const anchors = measure();
      if (!anchors) return;
      const placement = computeIdentityScenePlacement(anchors, {
        headlineScale: stageScale,
        conversionScale,
        isPhoneLayout,
      });
      apply(laptopRef.current, placement.laptop);
      apply(devicesRef.current, placement.devices);
    };
    const schedule = () => {
      if (!rafId && !disposed) rafId = window.requestAnimationFrame(place);
    };

    place();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    for (const el of [
      typoGridRef.current,
      topBlockRef.current,
      conversionBlockRef.current,
      headerRef.current,
      typoGridRef.current?.querySelector('h1') ?? null,
    ]) {
      if (el) observer?.observe(el);
    }
    window.addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule).catch(() => {});

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [
    laptopRef,
    devicesRef,
    typoGridRef,
    topBlockRef,
    conversionBlockRef,
    headerRef,
    stageScale,
    conversionScale,
    isPhoneLayout,
  ]);
}
