// Full-length captures of each page in public/assets/showcase, desktop (1440 px) and
// phone (390 px), both at 2x. Walks each page first so scroll reveals and canvases run.
// Usage: npx vite --port 3000   then   node scripts/showcase/capture-pages.cjs <outDir> [baseUrl] [pages]
const { chromium } = require('playwright');
const out = process.argv[2];
const base = process.argv[3] || 'http://localhost:3000';
const PAGES = (process.argv[4] || 'material,agentworks,libra,vidioai,sidekick').split(',');
const MODES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
(async () => {
  if (!out) throw new Error('usage: capture-pages.cjs <outDir> [baseUrl] [pages]');
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const name of PAGES) for (const [mode, opts] of Object.entries(MODES)) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => errors.push('FAILED ' + r.url().slice(0, 80)));
    page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 120)));
    await page.goto(`${base}/assets/showcase/${name}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    let height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 300) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(110);
      height = await page.evaluate(() => document.documentElement.scrollHeight);
    }
    await page.waitForTimeout(1800);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${name}-${mode}.png`, fullPage: true });
    console.log(name, mode, errors.length ? errors.slice(0, 4) : 'no errors');
    await ctx.close();
  }
  await browser.close();
})();
