# Promptworks Studio — Proportional Layout, Price Hierarchy & Watermark Refinement

Updates the Promptworks Studio hero showcase so the full-screen composition stays structurally identical across desktop, split-screen, partial-window, and small viewports, elevates `$150` into the second-strongest typographic anchor on the page, and shrinks the bottom `PROMPTWORKS STUDIO` watermark to a centered `60–70 px` letter height below the headline.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The three key visual and responsive decisions confirmed during clarification will govern the implementation below. Please review and approve to proceed with code updates.

- **Confirmed Decision 1 — Bottom Watermark Placement & Scale**: Shrink `PROMPTWORKS STUDIO` so its letter cap height sits at `60–70 px` on full desktop (strictly smaller than the primary headline's letter height), **centered** horizontally along the bottom edge of the stage.
- **Confirmed Decision 2 — Universal Proportional Scaling**: Preserve the exact full-screen single-row navigation bar and side-by-side two-column hero composition across all screen sizes (including split screens, partial windows, and mobile viewports) by scaling typography, spacing, and stage geometry proportionally rather than stacking columns or collapsing the nav into a drawer.
- **Confirmed Decision 3 — Price Block Alignment & Hierarchy**: Render `LAUNCH SPECIAL` as a compact monospace eyebrow above a standalone `$150` line in the display font (`48–56 px` at desktop, roughly half the headline size), keeping the right-side conversion block **left-aligned** on the right side of the hero row.

---

## 1. Overview & Core Concept

- **What It Does**: Refines the above-the-fold daylight hero stage so every visitor—whether on an ultrawide monitor, a 50% split-screen browser window, a partial desktop pane, or a phone—sees the exact same architectural layout, typographic balance, and 3D portfolio ribbon.
- **Target Audience / Persona**: Prospective web design clients, founders, and creative directors evaluating Promptworks Studio across desktop and split-screen browsing environments.
- **Key Value**: Establishes an unmistakable visual hierarchy (`WEB DESIGN & DEVELOPMENT` → `$150` Launch Special → 3D Portfolio Ribbon → quiet centered watermark) that never breaks or rearranges into a compromised mobile fallback.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Immediate Above-the-Fold Scan**: On load, the user sees the single-row top navigation bar (`Contact`, `PRICES`, `STUDIO`, `TALENTS`, `SERVICES`, `GALLERY`, `PW`), the left 3D extruded headline, the right left-aligned Launch Special conversion block led by the bold `$150` display numeral, the horizontal 3D portfolio strip, and the quiet centered `PROMPTWORKS STUDIO` watermark anchored at the bottom.
  2. **Window Resizing & Split-Screen Viewing**: Dragging the browser into a half-screen or quarter-screen pane smoothly scales the entire composition proportionally—keeping the 3-zone header on one line, the headline and `$150` block side-by-side, and the 3D strip centered between the top row and bottom watermark without clipping or overlapping.
  3. **Scroll & Interactive Transitions**: Scrolling continues to lift and fade the header and typography overlay, part the flanking hero cards, and transition into the black darkroom 3D depth-stack archive identically at every viewport scale.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Sunlit editorial studio gallery on warm oat-linen paper (`--color-daylight`) transitioning to a stark darkroom archive (`--color-darkroom`).
  - *Color Palette & Mood*: Preserves the warm sunlit paper canvas (`#e9d8bf`), deep ink (`#111111`), satin charcoal 3D extrusion (`#252421` / `#1f1e1c`), obsidian prismatic action pill, and low-opacity warm-taupe watermark (`rgba(95,80,62,0.20)`).
  - *Typography & Hierarchy*:
    - **Level 1 (Dominant Anchor)**: `WEB DESIGN & DEVELOPMENT` in `Geist Variable` extra-light (`--font-display`), sized around `98–108 px` at desktop (`~70–77 px` cap height) with `text-wrap: balance` discipline and hanging ampersand alignment.
    - **Level 2 (Second-Strongest Text)**: `$150` on its own line in `Geist Variable` extra-light (`--font-display`, `tabular-nums`) at `48–56 px` on desktop (`~52 px`, roughly half the headline's size), seated directly beneath the small `LAUNCH SPECIAL` mono eyebrow (`--font-mono`).
    - **Level 3 (Quiet Grounding Anchor)**: `PROMPTWORKS STUDIO` centered along the bottom edge in `Geist Variable` extra-light at `~86–94 px` font size (`~61–67 px` cap height on desktop)—deliberately smaller than the headline's letter height instead of stretching edge-to-edge at `110 px+`.
    - **Level 4 (Supporting Copy & Chrome)**: Concise mono navigation links, body description, and prismatic CTA controls scaled harmoniously with the stage.

- **Interactive Feedback & Motion**:
  - Preserves all existing `200 ms` hover micro-interactions, pointer-driven gobo parallax, 3D card fly-through physics, darkroom snap settling, and `prefers-reduced-motion` fallbacks.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Unified Proportional Scale vs. CSS Breakpoint Reflow**
  - *Chosen Approach*: Drive the hero header, top two-column row, price block, centered watermark, and vertical stage spacing from a unified viewport scale factor (`min(widthScale, heightScale)`) relative to a `1440 × 900` reference canvas, eliminating `md:` stacking and mobile menu replacement on the hero stage.
  - *Why*: Guarantees the exact same visual composition on partial windows, split screens (`720 px`), tablets, and phones—preventing the Launch Special block from dropping below the headline or colliding with the 3D strip.
  - *Alternatives Considered*: Retaining CSS `md:` breakpoints with tighter padding—rejected because narrow split screens (`< 768 px`) would still collapse the nav and stack the hero vertically.

- **Decision 2 — Typography Scale Ratio Calibration**
  - *Chosen Approach*: Calibrate the desktop headline (`~104 px` font size / `~74 px` cap height), standalone `$150` display price (`~52 px` font size, exactly `0.5×` headline size), and centered bottom watermark (`~90 px` font size / `~64 px` letter cap height) as coupled ratios of the proportional scale factor, with a hard width guard so the centered watermark never overflows narrow containers.
  - *Why*: Ensures the `$150` price reads unmistakably as the second-strongest typographic element while the watermark stays consistently shorter in letter height than the headline across every screen size.
  - *Alternatives Considered*: Independent `clamp()` rules per element—rejected because uncoupled `vw` ramps drift out of proportion on wide-short or narrow-tall split windows.

- **Decision 3 — Accessible Touch Targets at Reduced Scales**
  - *Chosen Approach*: Keep compact visual scaling for the single-row header links and prismatic contact button on narrow screens while preserving generous invisible hit-padding and horizontal spacing so items never collide or wrap onto two lines.
  - *Why*: Satisfies single-line navigation integrity on split screens without sacrificing reliable pointer and tap interaction.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌──────────────────────────────────────────────────────────────────────┐
│                      Viewport Metrics & Resize                       │
│   (width, height) ──▶ Unified Stage Scale (width & height clamped)   │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         ▼                         ▼                         ▼
┌──────────────────┐   ┌────────────────────────┐   ┌──────────────────┐
│  Top Bar Chrome  │   │  Top Hero Split Row    │   │  Bottom Anchor   │
│  Single-Row      │   │  Left: 3D Headline     │   │  Centered        │
│  3-Zone Header   │   │  Right: Eyebrow + $150 │   │  60–70px Cap     │
│  (Always Inline) │   │  Display + Copy + CTA  │   │  Watermark       │
└──────────────────┘   └───────────┬────────────┘   └────────┬─────────┘
                                   │                         │
                                   ▼                         ▼
                       ┌───────────────────────────────────────────────┐
                       │    Center 3D Portfolio Stage & Depth Stack    │
                       │  Positioned dynamically inside open vertical  │
                       │  bay between Top Hero Row & Bottom Watermark  │
                       └───────────────────────────────────────────────┘
```

- **Data Model & State**:
  - Pricing data remains sourced from the existing pricing tier configuration (`Launch Special` / `$150`), separating the eyebrow label and numeric display price visually in the hero without altering the underlying data schema.
  - Responsive layout measurements (available header height, scaled typography cap height, and center strip vertical offset) are derived dynamically on resize and font load so the 3D portfolio ribbon remains cleanly framed above the centered watermark.

- **Interactive Component & State Mapping**:
  - **Proportional Top Header**: Displays all three zones (`Contact` + `PRICES`, centered nav links, `PW` home mark) on a single horizontal row at all viewport widths, wiring each button directly to the existing Prices view transition, info preview modals, and home scroll reset.
  - **Launch Special Conversion Block**: Renders `LAUNCH SPECIAL` (mono eyebrow), `$150` (display numeral), summary copy, `Book Launch Special` prismatic CTA, and `See What’s Included` link, all wired to open the pricing view.
  - **Stage Geometry & Scroll Timeline**: Updates the stage vertical reserve using the new centered watermark height (`60–70 px` cap height at desktop, scaled proportionally) and adjusts both hero card widths and darkroom depth-stack entry scaling smoothly across narrow and split-screen viewports.
  - **Regression & Layout Verification**: Update browser regression test coverage to verify that full-screen layout structure (inline header links, side-by-side hero columns, `$150` display hierarchy, and centered watermark under headline letter height) holds without wrapping or overlap across desktop, split-screen, and small viewports.
