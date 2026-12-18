// Renders the hero identity-scene pieces to PNG (transparent, premultiplied
// edges resolved by the browser). Usage, with the repo root served on :4401:
//   node scripts/hero-scene/render.cjs [laptop,devices] [passes=512] [scale=3]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const names = (process.argv[2] || 'laptop,devices').split(',');
  const passes = process.argv[3] || '512';
  const scale = process.argv[4] || '3';
  const outDir = path.join(__dirname, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const n of names) {
    const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    await page.goto(`http://127.0.0.1:4401/scripts/hero-scene/index.html?c=${n}&p=${passes}&s=${scale}`);
    await page.waitForFunction(() => window.__done, null, { timeout: 0, polling: 500 });
    const err = await page.evaluate(() => window.__error);
    if (err) throw new Error(`${n}: ${err}`);
    const r = await page.evaluate(() => window.__result);
    const file = path.join(outDir, `${n}.png`);
    fs.writeFileSync(file, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(n, '->', file, `${r.passes} passes`);
    await page.close();
  }
  await browser.close();
})();
