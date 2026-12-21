# Agent Runbook — Claude + Cursor (ABOLILA STORE / أبوليلى)

Single source of truth for **how Claude and Cursor (Grok Build) work together** on this repo.
Read this, then `docs/project-tracker.md`, `docs/test-report.md`, `docs/design-system.md`, `docs/requirements-matrix.md`.

## 1. Hard product rules (never break)
1. **COD only.** No Visa / cards / PayPal / Stripe / any online payment — in code, copy, FAQ, or widgets.
2. Languages **ar / en / he**; RTL for ar and he. Every visible string lives in `messages/{ar,en,he}.json` (keys must stay in parity — see §5).
3. Brand: **أبوليلى** (one word) · **AboLila** · **אבוליילי**. Brand is hero-level on branded pages.
4. Design: monochrome black/white/gray + golden-ratio spacing (`docs/design-system.md`). No purple gradients, no cream+terracotta, no Inter/Roboto/Arial as primary font, no floating badges on hero media.
5. Guest checkout with phone normalization (+970/+972), zone delivery fees (West Bank / Jerusalem / Inside Israel), coupons (e.g. `WELCOME10`), multi-tier discount campaigns.
6. **No fake data on the storefront** (no random "N people viewing", fake purchase popups, invented policies).
7. **Secrets:** never commit real passwords/keys. Admin seed uses `SEED_ADMIN_PASSWORD`; production requires `JWT_SECRET`; image AI uses `IMAGE_AI_API_KEY`. Never print secrets.
8. **Critical live bug — never regress:** Tailwind must be wired via `@tailwindcss/turbopack` in `next.config.ts`. If the live site looks like unstyled HTML, check this first.

## 2. Ownership split
| Area | Lead | Supporting |
|---|---|---|
| UI/UX design system, Tailwind/theme, visual polish | **Cursor** | Claude (audits, fixes via PR) |
| Merges to `main`, stable tags, Grok Build publish, live URL | **Cursor** | — (Claude never republishes) |
| Backend slices, i18n parity, docs, tests, audits | Claude | Cursor |

## 3. Branches and PRs
- Claude works on `claude/<slice>`, Cursor on `cursor/<slice>`. Never force-push `main`. Never push straight to `main`.
- Before starting: `git fetch && git pull origin main`. If a `cursor/*` branch/PR already covers the same files, **don't duplicate it** — rebase onto it or coordinate in the PR.
- One slice = one PR to `main`. PR body: what changed, which requirement rows (`docs/requirements-matrix.md`) it touches, what was tested and what was not.

## 4. Mandatory sequence for every change
```
finish ALL fixes  →  rebuild  →  pnpm test:store  →  PR  →  Cursor merges + republishes
```
Never run the tests while fixes are unfinished. When something fails: read the logs, fix the cause, rebuild, re-test.
After a tested `main`, Cursor tags `stable-YYYY-MM-DD.N`.

### Commands
```bash
pnpm init:store                                  # deps, env, prisma generate, schema, safe seed if catalog empty
pnpm exec playwright install chromium            # once
pnpm build
pnpm start                                       # safe cache cleanup, keeps production .next
pnpm test:store                                  # whole suite
pnpm exec tsc --noEmit && pnpm lint
# Shop wipe is separate: CONFIRM_SHOP_RESET=YES-RESET-ABOLILA pnpm reset:shop
```

## 5. Definition of done (checklist for every PR)
- [ ] `tsc --noEmit` clean; no new lint errors.
- [ ] i18n parity: same key set in ar/en/he (script in §7).
- [ ] No hardcoded `locale === "ar"` strings in code you touched — use `useTranslations`/messages.
- [ ] **Readability:** no black-on-black / gray-on-gray; text ≥ 4.5:1 (≥ 3:1 large). Text over images sits on a dark gradient scrim.
- [ ] **Every button/link does something** (or is removed / honestly marked "coming soon"). No `href="#"` left on user-facing links.
- [ ] Mobile 390px: no horizontal scroll in ar/en/he; touch targets ≥ 44px; language switcher works by tap.
- [ ] Next 16: `params` is a `Promise` in server pages (`await params`); client pages use `useParams()`.
- [ ] `docs/project-tracker.md` + `docs/test-report.md` updated.

## 6. Handoff: Claude → Cursor (what Cursor does after Claude's PR)
1. Review the PR; run the §4 commands locally or in the Codespace.
2. **Visual polish pass** (Cursor leads): compare against `docs/design-system.md`; fix spacing/typography/imagery. Replace the placeholder SVGs in `public/images/{hero,categories}` with real photography or AI-generated images (`docs/ai-media-prompts.md`) — keep file names or update the page.
3. Merge to `main`, republish to Grok Build, smoke-check the live URL in all three locales (desktop + mobile).
4. Tag `stable-YYYY-MM-DD.N`.
5. Work the next items from `docs/enhancement-ideas.md` in phase order.

## 7. Handy scripts
```bash
# i18n key parity
node -e 'const k=o=>Object.entries(o).flatMap(([a,b])=>typeof b==="object"?k(b).map(x=>a+"."+x):[a]);const s=l=>new Set(k(require("./messages/"+l+".json")));const [a,e,h]=["ar","en","he"].map(s);console.log(a.size,e.size,h.size,[...a].filter(x=>!e.has(x)||!h.has(x)))'
```

## 8. Local / online preview
- **Codespaces (free tier):** open `https://github.com/codespaces/new?hide_repo_select=true&ref=main&repo=Abolila/estore-clothes-abolila-test`, then `bash .devcontainer/setup.sh` (calls `pnpm init:store`) and `pnpm dev` (port 3000 → "Open in Browser").
- **Live:** Cursor republishes to Grok Build (`https://abolila-store.apps.grok.bot`, private).

## 9. Phase-A kit (design chat history)
`docs/phase-a-kit/` keeps the original multi-agent kit from the planning chat: `PROJECT_BRIEF.md`, the 30-task `BACKLOG-original.md` (incl. Hebrew/regions 025–027 and AI media 028–030) and the role agents (architect / frontend / backend / qa / reviewer). Use it as reference; the live tracker is `docs/project-tracker.md`.
