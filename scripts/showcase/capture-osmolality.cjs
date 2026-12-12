// The six act frames of the Osmolality+ launch page (a pinned 3D scroll story, so there is
// no long page to capture), built from its own repo, at 2x. Stops are the acts its own
// acceptance tests inspect (smart-bottle- tests/site.cjs).
// Usage: (in smart-bottle-) npm ci && npx vite build
//        node scripts/showcase/capture-osmolality.cjs <smart-bottle-/dist> <outDir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DIST = path.resolve(process.argv[2] || '');
const OUT = process.argv[3];
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.hdr': 'application/octet-stream' };
const STOPS = [0.0, 0.25, 0.42, 0.63, 0.79, 1.0];
const VIEWS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, viewport] of Object.entries(VIEWS)) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('http://site.test/**', (route) => {
      let rel = decodeURIComponent(new URL(route.request().url()).pathname); if (rel.endsWith('/')) rel += 'index.html';
      const f = path.join(DIST, rel);
      if (!f.startsWith(DIST) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
      route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    await page.goto('http://site.test/index.html?test&fixdpr');
    await page.waitForFunction(() => window.__sb && window.__sb.ready, null, { timeout: 180000 });
    const mode = await page.evaluate(() => window.__sb.mode);
    await page.waitForTimeout(1200);
    for (let i = 0; i < STOPS.length; i++) {
      await page.evaluate((p) => window.__sb.goTo(p), STOPS[i]);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `${OUT}/osmolality-${name}-act${i + 1}.png` });
    }
    console.log(name, 'mode', mode, 'errors', errors.length ? errors : 'none');
    await ctx.close();
  }
  await browser.close();
})();
