# AboLila store — test report

**Date:** 2026-12-18  
**Branch:** `claude/live-store-fixes` (Claude bundle + Cursor PATH A verify)  
**Baseline merge:** `origin/main` @ `38e3a8e` (AS-26 docs) onto Claude tip `477cf50`  
**Environment:** local PostgreSQL 16 + `pnpm build` / `pnpm start` on `127.0.0.1:3000`  

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## PATH A run (AS-27)

1. Applied `uploads/claude-live-store-fixes.bundle` → tip `477cf50`
2. Merged `origin/main` (AS-26 docs only)
3. `pnpm install` → `prisma generate` → `prisma db push` → `pnpm db:seed` → `pnpm images:demo` → `ALLOW_DEMO_SEED=true pnpm db:seed:demo`
4. `pnpm build` — **pass**
5. `pnpm test:store` — **pass** after one script update (settlements no longer 501)

## Summary

| Area | Result |
|------|--------|
| `permissions-unit.ts` | **Pass** |
| `security-api-smoke.mjs` | **Pass** |
| `ui-ux-smoke.mjs` | **Pass** |
| `full-flow-walkthrough.mjs` | **Pass** (51 paths, 0 issues) |
| `extended-screen-pass.mjs` | **Pass** (132 paths, 0 issues) |
| `deep-store-test.mjs` | **Pass** (22/22; guest COD checkout + track) |
| `exhaustive-ui-api-pass.mjs` | **Pass** (0 issues) |
| Tailwind `@tailwindcss/turbopack` | **Present** (not regresssed) |
| Demo seed entities | companies/media/returns/stock logs present |

## Fix applied during PATH A

| Issue | Fix |
|-------|-----|
| `deep-store-test` / `exhaustive-ui-api-pass` expected settlements POST **501** | Claude implemented real settlements (zod 400 on empty body). Updated scripts to expect **400**. |

## Not verified in this pass (Prompts 2–9 remaining)

- Full browser money walk (zone tax line, WELCOME10, gift wrap, courier→cash→settlement receive) as Playwright steps beyond existing suite
- Contrast audit script + every-screen visual QA
- `click-everything.mjs`
- Remove remaining `@ts-nocheck` (11 files) + lint purity
- Full i18n move of ~128 hardcoded strings
- Security hardening extras (CSP, SVG allowlist removal)
- Real photos / Meta publish (needs owner tokens)
- Live republish smoke after merge

## How to run

```bash
cp .env.example .env
pnpm install
pnpm exec prisma db push
pnpm db:seed
pnpm images:demo
ALLOW_DEMO_SEED=true pnpm db:seed:demo
pnpm build && pnpm start
pnpm exec playwright install chromium
BASE_URL=http://127.0.0.1:3000 pnpm test:store
```

### Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@abolila-store.com` | `SEED_ADMIN_PASSWORD` |
| Staff | `staff@abolila.com` | `SEED_STAFF_PASSWORD` |

Never commit real passwords.
