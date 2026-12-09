# PromptWorks Studio

Single-page studio site: a scroll-driven 3D hero that flies into a "Field Notes"
depth-stack carousel, plus a pricing view at `#prices`.

Stack: React 19, Vite 8, Tailwind CSS 4, framer-motion, TypeScript. Fonts are
self-hosted through Fontsource (no third-party font requests).

## Run it

```bash
bun install
bun run dev        # http://localhost:3000
```

## Scripts

| Script | What it does |
| --- | --- |
| `dev` | Vite dev server on port 3000. It listens on all network interfaces (`0.0.0.0`) and accepts any `Host` header (`vite.config.ts`) |
| `build` / `preview` | Production build into `dist/`, and a local server for it |
| `typecheck` | `tsc --noEmit` |
| `lint` | oxlint, including React hooks rules; warnings fail the run |
| `test` | Unit tests for the scroll and carousel math (`src/utils/carouselMath.test.ts`) |
| `test:e2e` | Builds, then runs browser regression tests in `e2e/` with Playwright (Chromium) against `vite preview` |

CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests and `test:e2e` (which includes the build) on every push and pull request.

## Layout

- `src/components/StudioHero.tsx`: sticky 3D stage. One rAF loop maps native scroll to the hero → darkroom → carousel timeline.
- `src/components/FieldNotesCarousel.tsx` + `src/hooks/useDepthStackCarousel.ts`: depth-stack cards, drag, wheel and keyboard.
- `src/utils/carouselMath.ts`: pure layout and timeline math (unit-tested).
- `src/hooks/useDialogA11y.ts`: shared dialog focus trap, Escape and scroll lock.
- `src/data/studioData.ts`: all copy, projects, pricing tiers and nav content.
- `public/assets/work/`: hero and project images. `public/assets/showcase/`: the standalone showcase pages each case study links to, with their fonts.
- `src/components/ContactForm.tsx`: the contact form in the Contact window. `src/utils/inquiry.ts` (validation, email text) and `src/utils/inquiryHandler.ts` (the endpoint) are unit-tested.
- `functions/api/inquiries/notify.ts`: Cloudflare Pages Function that emails each inquiry through Resend.
- `docs/`: internal planning notes (not served).

## Contact form settings (Cloudflare Pages)

Set these on the Pages project (Settings → Variables and Secrets), then redeploy:

| Name | Type | Value |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret | Your Resend API key |
| `INQUIRY_TO_EMAIL` | Text | The inbox that receives inquiries |
| `RESEND_FROM_EMAIL` | Text | Optional sender on a domain verified in Resend, e.g. `PromptWorks Studio <hello@promptworkstudio.com>`. Without it, Resend's shared `onboarding@resend.dev` is used |

Until `RESEND_API_KEY` and `INQUIRY_TO_EMAIL` are set, the form shows "didn't go through" and sends nothing. Pages has no rate-limit binding here, so add a WAF rate-limiting rule for `/api/inquiries/notify` (the endpoint also checks the Origin, size and a honeypot field). `vite dev` and `vite preview` do not run the Function.

## Before launch

- The two hero plate photos (`public/assets/work/aura-studio.jpg`, `oc-detailing.jpg`) are 4.6 MB together and load on first paint.
- The showcase pages in `public/assets/showcase/` were copied in as-is and have not been reviewed.
- `index.html`, `public/robots.txt` and `public/sitemap.xml` assume the site lives at `https://promptworkstudio.com/`. Change that if the domain is different.
