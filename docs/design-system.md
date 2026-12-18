# Design System — ABOLILA STORE (monochrome + golden ratio)

## Palette
| Token | Hex | Use |
|---|---|---|
| ink | `#111111` | text, primary buttons, hero scrim |
| ground | `#FAFAFA` | page background |
| tint | `#F0F0F0` | cards, tiles, hover |
| border | `#E5E5E5` | hairlines |
| muted | `#5C5C5C` | secondary text (≥ 4.5:1 on white) |
| white | `#FFFFFF` | surfaces, text on ink |
Functional colors (error red, success green) only for **states** (validation, order status). No decorative color on the storefront; badges are black/white/gray.

## Rules for readable text
- Never place dark text on dark or light on light. Pairs: `text-white` on `bg-black|bg-gray-700+`; `text-black` on `bg-white|bg-gray-100`.
- Text over imagery needs a scrim: `bg-gradient-to-t from-black/80 via-black/40 to-transparent`.
- Muted text: use `text-gray-600` or darker on white (not `gray-400`).

## Golden ratio
- Spacing scale (Fibonacci, px): **5 · 8 · 13 · 21 · 34 · 55 · 89**.
- Radii: 8 / 13 / 21 (`.rounded-phi`, `.rounded-phi-lg`).
- Aspect: `1 / 1.618` (`.aspect-phi`) for tall tiles, `1 / 1.272` (`.aspect-phi-sm`).

## Type
IBM Plex Sans Arabic (+ Hebrew); Latin falls back to a neutral sans. Brand wordmark in hero: `clamp(55px, 12vw, 144px)`.

## Motion
250 ms transitions; hero crossfade (3 scenes), marquee strip (RTL-aware), shimmer on skeletons, `.lift` hover. All of it is disabled under `prefers-reduced-motion`.

## Hero
Full-bleed, brand name first, 3 crossfading scenes (`public/images/hero/*.svg` → replace with real/AI photos), two CTAs (white pill + outline pill). No floating badges or card stack over media.

## Components
Touch targets ≥ 44px. Focus ring via `:focus-visible`. Language switcher opens on tap/click and closes on Escape/outside tap.
