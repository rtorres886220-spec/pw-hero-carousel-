/// <reference types="node" />
/**
 * Browser regression tests for interaction bugs that the unit tests can't see.
 * Runs against the production build: `npm run test:e2e` builds first, then this
 * file starts `vite preview` on its own port.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from 'playwright';
import { FIELD_NOTE_CARDS, WORK_PROJECTS } from '../src/data/studioData';
import { SHOWCASE_PAGES } from '../src/data/showcasePages';
import { SHOWCASE_SHEET_TEST_ID } from '../src/components/caseStudy/ShowcaseSheet';
import {
  computeUnifiedScrollMetrics,
  mapCardIndexToScrollY,
} from '../src/utils/carouselMath';

const PORT = 4317;
const BASE_URL = `http://127.0.0.1:${PORT}/`;
const DESKTOP = { width: 1440, height: 900 };

let server: ChildProcess;
let browser: Browser;

async function waitForServer(url: string, timeoutMs = 20_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`vite preview did not start at ${url}`);
}

// tsx compiles this file with esbuild's keepNames, which wraps named functions
// in `__name(...)`. Functions passed to page.evaluate run in the browser, where
// that helper does not exist, so define a no-op version there.
async function newContext(
  options: Parameters<Browser['newContext']>[0]
): Promise<BrowserContext> {
  const context = await browser.newContext(options);
  await context.addInitScript({ content: 'globalThis.__name = (fn) => fn;' });
  return context;
}

/** Resolves once scroll has stopped moving for 20 consecutive frames. */
async function waitForScrollSettled(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let lastY = -1;
        let stableFrames = 0;
        const tick = () => {
          const y = window.scrollY;
          const scrolling =
            document.documentElement.classList.contains('is-scrolling');
          stableFrames = y === lastY && !scrolling ? stableFrames + 1 : 0;
          lastY = y;
          if (stableFrames >= 20) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      })
  );
}

async function scrollToCard(page: Page, cardIndex: number): Promise<void> {
  const sectionTop = await page.evaluate(
    () => document.getElementById('studio-hero')!.offsetTop
  );
  const viewportHeight = await page.evaluate(() => window.innerHeight);
  const metrics = computeUnifiedScrollMetrics(viewportHeight, FIELD_NOTE_CARDS.length);
  const top = mapCardIndexToScrollY(cardIndex, sectionTop, metrics, FIELD_NOTE_CARDS.length);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await waitForScrollSettled(page);
}

async function openPage(viewport = DESKTOP): Promise<Page> {
  const context = await newContext({ viewport });
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#studio-hero');
  return page;
}

async function openContactModal(page: Page): Promise<void> {
  await page.click('button[aria-label="Contact"]');
  await page.waitForSelector('[role="dialog"]');
  await page.waitForFunction(() =>
    document.querySelector('[role="dialog"]')?.contains(document.activeElement)
  );
}

before(async () => {
  server = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
    { stdio: 'ignore' }
  );
  await waitForServer(BASE_URL);
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.kill();
});

test('an open dialog locks page scroll, and closing it restores scroll', async () => {
  const page = await openPage();
  await openContactModal(page);
  await page.mouse.move(100, 100);
  await page.mouse.wheel(0, 800);
  await waitForScrollSettled(page);
  assert.equal(await page.evaluate(() => window.scrollY), 0);

  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.mouse.wheel(0, 800);
  await page.waitForFunction(() => window.scrollY > 0);
  await page.context().close();
});

test('arrow keys with a modifier are left to the browser', async () => {
  const page = await openPage();
  const prevented = await page.evaluate(() =>
    ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'].map((mod) => {
      const ev = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        [mod]: true,
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(ev);
      return ev.defaultPrevented;
    })
  );
  assert.deepEqual(prevented, [false, false, false, false]);

  const pressPlainArrowLeft = () =>
    page.evaluate(() => {
      const ev = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(ev);
      return ev.defaultPrevented;
    });

  // On the hero the stack is out of view, so arrow keys stay with the page
  assert.equal(await pressPlainArrowLeft(), false);

  // Control: in the stack the plain key is handled by the carousel
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 1);
  assert.equal(await pressPlainArrowLeft(), true);
  await page.context().close();
});

test('opening and closing a dialog does not re-enable hidden carousel cards', async () => {
  const page = await openPage();
  // Two cards behind the front, so the front cards have exited and are hidden
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 3);

  const readCards = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('#field-notes-carousel button')
      ).map((b) => `${b.getAttribute('aria-label')}|tab=${b.tabIndex}|pe=${b.style.pointerEvents}`)
    );

  const beforeToggle = await readCards();
  assert.ok(
    beforeToggle.some((c) => c.includes('tab=-1')),
    'expected at least one hidden card before the toggle'
  );
  await page.evaluate(() =>
    document.querySelector<HTMLButtonElement>('button[aria-label="Contact"]')!.click()
  );
  await page.waitForSelector('[role="dialog"]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await waitForScrollSettled(page);
  assert.deepEqual(await readCards(), beforeToggle);
  await page.context().close();
});

test('hero keeps the desktop header and side-by-side columns (one-row header without section links, and stacked copy, on phones), $150 hierarchy, and centered watermark across viewports', async () => {
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1024, height: 620 },
    { width: 720, height: 900 },
    { width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    const page = await openPage(vp);
    await page.evaluate(() => document.fonts?.ready);
    await waitForScrollSettled(page);

    const report = await page.evaluate(() => {
      const mobileToggle = document.querySelector(
        'button[aria-controls="mobile-studio-nav"]'
      );
      const header = document.querySelector('header')!;
      const navButtons = Array.from(
        header.querySelectorAll<HTMLElement>('a, button')
      );
      const navRects = navButtons.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          text: (el.textContent || el.getAttribute('aria-label') || '').trim(),
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          centerY: (r.top + r.bottom) / 2,
          height: r.height,
        };
      });

      const h1 = document.querySelector<HTMLElement>('#studio-hero h1')!;
      const h1Rect = h1.getBoundingClientRect();
      const h1FontPx = parseFloat(getComputedStyle(h1).fontSize);

      const eyebrow = Array.from(
        document.querySelectorAll<HTMLElement>('#studio-hero p')
      ).find((p) => p.textContent?.trim() === 'LAUNCH SPECIAL')!;
      const priceEl = Array.from(
        document.querySelectorAll<HTMLElement>('#studio-hero p')
      ).find((p) => p.textContent?.trim() === '$150')!;
      const bodyEl = Array.from(
        document.querySelectorAll<HTMLElement>('#studio-hero p')
      ).find((p) =>
        p.textContent?.includes('Bespoke web design & development')
      )!;
      const conversionBlock = eyebrow.parentElement!;

      const eyebrowRect = eyebrow.getBoundingClientRect();
      const priceRect = priceEl.getBoundingClientRect();
      const conversionRect = conversionBlock.getBoundingClientRect();
      const priceFontPx = parseFloat(getComputedStyle(priceEl).fontSize);
      const bodyFontPx = parseFloat(getComputedStyle(bodyEl).fontSize);

      const stage = document.querySelector<HTMLElement>(
        '[aria-label="Featured Web Design Works"]'
      )!;
      const stageRect = stage.getBoundingClientRect();

      const watermark = Array.from(
        document.querySelectorAll<HTMLElement>('#studio-hero p')
      ).find((p) => p.textContent?.includes('PROMPTWORKS STUDIO'))!;
      const wmRect = watermark.getBoundingClientRect();
      const wmFontPx = parseFloat(getComputedStyle(watermark).fontSize);

      return {
        hasMobileToggle: Boolean(mobileToggle),
        minHeaderFontPx: Math.min(
          ...navButtons.map((el) =>
            parseFloat(getComputedStyle(el.querySelector('span') ?? el).fontSize)
          )
        ),
        docScrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        navCount: navRects.length,
        navRects,
        h1Rect: {
          left: h1Rect.left,
          right: h1Rect.right,
          top: h1Rect.top,
          bottom: h1Rect.bottom,
        },
        h1FontPx,
        conversionRect: {
          left: conversionRect.left,
          right: conversionRect.right,
          top: conversionRect.top,
          bottom: conversionRect.bottom,
        },
        eyebrowRect: {
          left: eyebrowRect.left,
          bottom: eyebrowRect.bottom,
        },
        priceRect: {
          left: priceRect.left,
          top: priceRect.top,
        },
        priceFontPx,
        bodyFontPx,
        stageRect: {
          top: stageRect.top,
          bottom: stageRect.bottom,
        },
        wmRect: {
          left: wmRect.left,
          right: wmRect.right,
          top: wmRect.top,
          bottom: wmRect.bottom,
        },
        wmFontPx,
      };
    });

    assert.equal(report.hasMobileToggle, false, `unexpected mobile toggle at ${vp.width}x${vp.height}`);
    assert.ok(
      report.docScrollWidth <= report.innerWidth + 1,
      `horizontal overflow at ${vp.width}x${vp.height}: ${report.docScrollWidth} > ${report.innerWidth}`
    );
    const isPhone = vp.width < 600;
    assert.equal(
      report.navCount,
      isPhone ? 3 : 6,
      `expected ${isPhone ? 3 : 6} header items at ${vp.width}x${vp.height}`
    );
    const noOverlapInRow = (row: typeof report.navRects, label: string) => {
      for (let i = 0; i < row.length; i += 1) {
        assert.ok(
          Math.abs(row[i].centerY - row[0].centerY) < 6,
          `header item "${row[i].text}" wrapped out of ${label} at ${vp.width}x${vp.height}`
        );
        if (i > 0) {
          assert.ok(
            row[i].left >= row[i - 1].right - 0.5,
            `header item "${row[i].text}" overlapped "${row[i - 1].text}" at ${vp.width}x${vp.height}`
          );
        }
      }
    };

    if (isPhone) {
      // Phones: contact, prices and signature on one row; no section links
      const [contact, prices, home] = report.navRects;
      noOverlapInRow([contact, prices, home], 'the header row');
      for (const item of [prices, home]) {
        assert.ok(
          item.height >= 44,
          `header item "${item.text}" tap target ${item.height}px < 44px at ${vp.width}x${vp.height}`
        );
      }
      assert.ok(
        report.minHeaderFontPx >= 11,
        `header text ${report.minHeaderFontPx}px < 11px at ${vp.width}x${vp.height}`
      );

      // Stacked hero: headline above the offer, both clear of the 3D strip
      assert.ok(
        report.conversionRect.top >= report.h1Rect.bottom - 1,
        `conversion block not below headline at ${vp.width}x${vp.height}`
      );
      assert.ok(
        report.h1Rect.right <= vp.width + 1,
        `headline overflowed at ${vp.width}x${vp.height}`
      );
      assert.ok(
        report.bodyFontPx >= 14,
        `body copy ${report.bodyFontPx}px < 14px at ${vp.width}x${vp.height}`
      );
    } else {
      // All 6 header items aligned on one horizontal row with no overlap
      noOverlapInRow(report.navRects, 'the header row');

      // Two-column hero stays side-by-side
      assert.ok(
        report.conversionRect.left >= report.h1Rect.right - 1,
        `conversion block stacked or overlapped headline at ${vp.width}x${vp.height}`
      );
      assert.ok(
        report.conversionRect.top < report.h1Rect.bottom,
        `conversion block dropped below headline at ${vp.width}x${vp.height}`
      );
    }
    assert.ok(
      report.conversionRect.bottom <= report.stageRect.top + 4,
      `conversion block collided with 3D strip at ${vp.width}x${vp.height}`
    );

    // $150 hierarchy & left-aligned conversion block
    assert.ok(
      Math.abs(report.priceRect.left - report.eyebrowRect.left) < 4,
      `$150 not left-aligned under LAUNCH SPECIAL at ${vp.width}x${vp.height}`
    );
    assert.ok(
      report.priceRect.top >= report.eyebrowRect.bottom - 2,
      `$150 not on standalone line below eyebrow at ${vp.width}x${vp.height}`
    );
    assert.ok(
      report.priceFontPx > report.bodyFontPx * (isPhone ? 2 : 2.5) &&
        report.priceFontPx <= report.h1FontPx * 1.15,
      `$150 font size hierarchy off at ${vp.width}x${vp.height}: price=${report.priceFontPx}, h1=${report.h1FontPx}`
    );

    // Centered watermark smaller than headline letter height and clear of 3D strip
    const wmCenterX = (report.wmRect.left + report.wmRect.right) / 2;
    assert.ok(
      Math.abs(wmCenterX - vp.width / 2) < 12,
      `watermark not centered at ${vp.width}x${vp.height}: center=${wmCenterX}`
    );
    assert.ok(
      report.wmRect.left >= -1 && report.wmRect.right <= vp.width + 1,
      `watermark overflowed horizontally at ${vp.width}x${vp.height}`
    );
    assert.ok(
      report.wmFontPx < report.h1FontPx,
      `watermark larger than headline at ${vp.width}x${vp.height}`
    );

    if (vp.width === 1440 && vp.height === 900) {
      assert.ok(
        report.priceFontPx >= 64 && report.priceFontPx <= 74,
        `expected desktop $150 in 64-74px, got ${report.priceFontPx}`
      );
      const wmCapHeight = report.wmFontPx * 0.71;
      assert.ok(
        wmCapHeight >= 50 && wmCapHeight <= 62,
        `expected desktop watermark cap height in 50-62px, got ${wmCapHeight}`
      );
    }

    await page.context().close();
  }
});

test('each hero project is a single keyboard stop', async () => {
  const page = await openPage();
  await waitForScrollSettled(page);
  const labels = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>('[aria-label="Featured Web Design Works"] button')
    )
      .filter((b) => b.tabIndex === 0)
      .map((b) => b.getAttribute('aria-label'))
  );
  assert.ok(labels.length > 0);
  assert.equal(new Set(labels).size, labels.length, `duplicate stops: ${labels.join(', ')}`);
  await page.context().close();
});

test('every project card in the carousel opens its own case study', async () => {
  const page = await openPage();

  for (const project of WORK_PROJECTS) {
    const cardIndex = FIELD_NOTE_CARDS.findIndex((c) => c.projectId === project.id);
    assert.ok(cardIndex >= 0, `${project.title} is missing from the carousel`);
    await scrollToCard(page, cardIndex);

    // A real mouse click, so hit-testing and pointer-events are exercised too
    await page
      .locator(`#field-notes-carousel button[aria-label$="${project.title}"]`)
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.locator('h2').innerText(), project.title);
    // The plate lays the project's own page out in full; its action opens the live page.
    const capture = SHOWCASE_PAGES[project.id];
    assert.ok(capture, `${project.title} has no full page`);
    const sheet = dialog.getByTestId(SHOWCASE_SHEET_TEST_ID);
    await sheet.waitFor();
    assert.equal(await sheet.locator('img').count(), capture.desktop.tiles.length);
    assert.equal(
      await dialog.getByRole('link', { name: project.link!.label }).getAttribute('href'),
      project.link!.href
    );
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await waitForScrollSettled(page);
  }
  await page.context().close();
});

test('single-light-source --sun drives headline/card shadows and freezes under reduced motion; the hero wall has no window shadow layers', async () => {
  const page = await openPage(DESKTOP);
  await page.evaluate(() => document.fonts?.ready);
  await waitForScrollSettled(page);

  const initialCheck = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const parseFirstShadowOffset = (shadowStr: string): [number, number] => {
      const match = shadowStr.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/);
      return match ? [parseFloat(match[1]), parseFloat(match[2])] : [0, 0];
    };

    const headlineLayer8 = document.querySelector<HTMLElement>(
      '.hero-3d-cast'
    )!;
    const stripCard = document.querySelector<HTMLElement>(
      '[aria-label="Featured Web Design Works"] > *'
    )!;
    const deckCard = document.querySelector<HTMLElement>(
      '#field-notes-carousel button:last-child'
    )!;

    return {
      sun: parseFloat(rootStyle.getPropertyValue('--sun').trim() || '0'),
      heroWindowLayers: document.querySelectorAll('#studio-hero [data-window-layer]').length,
      headlineShadow: parseFirstShadowOffset(getComputedStyle(headlineLayer8).textShadow),
      stripShadow: parseFirstShadowOffset(getComputedStyle(stripCard).boxShadow),
      deckShadow: parseFirstShadowOffset(getComputedStyle(deckCard).boxShadow),
    };
  });

  assert.equal(initialCheck.sun, 0);
  // The home hero's wall carries the identity scene instead of window shadows
  assert.equal(initialCheck.heroWindowLayers, 0);

  // Scroll to bottom of page -> --sun reaches 1 and all shadows shift down-left
  await page.evaluate(() => {
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, maxY);
  });
  await page.waitForFunction(
    () =>
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--sun') || '0'
      ) >= 0.99
  );

  const scrolledCheck = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const parseFirstShadowOffset = (shadowStr: string): [number, number] => {
      const match = shadowStr.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/);
      return match ? [parseFloat(match[1]), parseFloat(match[2])] : [0, 0];
    };

    const headlineLayer8 = document.querySelector<HTMLElement>(
      '.hero-3d-cast'
    )!;
    const stripCard = document.querySelector<HTMLElement>(
      '[aria-label="Featured Web Design Works"] > *'
    )!;
    const deckCard = document.querySelector<HTMLElement>(
      '#field-notes-carousel button:first-child'
    )!;

    return {
      sun: parseFloat(rootStyle.getPropertyValue('--sun').trim() || '0'),
      headlineShadow: parseFirstShadowOffset(getComputedStyle(headlineLayer8).textShadow),
      stripShadow: parseFirstShadowOffset(getComputedStyle(stripCard).boxShadow),
      deckShadow: parseFirstShadowOffset(getComputedStyle(deckCard).boxShadow),
    };
  });

  assert.ok(scrolledCheck.sun >= 0.99, `expected --sun=1 at bottom, got ${scrolledCheck.sun}`);

  // Headline and card shadows shift in the same down-left direction, max 6px
  const hlDx = scrolledCheck.headlineShadow[0] - initialCheck.headlineShadow[0];
  const hlDy = scrolledCheck.headlineShadow[1] - initialCheck.headlineShadow[1];
  assert.ok(hlDx < 0 && hlDy > 0, `headline shadow did not shift down-left: ${hlDx}, ${hlDy}`);
  assert.ok(Math.hypot(hlDx, hlDy) <= 6.1);

  const stripDx = scrolledCheck.stripShadow[0] - initialCheck.stripShadow[0];
  const stripDy = scrolledCheck.stripShadow[1] - initialCheck.stripShadow[1];
  assert.ok(stripDx < 0 && stripDy > 0, `strip card shadow did not shift down-left: ${stripDx}, ${stripDy}`);
  assert.ok(Math.hypot(stripDx, stripDy) <= 6.1);

  const deckDx = scrolledCheck.deckShadow[0] - initialCheck.deckShadow[0];
  const deckDy = scrolledCheck.deckShadow[1] - initialCheck.deckShadow[1];
  assert.ok(deckDx < 0 && deckDy > 0, `deck card shadow did not shift down-left: ${deckDx}, ${deckDy}`);
  assert.ok(Math.hypot(deckDx, deckDy) <= 6.1);

  await page.context().close();

  // Reduced-motion: --sun stays frozen at 0 on scroll
  const rmContext = await newContext({
    viewport: DESKTOP,
    reducedMotion: 'reduce',
  });
  const rmPage = await rmContext.newPage();
  await rmPage.goto(BASE_URL, { waitUntil: 'load' });
  await rmPage.waitForSelector('#studio-hero');
  await rmPage.evaluate(() => {
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, maxY);
  });
  await waitForScrollSettled(rmPage);
  const rmSun = await rmPage.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sun').trim() || '0')
  );
  assert.equal(rmSun, 0, 'expected --sun frozen at 0 under prefers-reduced-motion');
  await rmContext.close();
});

test('the identity scene on the hero wall never touches the hero text, at any screen size, and leaves with it on scroll', async () => {
  const sizes = [
    { width: 1440, height: 900, laptop: true },
    { width: 1920, height: 1080, laptop: true },
    { width: 1280, height: 720, laptop: true },
    { width: 1024, height: 768, laptop: true },
    { width: 768, height: 1024, laptop: true },
    { width: 390, height: 844, laptop: false },
    { width: 375, height: 667, laptop: false },
  ];
  for (const size of sizes) {
    const context = await newContext({ viewport: { width: size.width, height: size.height } });
    const page = await context.newPage();
    await page.goto(BASE_URL, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-identity-piece]')).every(
        (box) =>
          box.style.visibility === 'hidden' ||
          (box.dataset.content !== undefined &&
            (box.querySelector('img')?.naturalWidth ?? 0) > 0)
      )
    );
    const result = await page.evaluate(() => {
      type Box = { name: string; left: number; top: number; right: number; bottom: number };
      const toBox = (name: string, r: DOMRect): Box => ({
        name,
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
      });
      const pieces = Array.from(
        document.querySelectorAll<HTMLElement>('[data-identity-piece]')
      ).map((box) => {
        const img = box.querySelector('img')!;
        const shown = box.style.visibility !== 'hidden';
        const [left, top, right, bottom] = (box.dataset.content ?? '0,0,0,0')
          .split(',')
          .map(Number);
        return {
          name: box.dataset.identityPiece!,
          shown,
          decorative: img.alt === '' && getComputedStyle(img).pointerEvents === 'none',
          content: { name: box.dataset.identityPiece!, left, top, right, bottom },
        };
      });

      // Every piece of hero text, by its glyphs where the box is wider
      const hero = document.querySelector('#studio-hero')!;
      const text: Box[] = [];
      const header = hero.querySelector('header')!;
      header
        .querySelectorAll<HTMLElement>('a, button, svg')
        .forEach((el, i) => text.push(toBox(`header ${i}`, el.getBoundingClientRect())));
      const h1 = hero.querySelector('h1')!;
      // Headline lines: glyph run across, line box down (all caps, and the
      // text run's own box reaches well above the capitals)
      Array.from(h1.children).forEach((line, i) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        const run = range.getBoundingClientRect();
        const box = line.getBoundingClientRect();
        text.push({
          name: `headline line ${i + 1}`,
          left: run.left,
          right: run.right,
          top: box.top,
          bottom: box.bottom,
        });
      });
      const price = Array.from(hero.querySelectorAll('p')).find(
        (p) => p.textContent?.trim() === '$150'
      )!;
      Array.from(price.parentElement!.children).forEach((el, i) =>
        text.push(toBox(`offer ${i}`, el.getBoundingClientRect()))
      );
      const hits: string[] = [];
      for (const piece of pieces) {
        if (!piece.shown) continue;
        const c = piece.content;
        for (const t of text) {
          if (t.right <= t.left || t.bottom <= t.top) continue;
          if (c.left < t.right && c.right > t.left && c.top < t.bottom && c.bottom > t.top) {
            hits.push(`${piece.name} overlaps ${t.name}`);
          }
        }
      }
      return { pieces, hits, windowLayers: hero.querySelectorAll('[data-window-layer]').length };
    });

    const label = `${size.width}x${size.height}`;
    assert.deepEqual(result.hits, [], `${label}: ${result.hits.join(', ')}`);
    assert.equal(result.windowLayers, 0, label);
    const byName = Object.fromEntries(result.pieces.map((p) => [p.name, p]));
    assert.equal(byName.devices.shown, true, `${label}: devices piece shown`);
    assert.equal(byName.laptop.shown, size.laptop, `${label}: laptop piece shown`);
    for (const p of result.pieces) assert.equal(p.decorative, true, `${label}: ${p.name} decorative`);

    if (size.width === 1440) {
      // Scrolling into the darkroom: the scene fades out with the hero text
      await page.evaluate(() => window.scrollTo(0, Math.round(window.innerHeight * 0.6)));
      await waitForScrollSettled(page);
      const faded = await page.evaluate(() => ({
        text: parseFloat(
          (document.querySelector('#studio-hero h1')!.closest('.flex-1') as HTMLElement).style.opacity || '1'
        ),
        scene: Array.from(document.querySelectorAll<HTMLElement>('[data-identity-piece]')).map(
          (box) => parseFloat(box.style.opacity || '1')
        ),
      }));
      for (const o of faded.scene) {
        assert.ok(Math.abs(o - faded.text) < 0.01, `scene ${o} vs text ${faded.text}`);
      }
      assert.ok(faded.text < 0.05, `text should be gone, opacity ${faded.text}`);
    }
    await context.close();
  }
});

test('hidden stack cards are not keyboard stops while on the hero', async () => {
  const page = await openPage();
  await waitForScrollSettled(page);
  const tabbableStackCards = await page.evaluate(
    () =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('#field-notes-carousel button')
      ).filter((b) => b.tabIndex >= 0 || b.getAttribute('aria-hidden') !== 'true')
        .length
  );
  assert.equal(tabbableStackCards, 0);

  // Once in the stack, the front card is reachable again
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 1);
  const frontCard = await page.evaluate(() => {
    const cards = document.querySelectorAll<HTMLButtonElement>(
      '#field-notes-carousel button'
    );
    const front = cards[cards.length - 1];
    return { tab: front.tabIndex, hidden: front.getAttribute('aria-hidden') };
  });
  assert.deepEqual(frontCard, { tab: 0, hidden: null });
  await page.context().close();
});

test('the page behind an open dialog is inert, and is restored on close', async () => {
  const page = await openPage();
  await openContactModal(page);
  const heroInert = await page.evaluate(
    () => (document.getElementById('studio-hero')!.closest('[inert]') !== null)
  );
  assert.equal(heroInert, true);
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  const anyInert = await page.evaluate(() => document.querySelectorAll('[inert]').length);
  assert.equal(anyInert, 0);
  await page.context().close();
});

test('Back from the prices view returns to the previous scroll position', async () => {
  const page = await openPage();
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 2);
  const yBefore = await page.evaluate(() => window.scrollY);
  assert.ok(yBefore > 0);

  await page.click('header button:has-text("PRICES")');
  await page.waitForSelector('#prices-page');
  await page.goBack();
  await page.waitForSelector('#studio-hero');
  await page.waitForFunction((y) => Math.abs(window.scrollY - y) <= 2, yBefore);
  await page.context().close();
});

test('the contact form sends an inquiry and confirms it', async () => {
  const page = await openPage();
  let posted: Record<string, string> | null = null;
  await page.route('**/api/inquiries/notify', async (route) => {
    posted = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await openContactModal(page);
  const dialog = page.locator('[role="dialog"]');
  await dialog.getByLabel('Your name').fill('Ada Lovelace');
  await dialog.getByLabel('Email address').fill('ada@example.com');
  await dialog.getByLabel('What are you looking to build?').selectOption('Web application or dashboard');
  await dialog.getByLabel('When would you like to get started?').selectOption('Within 1–2 weeks');
  await dialog.getByLabel('Tell us a little about your project').fill('A launch page.');
  await dialog.getByRole('button', { name: 'Send Message' }).click();
  await dialog.getByText('Message received, Ada.').waitFor();
  assert.ok(posted);
  const body = posted as Record<string, string>;
  assert.equal(body.name, 'Ada Lovelace');
  assert.equal(body.email, 'ada@example.com');
  assert.equal(body.scope, 'Web application or dashboard');
  assert.equal(body.timeline, 'Within 1–2 weeks');
  assert.equal(body.message, 'A launch page.');
  assert.equal(body.website, '');
  assert.match(body.inquiryId, /^inq_\d+_/);
  await dialog.getByRole('button', { name: 'Back to Site' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.context().close();
});

test('the contact form checks fields first and reports a failed send', async () => {
  const page = await openPage();
  let requests = 0;
  await page.route('**/api/inquiries/notify', async (route) => {
    requests += 1;
    await route.fulfill({ status: 502, contentType: 'application/json', body: '{"ok":false}' });
  });
  await openContactModal(page);
  const dialog = page.locator('[role="dialog"]');
  await dialog.getByRole('button', { name: 'Send Message' }).click();
  assert.equal(await dialog.getByRole('alert').textContent(), 'Please enter your name.');
  await dialog.getByLabel('Your name').fill('Ada');
  await dialog.getByLabel('Email address').fill('not-an-email');
  await dialog.getByRole('button', { name: 'Send Message' }).click();
  assert.equal(await dialog.getByRole('alert').textContent(), 'Please enter a valid email address.');
  assert.equal(requests, 0);

  await dialog.getByLabel('Email address').fill('ada@example.com');
  await dialog.getByRole('button', { name: 'Send Message' }).click();
  await dialog.getByText("Your inquiry didn't go through").waitFor();
  assert.equal(requests, 1);
  assert.equal(await dialog.getByLabel('Your name').inputValue(), 'Ada');
  await page.context().close();
});

test('the contact form shows the server reason when it is rate limited', async () => {
  const page = await openPage();
  await page.route('**/api/inquiries/notify', async (route) => {
    await route.fulfill({
      status: 429,
      contentType: 'application/json',
      body: '{"ok":false,"error":"Too many inquiries sent recently. Please try again shortly."}',
    });
  });
  await openContactModal(page);
  const dialog = page.locator('[role="dialog"]');
  await dialog.getByLabel('Name').fill('Ada');
  await dialog.getByLabel('Email').fill('ada@example.com');
  await dialog.getByRole('button', { name: 'Send Message' }).click();
  await dialog.getByText('Too many inquiries sent recently.', { exact: false }).waitFor();
  await page.context().close();
});

test('on a phone the contact form fits and scrolls inside the window', async () => {
  const page = await openPage({ width: 390, height: 664 });
  await openContactModal(page);
  const fit = await page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>('[role="dialog"]')!;
    const r = panel.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      right: r.right,
      vh: window.innerHeight,
      vw: window.innerWidth,
      scrolls: panel.scrollHeight > panel.clientHeight,
    };
  });
  assert.ok(fit.top >= 0 && fit.bottom <= fit.vh, `panel ${fit.top}–${fit.bottom} in ${fit.vh}`);
  assert.ok(fit.right <= fit.vw);
  assert.equal(fit.scrolls, true);
  const send = page.locator('[role="dialog"]').getByRole('button', { name: 'Send Message' });
  await send.scrollIntoViewIfNeeded();
  assert.ok(await send.isVisible());
  await page.context().close();
});

test('on a phone the outer hero cards take turns with the inner ones on a timer, so every card appears', async () => {
  const page = await openPage({ width: 390, height: 844 });
  const seen = new Set<string>();
  const readVisible = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>(
          '[aria-label="Featured Web Design Works"] > *'
        )
      )
        .filter(
          (el) =>
            el.style.display === 'block' && parseFloat(el.style.opacity) > 0.9
        )
        .map((el) => el.querySelector('img')?.alt ?? '')
    );
  for (let i = 0; i < 14; i += 1) {
    for (const alt of await readVisible()) seen.add(alt);
    await page.waitForTimeout(500);
  }
  for (const alt of [
    'Terra Studio',
    'Aura Studio',
    'PromptWorks Studio Flagship',
    'OC Detailing',
  ]) {
    assert.ok(seen.has(alt), `"${alt}" never shown on a phone; saw ${[...seen].join(', ')}`);
  }
  await page.context().close();
});

test('the darkroom shows the front card name with a ™ and its discipline under the stack, hidden on the hero', async () => {
  for (const viewport of [DESKTOP, { width: 390, height: 750 }]) {
    const page = await openPage(viewport);
    const readCaption = () =>
      page.evaluate(() => {
        const el = Array.from(document.querySelectorAll('p')).find((p) =>
          p.querySelector('.trademark-mark')
        )!;
        // Front card: the visible, fully opaque card with the highest z-index
        const front = Array.from(
          document.querySelectorAll<HTMLElement>('#field-notes-carousel button')
        )
          .filter(
            (b) => b.style.display === 'block' && parseFloat(b.style.opacity) > 0.99
          )
          .sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
        const tagEl = el.querySelector<HTMLElement>('[data-caption-tag]')!;
        return {
          text: (el.textContent ?? '').replace(tagEl.textContent ?? '', ''),
          tag: tagEl.textContent,
          bottom: el.getBoundingClientRect().bottom,
          opacity: parseFloat(getComputedStyle(el).opacity),
          top: el.getBoundingClientRect().top,
          frontBottom: front ? front.getBoundingClientRect().bottom : null,
        };
      });

    const hero = await readCaption();
    assert.ok(hero.opacity < 0.01, `caption visible on the hero (${hero.opacity})`);

    for (const index of [FIELD_NOTE_CARDS.length - 1, FIELD_NOTE_CARDS.length - 2, 0]) {
      await scrollToCard(page, index);
      await page.waitForTimeout(150);
      const cap = await readCaption();
      assert.equal(cap.text, `${FIELD_NOTE_CARDS[index].title}™`);
      assert.equal(cap.tag, FIELD_NOTE_CARDS[index].tag);
      assert.ok(cap.bottom <= viewport.height, 'discipline line below the screen');
      assert.ok(cap.opacity > 0.95, `caption faint at card ${index}: ${cap.opacity}`);
      assert.ok(cap.frontBottom !== null && cap.top > cap.frontBottom, 'caption is not under the front card');
      assert.ok(cap.top < viewport.height, 'caption below the screen');
    }
    await page.context().close();
  }
});

test('hero text never overlaps a visible card at any point of the hero to darkroom scroll', async () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1713, height: 960 },
    { width: 1280, height: 720 },
    { width: 1024, height: 620 },
    { width: 390, height: 664 },
    { width: 360, height: 640 },
    { width: 844, height: 390 },
  ]) {
    const page = await openPage(viewport);
    await page.evaluate(() => document.fonts?.ready);
    const hits = await page.evaluate(async () => {
      const frame = () =>
        new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const section = document.getElementById('studio-hero')!;
      const span = Math.round(window.innerHeight * 1.95);
      const visibleOpacity = (el: Element) => {
        let o = 1;
        for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
          o *= parseFloat(cs.opacity);
        }
        return o;
      };
      const touches = (a: DOMRect, b: DOMRect) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const headline = section.querySelector('h1')!;
      const offer = Array.from(section.querySelectorAll('p')).find(
        (p) => p.textContent?.trim() === 'LAUNCH SPECIAL'
      )!.parentElement!;
      const cards = [
        ...Array.from(
          document.querySelectorAll('[aria-label="Featured Web Design Works"] > *')
        ),
        ...Array.from(document.querySelectorAll('#field-notes-carousel button')),
      ];
      const found: string[] = [];
      for (let t = 0; t <= 1.0001; t += 0.02) {
        window.scrollTo(0, section.offsetTop + Math.round(t * span));
        await frame();
        for (const text of [headline, offer]) {
          const textOpacity = visibleOpacity(text);
          if (textOpacity <= 0.01) continue;
          const tr = text.getBoundingClientRect();
          for (const card of cards) {
            if (visibleOpacity(card) <= 0.02) continue;
            if (touches(tr, card.getBoundingClientRect())) {
              found.push(
                `t=${t.toFixed(2)} ${text.tagName} (opacity ${textOpacity.toFixed(2)}) under ${card.getAttribute('aria-label') ?? 'strip card'}`
              );
              break;
            }
          }
        }
      }
      return found;
    });
    assert.deepEqual(hits, [], `${viewport.width}x${viewport.height}: ${hits.slice(0, 3).join('; ')}`);

    // At rest the text is fully visible
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitForScrollSettled(page);
    const restOpacity = await page.evaluate(() =>
      parseFloat(
        getComputedStyle(
          document.querySelector('#studio-hero h1')!.closest('.flex-1')!
        ).opacity
      )
    );
    assert.equal(restOpacity, 1, `hero text not fully visible at rest at ${viewport.width}x${viewport.height}`);
    await page.context().close();
  }
});

test('every hero strip card shown at rest sits whole inside the screen', async () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1713, height: 960 },
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    const page = await openPage(viewport);
    await waitForScrollSettled(page);
    const rects = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>(
          '[aria-label="Featured Web Design Works"] > *, #field-notes-carousel button'
        )
      )
        .filter((el) => {
          const cs = getComputedStyle(el);
          return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.02;
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right };
        })
    );
    assert.ok(rects.length >= 3, `only ${rects.length} cards visible at ${viewport.width}x${viewport.height}`);
    for (const r of rects) {
      assert.ok(
        r.left >= -0.5 && r.right <= viewport.width + 0.5,
        `card cut off at ${viewport.width}x${viewport.height}: ${r.left.toFixed(1)}-${r.right.toFixed(1)}`
      );
    }
    await page.context().close();
  }
});

test('hero strip cards keep their approved size at rest', async () => {
  // Owner's call (2026-12-12): the hero strip cards stay this size (the
  // larger strip from Round 19). A layout
  // change that shrinks them must fail here, not ship.
  const approved: [number, number, number, number][] = [
    // viewport w, h, card w, card h (display px)
    [1440, 900, 282.4, 158.8],
    [1920, 1080, 378.4, 212.8],
    [1280, 720, 250.4, 140.8],
    [1024, 768, 199.2, 112.0],
    [768, 1024, 188.3, 105.9],
    [390, 844, 123.8, 69.7],
  ];
  for (const [width, height, cardW, cardH] of approved) {
    const page = await openPage({ width, height });
    await waitForScrollSettled(page);
    const sizes = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>('[aria-label="Featured Web Design Works"] > *')
      )
        .filter((el) => {
          const cs = getComputedStyle(el);
          return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.02;
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height };
        })
    );
    assert.ok(sizes.length >= 2, `only ${sizes.length} strip cards visible at ${width}x${height}`);
    for (const s of sizes) {
      assert.ok(
        Math.abs(s.w - cardW) <= 1 && Math.abs(s.h - cardH) <= 1,
        `strip card at ${width}x${height} is ${s.w.toFixed(1)}x${s.h.toFixed(1)}, approved ${cardW}x${cardH}`
      );
    }
    await page.context().close();
  }
});

test('every project page opens in full, top to bottom, on desktop and phone', async () => {
  const views = [
    { viewport: DESKTOP, variant: 'desktop' as const },
    { viewport: { width: 390, height: 844 }, variant: 'phone' as const },
  ];
  for (const { viewport, variant } of views) {
    const page = await openPage(viewport);
    for (const project of WORK_PROJECTS) {
      const capture = SHOWCASE_PAGES[project.id]?.[variant];
      assert.ok(capture, `${project.title} has no ${variant} capture`);
      await scrollToCard(page, FIELD_NOTE_CARDS.findIndex((c) => c.projectId === project.id));
      await page
        .locator(`#field-notes-carousel button[aria-label$="${project.title}"]`)
        .click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await dialog.getByTestId(SHOWCASE_SHEET_TEST_ID).waitFor();
      // Walk the dialog down so every lazy tile has to load
      const result = await page.evaluate(async (testId) => {
        const d = document.querySelector<HTMLElement>('[role="dialog"]')!;
        for (let y = 0; y <= d.scrollHeight; y += 600) {
          d.scrollTop = y;
          await new Promise((r) => setTimeout(r, 30));
        }
        const sheet = d.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
        const imgs = [...sheet.querySelectorAll('img')];
        await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
        const slots = [...sheet.children]
          .filter((el) => el.tagName === 'DIV')
          .map((el) => el.getBoundingClientRect());
        const rect = sheet.getBoundingClientRect();
        return {
          srcs: imgs.map((img) => new URL(img.currentSrc).pathname),
          broken: imgs.filter((img) => !img.complete || img.naturalWidth === 0).length,
          maxSeam: Math.max(0, ...slots.slice(1).map((s, i) => Math.abs(s.top - slots[i].bottom))),
          ratio: rect.height / rect.width,
          sideways: d.scrollWidth > d.clientWidth,
        };
      }, SHOWCASE_SHEET_TEST_ID);
      const label = `${project.title} ${variant}`;
      assert.deepEqual(result.srcs, capture.tiles.map((t) => t.src), `${label} tiles`);
      assert.equal(result.broken, 0, `${label}: a tile did not load`);
      assert.ok(result.maxSeam < 0.01, `${label}: tiles do not meet (${result.maxSeam}px)`);
      const expected = capture.height / capture.width;
      assert.ok(
        Math.abs(result.ratio - expected) / expected < 0.002,
        `${label}: sheet is ${result.ratio.toFixed(4)} tall per width, page is ${expected.toFixed(4)}`
      );
      assert.equal(result.sideways, false, `${label}: the drawer scrolls sideways`);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      await waitForScrollSettled(page);
    }
    await page.context().close();
  }
});

/** Page scroll position of each darkroom card, front card first. */
async function darkroomCardStops(page: Page): Promise<number[]> {
  const { sectionTop, viewportHeight } = await page.evaluate(() => ({
    sectionTop: document.getElementById('studio-hero')!.offsetTop,
    viewportHeight: window.innerHeight,
  }));
  const count = FIELD_NOTE_CARDS.length;
  const metrics = computeUnifiedScrollMetrics(viewportHeight, count);
  return Array.from({ length: count }, (_, step) =>
    mapCardIndexToScrollY(count - 1 - step, sectionTop, metrics, count)
  );
}

/** Waits for the page to come to rest, including the settle onto a card. */
async function waitForRest(page: Page): Promise<number> {
  await waitForScrollSettled(page);
  await new Promise((r) => setTimeout(r, 250));
  await waitForScrollSettled(page);
  return page.evaluate(() => window.scrollY);
}

test('one mouse-wheel notch at a time walks the whole darkroom stack, both ways, and a nudge returns to the card', async () => {
  const page = await openPage();
  const stops = await darkroomCardStops(page);
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 1);
  await page.mouse.move(DESKTOP.width / 2, DESKTOP.height / 2);

  // Down: every notch moves on to the next card (it used to pull back)
  for (let step = 1; step < stops.length; step += 1) {
    await page.mouse.wheel(0, 100);
    assert.equal(await waitForRest(page), stops[step], `notch ${step} down`);
  }
  // Up again
  for (let step = stops.length - 2; step >= 0; step -= 1) {
    await page.mouse.wheel(0, -100);
    assert.equal(await waitForRest(page), stops[step], `notch back to card ${step}`);
  }
  // A small nudge (under the commit distance) settles back on the same card
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 3);
  await page.mouse.wheel(0, 30);
  assert.equal(await waitForRest(page), stops[2]);
  await page.mouse.wheel(0, -30);
  assert.equal(await waitForRest(page), stops[2]);

  // Page Down / Page Up step one card too
  await page.keyboard.press('PageDown');
  assert.equal(await waitForRest(page), stops[3]);
  await page.keyboard.press('PageUp');
  assert.equal(await waitForRest(page), stops[2]);

  // Arrow Up off the front card heads back into the hero and is not pulled back
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 1);
  await page.keyboard.press('ArrowUp');
  const afterArrow = await waitForRest(page);
  assert.ok(afterArrow < stops[0], `stayed at ${afterArrow}, front card is at ${stops[0]}`);
  await page.context().close();
});

test('on a phone, one short swipe in the darkroom moves to the next card', async () => {
  const context = await newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#studio-hero');
  const stops = await darkroomCardStops(page);
  await scrollToCard(page, FIELD_NOTE_CARDS.length - 1);
  const cdp = await context.newCDPSession(page);

  const swipe = async (dy: number) => {
    const x = 195;
    const y0 = dy < 0 ? 640 : 300;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= 10; i += 1) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y0 + (dy * i) / 10 }],
      });
      await new Promise((r) => setTimeout(r, 16));
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };

  for (let step = 1; step <= 2; step += 1) {
    await swipe(-220);
    assert.equal(await waitForRest(page), stops[step], `swipe ${step} up the page`);
  }
  await swipe(220);
  assert.equal(await waitForRest(page), stops[1], 'swipe back down the page');
  await context.close();
});

test('past the last card, the card turns into the closing Contact button, and back', async () => {
  const page = await openPage();
  const stops = await darkroomCardStops(page);
  await scrollToCard(page, 0);
  await page.mouse.move(DESKTOP.width / 2, DESKTOP.height / 2);

  // At the last card the button is not there and the card is
  const atCard = await page.evaluate(() => ({
    card: getComputedStyle(document.querySelector('#field-notes-carousel button')!).visibility,
    deck: getComputedStyle(document.querySelector('.closing-deck')!).display,
  }));
  assert.deepEqual(atCard, { card: 'visible', deck: 'none' });

  // One notch on settles at the end of the page, on the button
  await page.mouse.wheel(0, 100);
  const endY = await waitForRest(page);
  const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  assert.equal(endY, maxY);
  const atEnd = await page.evaluate(() => {
    const b = document.querySelector<HTMLButtonElement>('.closing-pill-live')!;
    const r = b.getBoundingClientRect();
    const deck = document.querySelector('.closing-deck')!.getBoundingClientRect();
    return {
      card: getComputedStyle(document.querySelector('#field-notes-carousel button')!).visibility,
      tab: b.tabIndex,
      hidden: b.getAttribute('aria-hidden'),
      centreOffsetX: Math.abs(r.x + r.width / 2 - innerWidth / 2),
      // It sits where the card was: centred on the card's box
      centreOffsetY: Math.abs(r.y + r.height / 2 - (deck.y + deck.height / 2)),
      height: r.height,
    };
  });
  assert.equal(atEnd.card, 'hidden');
  assert.equal(atEnd.tab, 0);
  assert.equal(atEnd.hidden, null);
  assert.ok(atEnd.centreOffsetX < 1, `button off centre by ${atEnd.centreOffsetX}px`);
  assert.ok(atEnd.centreOffsetY < 1, `button off the card's centre by ${atEnd.centreOffsetY}px`);
  assert.ok(atEnd.height >= 58, `button only ${atEnd.height}px tall`);

  // It opens the Contact window
  await page.click('.closing-pill-live');
  await page.waitForSelector('[role="dialog"]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'));

  // One notch back turns it into the last card again
  await page.mouse.wheel(0, -100);
  assert.equal(await waitForRest(page), stops[stops.length - 1]);
  const back = await page.evaluate(() => ({
    card: getComputedStyle(document.querySelector('#field-notes-carousel button')!).visibility,
    deck: getComputedStyle(document.querySelector('.closing-deck')!).display,
  }));
  assert.deepEqual(back, { card: 'visible', deck: 'none' });
  await page.context().close();
});

test('a case study shows the studio name on the right of its top bar, Close on the left', async () => {
  for (const viewport of [DESKTOP, { width: 390, height: 844 }]) {
    const page = await openPage(viewport);
    const project = WORK_PROJECTS[0];
    const cardIndex = FIELD_NOTE_CARDS.findIndex((c) => c.projectId === project.id);
    await scrollToCard(page, cardIndex);
    await page
      .locator(`#field-notes-carousel button[aria-label$="${project.title}"]`)
      .click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const bar = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]')!;
      const brand = d.querySelector('button[aria-label="Back to Showcase"]')!.getBoundingClientRect();
      const close = Array.from(d.querySelectorAll('button')).find((b) => b.textContent?.includes('Close'))!.getBoundingClientRect();
      return { brandRight: brand.right, closeLeft: close.left, width: innerWidth };
    });
    assert.ok(bar.brandRight > bar.width * 0.85, `studio name ends at ${bar.brandRight} of ${bar.width}`);
    assert.ok(bar.closeLeft < bar.width * 0.15, `Close starts at ${bar.closeLeft} of ${bar.width}`);
    await page.context().close();
  }
});

test('the header lists Studio, Prices, Services and Gallery, and Gallery is not marked current on the prices page', async () => {
  const page = await openPage();
  const links = await page.locator('nav[aria-label="Primary Navigation"] button').allInnerTexts();
  assert.deepEqual(links, ['STUDIO', 'SERVICES', 'GALLERY']);
  await page.click('button:has-text("PRICES")');
  await page.waitForSelector('#prices-page');
  const underlined = await page.evaluate(() =>
    Array.from(document.querySelectorAll('nav[aria-label="Primary Navigation"] button span span[aria-hidden="true"]')).length
  );
  assert.equal(underlined, 0);
  await page.context().close();
});
