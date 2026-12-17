// The three scroll films in public/assets/showcase/<page>/ (Ink, Fireworks after dark,
// Ink scroll-scrubbed). Each is one pinned canvas, so like Osmolality there is no long page
// to capture: this takes six act frames per page, desktop (1440 px) and phone (390 px),
// both at 2x, plus the carousel poster (the opening title frame at 1376 x 768, 2x).
// Stops are scroll fractions chosen so each act lands on one of the page's own captions.
// Usage: npx vite --port 3000   then   node scripts/showcase/capture-films.cjs <outDir> [baseUrl]
const { chromium } = require('playwright');
const out = process.argv[2];
const base = process.argv[3] || 'http://localhost:3000';
const FILMS = [
  { name: 'ink', page: 'ink', stops: [0, 0.1, 0.25, 0.4, 0.6, 0.85] },
  { name: 'fireworks', page: 'fireworks-after-dark', stops: [0, 0.2, 0.35, 0.55, 0.8, 0.9] },
  { name: 'ink-scrubbed', page: 'ink-scroll-scrubbed', stops: [0, 0.2, 0.4, 0.65, 0.82, 1] },
];
const MODES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  poster: { viewport: { width: 1376, height: 768 }, deviceScaleFactor: 2 },
};
(async () => {
  if (!out) throw new Error('usage: capture-films.cjs <outDir> [baseUrl]');
  const browser = await chromium.launch();
  for (const film of FILMS) for (const [mode, opts] of Object.entries(MODES)) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push('FAILED ' + r.url().slice(0, 80)));
    page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 120)));
    // networkidle: every frame has been fetched, so no act is caught on a placeholder frame
    await page.goto(`${base}/assets/showcase/${film.page}/index.html`, { waitUntil: 'networkidle', timeout: 300000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const stops = mode === 'poster' ? [0] : film.stops;
    for (let i = 0; i < stops.length; i++) {
      await page.evaluate((s) => scrollTo(0, s * (document.documentElement.scrollHeight - innerHeight)), stops[i]);
      await page.waitForTimeout(2000);
      const file = mode === 'poster' ? `${film.name}-poster.png` : `${film.name}-${mode}-act${i + 1}.png`;
      await page.screenshot({ path: `${out}/${file}` });
    }
    console.log(film.name, mode, errors.length ? errors.slice(0, 4) : 'no errors');
    await ctx.close();
  }
  await browser.close();
})();
