import { chromium } from 'playwright';
const SP='/tmp/claude-0/s/502538635070/scratchpad';
(async () => {
  const b = await chromium.launch();
  // 1. prices seam on real scroll (phone)
  let c = await b.newContext({ viewport: { width: 390, height: 844 } }); let p = await c.newPage();
  await p.goto('http://127.0.0.1:4400/#prices'); await p.waitForTimeout(1500);
  await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(800);
  await p.screenshot({ path: `${SP}/shots/v-phone-prices-scrolled.png` });
  console.log('backdrop', await p.evaluate(() => { const s = document.querySelector('#prices-page')!; return [...s.children].slice(0,1).map(e => { const cs = getComputedStyle(e); return [e.className.toString().slice(0,80), cs.position, e.getBoundingClientRect().height]; }); }));
  await c.close();
  // 2. desktop: hero strip project drawer (Terra) + keyboard into darkroom
  c = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await c.newPage();
  await p.goto('http://127.0.0.1:4400/'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'SPATIAL — Terra Studio' }).click(); await p.waitForTimeout(900);
  await p.screenshot({ path: `${SP}/shots/v-desk-drawer-terra.png` });
  console.log('terra drawer h2', await p.locator('[role=dialog] h2').first().innerText().catch(() => 'none'), 'links', await p.locator('[role=dialog] a').evaluateAll(a => a.map(x => (x as HTMLAnchorElement).href)));
  await p.evaluate(() => { const d = document.querySelector<HTMLElement>('[role=dialog]')!; d.scrollTop = d.scrollHeight; }); await p.waitForTimeout(500);
  await p.screenshot({ path: `${SP}/shots/v-desk-drawer-terra-end.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // keyboard: press PageDown / ArrowDown into the darkroom, then Tab
  await p.evaluate(() => scrollTo(0, 1755)); await p.waitForTimeout(1500);
  const stops: string[] = [];
  await p.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(100);
    stops.push(await p.evaluate(() => { const a = document.activeElement as HTMLElement; return `${a.tagName}[${(a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40)}] y=${scrollY}`; })); }
  console.log('darkroom tabs', stops);
  await p.screenshot({ path: `${SP}/shots/v-desk-darkroom-focus.png` });
  // headline h1 visible in darkroom?
  console.log('h1', await p.evaluate(() => [...document.querySelectorAll('h1')].map(h => [h.textContent, getComputedStyle(h).visibility, h.closest('[aria-hidden=true]') != null])));
  // what does Book Launch Special do
  await p.goto('http://127.0.0.1:4400/'); await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Book Launch Special' }).click(); await p.waitForTimeout(800);
  console.log('after Book Launch Special: hash', await p.evaluate(() => location.hash), 'dialog?', await p.locator('[role=dialog]').count());
  // tier CTA prefill?
  await p.getByRole('button', { name: 'Start a project' }).click(); await p.waitForTimeout(600);
  console.log('scope after Start a project ($397):', await p.locator('[role=dialog] select').first().inputValue());
  console.log('scope options:', await p.locator('[role=dialog] select').first().locator('option').allInnerTexts(), 'timeline:', await p.locator('[role=dialog] select').nth(1).locator('option').allInnerTexts());
  // email invalid + name filled: error behaviour
  await p.fill('[role=dialog] input[name=name]', 'Test'); await p.fill('[role=dialog] input[name=email]', 'bad'); await p.locator('[role=dialog] button[type=submit]').click(); await p.waitForTimeout(400);
  console.log('error', await p.locator('[role=alert]').innerText().catch(()=>'none'), 'aria-invalid', await p.locator('[role=dialog] input[name=email]').getAttribute('aria-invalid'), 'focused', await p.evaluate(() => document.activeElement?.getAttribute('name')));
  // submit valid -> what happens without backend
  await p.fill('[role=dialog] input[name=email]', 'a@b.co'); await p.locator('[role=dialog] button[type=submit]').click(); await p.waitForTimeout(1500);
  console.log('send result', await p.locator('[role=alert],[role=status]').allInnerTexts());
  await p.screenshot({ path: `${SP}/shots/v-desk-contact-sendfail.png` });
  await c.close(); await b.close();
})();
