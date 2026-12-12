# Full-site audit, 2026-12-12

Build: `main` @ `66b227e`, production build (`npm run build`) served by `vite preview`.
Captured with Playwright (Chromium) at 1440x900, 1280x720, 768x1024, 390x844, plus 320x568, 844x390 (landscape phone), 2560x1440 and 1440x900 with reduced motion. About 220 screenshots: hero scroll timeline (7 stops), every darkroom card, every case-study drawer (4 scroll stops each), every nav window, the contact form (empty, scrolled, errors, send), keyboard focus, the Prices page (full page), and all 5 standalone showcase pages (full page, desktop and phone). axe-core 4.x ran on each view.

Scripts: `capture.ts`, `verify.ts` (this folder; they use absolute paths from the session that made them). Raw results: `probe-report.json`. Contact sheets: the numbered `.jpg` files here.

Locks not loaded: the repo has no DECISIONS.md or DESIGN_SPEC.md. One owner rule exists in repo memory: no plain colour boxes, no stock 3-column pricing cards; build from the site's own world (window light, sun, 3D type, darkroom, prismatic pill).

---

## 0. The real problem is not on the screen

Sixteen STATUS rounds went into scroll feel, snap thresholds, repaints and compositor layers. The site still has no proof that anyone has paid for this work, and the offer is unclear. A buyer who reaches the end of the page has seen a $150 price, a pile of jargon, and screenshots too small to read. Polishing the darkroom glide further will not change that.

---

## 1. Credibility and positioning (costs you clients)

| # | Problem | Evidence |
|---|---|---|
| 1.1 | **No proof anywhere.** No testimonial, no client quote, no result (traffic, leads, sales), no logo row, no founder name or face, no "about". | Every screenshot; `studioData.ts` has no such data |
| 1.2 | **The portfolio is mostly your own things.** Of the 6 darkroom projects, Agentworks, Libra and VidioAi are labelled "A PromptWorks studio", and Sidekick's client is "PromptWorks". Only Material and Osmolality name an outside client (UNPROVEN that either paid). The hero strip adds "PromptWorks Studio Flagship" (the site you are on) and Terra Studio (one mockup image, no link). A careful buyer will notice the portfolio is self-made. | `studioData.ts:140-267`, `14-terra-drawer.jpg` |
| 1.3 | **Hero strip side cards look like AI concept renders.** Aura Studio, OC Detailing, Terra Studio and the PromptWorks card are photos of a screen hung on a stone wall, with giant titles burned into the image. A picture of a picture, next to a flat SaaS screenshot (Material). Two styles, and the mockups read as fake. | `10-hero-strip-mockups.jpg` |
| 1.4 | **Price fights the pitch.** The hero sells "$150" in the biggest type after the headline, while the copy says "bespoke", "flagship", "design directors", "senior specialists". $150 tells a buyer "template". $397 "starting at" says nothing about the final price. Pick which buyer this site is for. | `12-desktop-hero.jpg`, `13-desktop-prices.jpg` |
| 1.5 | **Team claims contradict each other.** TALENTS window: "Design directors, creative engineers, and motion specialists… Senior specialists". Libra showcase: "Directed personally by the studio principal". Credits invent departments ("PromptWorks Engineering", "Visual Systems") and credit a font scale ("Geist Optical Scale") as a design system. If it is one person, say so; it sells better than a fake team. | `studioData.ts:90-111, 353-364`; `public/assets/showcase/libra.html` |
| 1.6 | **Headline is a category label.** "WEB DESIGN & DEVELOPMENT" is what every studio is. Nothing says who it is for or why you. "Built to convert from day one" has no evidence behind it. | `12-desktop-hero.jpg` |
| 1.7 | **Jargon a buyer cannot check:** "architectural clarity", "zero-lag interactive engineering", "optical typographic hierarchy", "editorial clarity", "transparent investment tiers", "responsive grid engineering", "launch-ready optimization", "interactive stages & polish". | `studioData.ts:286-413` |
| 1.8 | **Deliverables are adjectives.** No page count, number of revisions, days to launch, who writes the copy, hosting/domain, CMS or editing, what is not included. "Fast turnaround" is never a number. "Launch Special" implies an end date; none is given. | `13-desktop-prices.jpg` |
| 1.9 | **Contact email is on a different domain from the site.** The site, canonical tag and sitemap use `promptworkstudio.com`; the contact window links `hello@promptworks.studio`. If that inbox doesn't exist, mail bounces. UNPROVEN either way; check it before launch. | `studioData.ts:3`, `index.html` |
| 1.10 | **™ after every project name, including clients' brands** (Material™, Osmolality™). You cannot claim a trademark on a client's name, and on your own unregistered sub-brands it adds nothing. | `01-desktop-hero-to-darkroom.jpg` |

## 2. Conversion flow (broken or leaking)

| # | Problem | Evidence |
|---|---|---|
| 2.1 | **"Book Launch Special" does not book.** It goes to Prices, and so does "See What's Included" next to it. Two buttons, one destination; the primary one lies about what it does. | `verify.ts` output: `after Book Launch Special: hash #prices dialog? 0` |
| 2.2 | **The tier you choose is thrown away.** "Claim this offer" ($150) and "Start a project" ($397) open the same form, whose Scope list has no Launch Special or Studio Website option and defaults to "Web Design & Art Direction". | `verify.ts`: `scope after Start a project ($397): Web Design & Art Direction`; options listed there |
| 2.3 | **Contact window buries the form.** Headline, paragraph and three info rows come first. On a 390x844 phone the first field starts about halfway down and "Send Inquiry" is more than a screen below. On 1440x900 the Send button is cut off at the bottom edge on open. | `03-phone-…jpg` (contact frames), `15-desktop-contact-cut-off.jpg` |
| 2.4 | **Form errors are weak.** One error at a time, in a box at the bottom, not at the field. Fields get no `aria-invalid`, focus does not move to the field. | `verify.ts`: `aria-invalid null focused null`; `05-…jpg` (contact errors) |
| 2.5 | **The page dead-ends.** After the last card (Sidekick) there is only black: no closing call to action, no footer, no email, no social links, no privacy notice (the form collects names and emails). | `*-pagebottom` frames in `01`, `02`, `03` |
| 2.6 | **Darkroom cards give no reason to click.** A small name with ™ and nothing else: no "open case study", no tag, no outcome, no "3 of 6". | `01-desktop-hero-to-darkroom.jpg` |
| 2.7 | **Top nav goes to filler windows, not content.** STUDIO / TALENTS / SERVICES / GALLERY open a box of three label/value rows; "Explore Showcase" just closes it and scrolls to the top. Labels are numbered 01, 03, 04, 05 (02 missing) and TALENTS opens "Studio Craft". Phones cannot reach these at all. | `05-desktop-modals-contact-focus.jpg`, `studioData.ts:338-395` |
| 2.8 | **Two separate case-study sets.** Hero-strip cards open "Case study 02/02" (Flagship, Terra); darkroom cards open a set of 6. Terra's case study is one mockup and one sentence with no link. | `14-terra-drawer.jpg` |
| 2.9 | **Hero strip: identical-looking cards, some dead.** The two left cards are buttons; Aura Studio and OC Detailing on the right look the same and do nothing. | `StudioHero.tsx:116-124` |
| 2.10 | **Case study = a long screenshot.** No problem, no approach, no result: one paragraph, a credits table, then the client page as images. | `06-desktop-case-study-drawers.jpg` |

## 3. Visual design

| # | Problem | Evidence |
|---|---|---|
| 3.1 | **The work is shown as a thumbnail.** Front darkroom card is ~560px wide on a 1440 screen (39%), ~230px on 2560x1440. 60-70% of every darkroom screen is black. Text inside the screenshots cannot be read. The portfolio is the product, and it is the smallest thing on the page. | `01`, `02`, `04` |
| 3.2 | **Does not scale up.** At 2560x1440 the nav, headline, offer and cards are all small with large empty areas; it looks like a 1280 layout on a big monitor. | `04-…jpg` (wide frames) |
| 3.3 | **Tablet portrait and phones waste the hero.** At 768x1024 the headline sits at 40% height, the cards are ~110px wide at the bottom, with big dead gaps between. | `02`, `03` |
| 3.4 | **3D headline reads as a double outline at 1x**, like an emboss artifact, not depth. On a 320px phone it smears. | `09-headline-extrusion-1x.jpg`, `04` (se-hero) |
| 3.5 | **Stack slabs peeking above the Material card on the hero** look like a rendering glitch until you scroll. | `12-desktop-hero.jpg` |
| 3.6 | **Poster defects:** VidioAi has a white band across the bottom (Agentworks and Libra too, per STATUS round 14); Sidekick is dark on black and almost disappears. | `01`, `03` (card frames) |
| 3.7 | **Owner rule broken in two places:** every nav window and the contact form are plain square cream boxes with a drop shadow on a blurred backdrop, and Prices is a standard 3-column tier table. Both are what the repo's design rule bans. | `05`, `13` |
| 3.8 | **"CONTACT US" set as a price** in the same giant type as $150 and $397. The featured $397 tier is marked only by a 2.5% grey tint, which you cannot see. | `13-desktop-prices.jpg` |
| 3.9 | **Logo is an illegible script signature** at 24-28px, on the right where people don't look for it. | `12` |
| 3.10 | **The whole label system is 10-11px mono uppercase:** form labels 10.5px, price notes 11px, drawer meta 10.5-11px. On tablet the hero eyebrow and CTA labels are 9.7px, nav 10px; the ™ is 8.6px. | `probe-report.json` → `text:*` |
| 3.11 | **"PROMPTWORKS STUDIO" watermark** at 20% opacity sits behind and under the cards: muddy, and cut by the cards on phones and landscape. | `03`, `04` |
| 3.12 | **Showcase pages are five different brands** (white SaaS, lavender, navy, black, deep blue), none in the PromptWorks look. Material's desktop page is a doc layout with the right half empty. | `08-showcase-pages.jpg` |

## 4. Accessibility

| # | Problem | WCAG | Evidence |
|---|---|---|---|
| 4.1 | **Keyboard users cannot reach the portfolio from the top.** Tab goes header (7 stops) → 2 hero buttons → 1-2 hero-strip cards → back to the top. The 6 darkroom projects never come up. | 2.1.1 | `probe-report.json` → `tabs:desk/lap/tab/phone` |
| 4.2 | **Darkroom tab order runs back to front.** From the darkroom, Tab lands on Sidekick (the hidden back card) first and on Material (the visible front card) last; focusing a hidden card does not bring it forward. | 2.4.3, 2.4.11 | `verify.ts` output `darkroom tabs` |
| 4.3 | **Focus rings fail contrast:** 1px at ink/40-45 = 2.2-2.8:1 on the cream (3:1 needed). The "See What's Included" ring is two stacked boxes cut by the underline. | 1.4.11 | `11-focus-ring.jpg`; ratios computed from `#111` over `#e9d8bf` / shadow `#b8a488` |
| 4.4 | **Small targets:** Contact pill 73x20px on tablet, 81x24px on laptop. | 2.5.8 | `probe-report.json` → `smallTaps` |
| 4.5 | **Tiny text** (see 3.10). | 1.4.4 (spirit) | |
| 4.6 | **Form errors not tied to fields** (see 2.4). | 3.3.1, 4.1.2 | |
| 4.7 | **Showcase pages:** Material, Agentworks and VidioAi have no `lang`; colour-contrast failures on Agentworks (26 elements), VidioAi (29), Sidekick (21); nested interactive control and a scroll area you can't focus on Agentworks. Material's phone page is 411px wide on a 390px screen (scrolls sideways). | 3.1.1, 1.4.3, 4.1.2 | `probe-report.json` → `axe:show-*`, `show:*` |
| 4.8 | Prices tiers use `role="listitem"` on `<article>` (axe: minor). | 4.1.2 | `axe:*-prices` |

## 5. What holds up (checked, not assumed)

- No console errors, page errors or 4xx/5xx responses on any viewport (`errors:*`, `bad:*` empty).
- Main-site body text passes contrast even inside the window shadows: ink/70 ≥ 4.4:1, ink/80 ≥ 5.5:1 at the darkest sampled shadow.
- Reduced motion is respected (`04`, rm frames).
- The Prices page window-light backdrop runs the full page height on a real scroll (a hard edge seen in a full-page screenshot was a capture artifact, checked at 390x844 with a real scroll).

## UNPROVEN

- Whether Terra Studio, Aura Studio, OC Detailing, Material and Osmolality are real, paying clients.
- Whether `hello@promptworks.studio` receives mail; whether the production form sends (needs the Cloudflare Function; preview shows the expected failure).
- Large blank areas in the Material/Agentworks full-page captures may be scroll-reveal content that a full-page screenshot does not trigger; the drawer captures show that content.
- Real-device feel (iOS Safari, Android Chrome, trackpads): not reachable here.
