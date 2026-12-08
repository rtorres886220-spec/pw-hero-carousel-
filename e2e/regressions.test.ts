/**
 * Browser regression tests for interaction bugs that the unit tests can't see.
 * Runs against the production build: `npm run test:e2e` builds first, then this
 * file starts `vite preview` on its own port.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright';
import { FIELD_NOTE_CARDS, WORK_PROJECTS } from '../src/data/studioData';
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

async function openPage(viewport = DESKTOP): Promise<Page> {
  const context = await browser.newContext({ viewport });
  // Field Notes stock photos are remote placeholders; keep tests offline-safe
  await context.route(/picsum\.photos/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#studio-hero');
  return page;
}

async function openContactModal(page: Page): Promise<void> {
  await page.click('button[aria-label="Contact"]');
  await page.waitForSelector('[role="dialog"]');
  await page.waitForTimeout(300);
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
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.scrollY), 0);

  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(400);
  assert.ok((await page.evaluate(() => window.scrollY)) > 0);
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

  // Control: the plain key is still handled by the carousel
  const plainPrevented = await page.evaluate(() => {
    const ev = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  assert.equal(plainPrevented, true);
  await page.context().close();
});

test('opening and closing a dialog does not re-enable hidden carousel cards', async () => {
  const page = await openPage();
  const sectionTop = await page.evaluate(
    () => document.getElementById('studio-hero')!.offsetTop
  );
  const metrics = computeUnifiedScrollMetrics(DESKTOP.height, FIELD_NOTE_CARDS.length);
  // Two cards behind the front, so the front cards have exited and are hidden
  const top = mapCardIndexToScrollY(
    FIELD_NOTE_CARDS.length - 3,
    sectionTop,
    metrics,
    FIELD_NOTE_CARDS.length
  );
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(600);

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
  await page.waitForTimeout(400);
  assert.deepEqual(await readCards(), beforeToggle);
  await page.context().close();
});

test('the mobile menu closes when the window grows to the desktop layout', async () => {
  const page = await openPage({ width: 390, height: 800 });
  await page.click('button[aria-controls="mobile-studio-nav"]');
  await page.waitForSelector('#mobile-studio-nav');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForSelector('#mobile-studio-nav', { state: 'detached' });

  const state = await page.evaluate(() => ({
    rootOverflow: document.documentElement.style.overflow,
    activeTag: document.activeElement?.tagName,
  }));
  assert.equal(state.rootOverflow, '');
  await page.keyboard.press('Tab');
  assert.notEqual(await page.evaluate(() => document.activeElement?.tagName), 'BODY');
  await page.context().close();
});

test('each hero project is a single keyboard stop', async () => {
  const page = await openPage();
  await page.waitForTimeout(300);
  const labels = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>('[aria-label="Featured Creative Agency Works"] button')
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
  const sectionTop = await page.evaluate(
    () => document.getElementById('studio-hero')!.offsetTop
  );
  const metrics = computeUnifiedScrollMetrics(DESKTOP.height, FIELD_NOTE_CARDS.length);

  for (const project of WORK_PROJECTS) {
    const cardIndex = FIELD_NOTE_CARDS.findIndex((c) => c.projectId === project.id);
    assert.ok(cardIndex >= 0, `${project.title} is missing from the carousel`);
    const top = mapCardIndexToScrollY(cardIndex, sectionTop, metrics, FIELD_NOTE_CARDS.length);
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await page.waitForTimeout(700);

    await page
      .locator(`#field-notes-carousel button[aria-label$="${project.title}"]`)
      .dispatchEvent('click');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.locator('h2').innerText(), project.title);
    assert.equal(
      await dialog.locator('a[target="_blank"]').getAttribute('href'),
      project.link?.href
    );
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await page.waitForTimeout(300);
  }
  await page.context().close();
});
