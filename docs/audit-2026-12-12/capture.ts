/* Full-site capture + a11y probe. Run with: npx tsx <this file> (cwd = repo) */
import { chromium, type Page, type BrowserContext } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { FIELD_NOTE_CARDS, WORK_PROJECTS } from '/home/user/pw-hero-carousel-/src/data/studioData';
import { computeUnifiedScrollMetrics, mapCardIndexToScrollY } from '/home/user/pw-hero-carousel-/src/utils/carouselMath';

const SP = '/tmp/claude-0/s/502538635070/scratchpad';
const OUT = path.join(SP, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4400/';
const AXE = fs.readFileSync(path.join(SP, 'axe/node_modules/axe-core/axe.min.js'), 'utf8');
const VPS = {
  desk: { width: 1440, height: 900 },
  lap: { width: 1280, height: 720 },
  tab: { width: 768, height: 1024 },
  phone: { width: 390, height: 844 },
} as const;
const ONLY = process.argv[2];
const report: Record<string, unknown> = {};
const log = (k: string, v: unknown) => { report[k] = v; };

async function ctx(browser: any, viewport: any, extra: any = {}): Promise<BrowserContext> {
  const c = await browser.newContext({ viewport, deviceScaleFactor: 1, ...extra });
  await c.addInitScript({ content: 'globalThis.__name = (fn) => fn;' });
  c.setDefaultTimeout(20000);
  return c;
}
async function settle(page: Page) {
  await page.evaluate(() => new Promise<void>((res) => {
    let last = -1, n = 0;
    const t = () => { const y = window.scrollY; const s = document.documentElement.classList.contains('is-scrolling');
      n = y === last && !s ? n + 1 : 0; last = y; if (n >= 20) res(); else requestAnimationFrame(t); };
    requestAnimationFrame(t);
  }));
  await page.waitForTimeout(350);
}
async function stops(page: Page) {
  const { top, vh } = await page.evaluate(() => ({ top: document.getElementById('studio-hero')!.offsetTop, vh: innerHeight }));
  const n = FIELD_NOTE_CARDS.length; const m = computeUnifiedScrollMetrics(vh, n);
  return Array.from({ length: n }, (_, i) => mapCardIndexToScrollY(i, top, m, n));
}
async function axe(page: Page, key: string, include?: string) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async (inc) => {
    // @ts-ignore
    const res = await axe.run(inc ? { include: [inc] } : document, { resultTypes: ['violations', 'incomplete'] });
    const f = (v: any) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length,
      ex: v.nodes.slice(0, 4).map((x: any) => ({ t: x.target.join(' '), html: x.html.slice(0, 160), why: (x.failureSummary || '').slice(0, 220) })) });
    return { violations: res.violations.map(f), incomplete: res.incomplete.filter((v: any) => v.id === 'color-contrast').map(f) };
  }, include);
  log(`axe:${key}`, r);
}
async function textProbe(page: Page, key: string) {
  const r = await page.evaluate(() => {
    const out: any[] = []; const tiny: any[] = []; const taps: any[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement!; const txt = walker.currentNode.textContent!.trim();
      if (!txt || seen.has(el)) continue; seen.add(el);
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const fs = parseFloat(cs.fontSize);
      if (fs < 12) tiny.push({ fs, txt: txt.slice(0, 50), color: cs.color, w: cs.fontWeight });
    }
    document.querySelectorAll('a,button,input,textarea,select,[role=button]').forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) return;
      if (r.height < 24 || r.width < 24) taps.push({ label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) });
    });
    return { tiny: tiny.slice(0, 40), tinyCount: tiny.length, smallTaps: taps };
  });
  log(`text:${key}`, r);
}
const shot = (page: Page, name: string, full = false) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full });

async function runViewport(browser: any, vk: keyof typeof VPS) {
  const vp = VPS[vk];
  const c = await ctx(browser, vp);
  const page = await c.newPage();
  const errs: string[] = []; const bad: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'load' });
  log(`load:${vk}`, Date.now() - t0);
  await page.waitForTimeout(1500);
  const st = await stops(page);
  const front = st[st.length - 1];
  const docH = await page.evaluate(() => document.documentElement.scrollHeight);
  log(`geom:${vk}`, { stops: st, docH });
  // hero → darkroom timeline
  for (const f of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85]) {
    await page.evaluate((y) => scrollTo(0, y), Math.round(front * f)); await settle(page);
    await shot(page, `${vk}-hero-${String(Math.round(f * 100)).padStart(2, '0')}`);
    if (f === 0) { await textProbe(page, `${vk}-hero`); await axe(page, `${vk}-hero`); }
  }
  // every darkroom card
  for (let step = 0; step < st.length; step++) {
    const i = st.length - 1 - step;
    await page.evaluate((y) => scrollTo(0, y), st[i]); await settle(page);
    await shot(page, `${vk}-card${step}-${FIELD_NOTE_CARDS[i].title.replace(/\W+/g, '')}`);
    if (step === 0) { await textProbe(page, `${vk}-darkroom`); await axe(page, `${vk}-darkroom`); }
  }
  await page.evaluate((y) => scrollTo(0, y), docH); await settle(page);
  await shot(page, `${vk}-pagebottom`);
  // drawers
  for (const p of WORK_PROJECTS) {
    const i = FIELD_NOTE_CARDS.findIndex((cc) => cc.projectId === p.id);
    await page.evaluate((y) => scrollTo(0, y), st[i]); await settle(page);
    await page.locator(`#field-notes-carousel button[aria-label$="${p.title}"]`).click();
    const d = page.getByRole('dialog'); await d.waitFor(); await page.waitForTimeout(900);
    const slug = p.title.replace(/\W+/g, '');
    await shot(page, `${vk}-drawer-${slug}-0`);
    const sh = await page.evaluate(() => { const d = document.querySelector<HTMLElement>('[role=dialog]')!; return { sh: d.scrollHeight, ch: d.clientHeight }; });
    const picks = [1, 2].map((k) => k * sh.ch * 0.9).concat([sh.sh - sh.ch]);
    let k = 1;
    for (const y of picks) {
      await page.evaluate(async (yy) => { const d = document.querySelector<HTMLElement>('[role=dialog]')!; d.scrollTop = yy; }, y);
      await page.waitForTimeout(700);
      await page.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 2500)), Promise.all([...document.querySelectorAll<HTMLImageElement>('[role=dialog] img')].filter((im) => { const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map((im) => im.decode().catch(() => 0)))]));
      await shot(page, `${vk}-drawer-${slug}-${k++}`);
    }
    if (p === WORK_PROJECTS[0]) {
      await page.evaluate(() => { document.querySelector<HTMLElement>('[role=dialog]')!.scrollTop = 0; });
      await textProbe(page, `${vk}-drawer`); await axe(page, `${vk}-drawer`);
    }
    await page.keyboard.press('Escape'); await d.waitFor({ state: 'detached' }); await settle(page);
  }
  // nav modals
  await page.evaluate(() => scrollTo(0, 0)); await settle(page);
  if (vk !== 'phone') {
    for (const key of ['STUDIO', 'TALENTS', 'SERVICES', 'GALLERY']) {
      await page.locator('nav[aria-label="Primary Navigation"] button', { hasText: key }).click();
      await page.getByRole('dialog').waitFor(); await page.waitForTimeout(500);
      await shot(page, `${vk}-modal-${key}`);
      if (key === 'STUDIO' && vk === 'desk') await axe(page, `${vk}-modal`);
      await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'detached' });
    }
  }
  // contact
  await page.click('button[aria-label="Contact"]');
  await page.getByRole('dialog').waitFor(); await page.waitForTimeout(600);
  await shot(page, `${vk}-contact-0`);
  await textProbe(page, `${vk}-contact`); await axe(page, `${vk}-contact`);
  await page.evaluate(() => { const d = document.querySelector<HTMLElement>('[role=dialog]')!; d.scrollTop = d.scrollHeight; });
  await page.waitForTimeout(300); await shot(page, `${vk}-contact-1`);
  await page.locator('[role=dialog] button[type=submit]').click(); await page.waitForTimeout(500);
  await shot(page, `${vk}-contact-errors`);
  await page.evaluate(() => { const d = document.querySelector<HTMLElement>('[role=dialog]')!; d.scrollTop = 0; });
  await page.waitForTimeout(300); await shot(page, `${vk}-contact-errors-top`);
  await page.keyboard.press('Escape');
  // keyboard tab walk from top
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1200);
  const tabs: string[] = [];
  for (let t = 0; t < 22; t++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(120);
    const info = await page.evaluate(() => { const a = document.activeElement as HTMLElement; const r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return `${a.tagName}[${(a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40)}] y=${Math.round(r.top)} vis=${r.bottom > 0 && r.top < innerHeight} outline=${cs.outlineStyle}/${cs.boxShadow !== 'none'} scrollY=${Math.round(scrollY)}`; });
    tabs.push(info);
    if (t === 1 || t === 4 || t === 8) await shot(page, `${vk}-focus-tab${t + 1}`);
  }
  log(`tabs:${vk}`, tabs);
  // prices
  await page.goto(BASE + '#prices', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  await shot(page, `${vk}-prices`); await shot(page, `${vk}-prices-full`, true);
  await textProbe(page, `${vk}-prices`); await axe(page, `${vk}-prices`);
  log(`errors:${vk}`, errs); log(`bad:${vk}`, bad);
  await c.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const vk of Object.keys(VPS) as (keyof typeof VPS)[]) {
    if (ONLY && ONLY !== vk && ONLY !== 'extra') { continue; }
    if (ONLY === 'extra') break;
    try { await runViewport(browser, vk); } catch (e) { log(`FAIL:${vk}`, String(e)); console.error(vk, e); }
    console.log('done', vk);
  }
  if (!ONLY || ONLY === 'extra') {
    // reduced motion + small phone + wide
    for (const [k, vp, extra] of [['rm', VPS.desk, { reducedMotion: 'reduce' }], ['se', { width: 320, height: 568 }, {}], ['wide', { width: 2560, height: 1440 }, {}], ['land', { width: 844, height: 390 }, {}]] as const) {
      const c = await ctx(browser, vp, extra); const page = await c.newPage();
      await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1500);
      await shot(page, `${k}-hero`);
      const st = await stops(page); const front = st[st.length - 1];
      await page.evaluate((y) => scrollTo(0, y), Math.round(front * 0.5)); await settle(page); await shot(page, `${k}-hero-50`);
      await page.evaluate((y) => scrollTo(0, y), front); await settle(page); await shot(page, `${k}-card0`);
      await page.goto(BASE + '#prices', { waitUntil: 'load' }); await page.waitForTimeout(1200); await shot(page, `${k}-prices-full`, true);
      await c.close();
    }
    // showcase pages
    for (const name of ['material', 'agentworks', 'libra', 'vidioai', 'sidekick']) {
      for (const [k, vp] of [['desk', VPS.desk], ['phone', VPS.phone]] as const) {
        const c = await ctx(browser, vp); const page = await c.newPage(); const errs: string[] = [];
        page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
        page.on('requestfailed', (r) => errs.push(`failed ${r.url()}`));
        await page.goto(`${BASE}assets/showcase/${name}.html`, { waitUntil: 'load' }); await page.waitForTimeout(1200);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        await page.screenshot({ path: path.join(OUT, `show-${name}-${k}.png`), fullPage: true });
        if (k === 'desk') await axe(page, `show-${name}`);
        log(`show:${name}:${k}`, { h, sw, errs, title: await page.title() });
        await c.close();
      }
    }
  }
  await browser.close();
  const file = path.join(SP, `report${ONLY ? '-' + ONLY : ''}.json`);
  fs.writeFileSync(file, JSON.stringify(report, null, 1));
  console.log('wrote', file);
})();
