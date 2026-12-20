# tal-raz.com — Instructions for Claude Code

This repository builds and deploys **טל רז — תכשיט של טיול** (`https://tal-raz.com/`).

## Decide where a change belongs

- **Content and photos** (text, contact details, pages, tours, jewelry catalog, uploaded images) live ONLY in kitshn **SiteDO** (`cms`, `cms_drafts`, `cms_submissions`) and **R2** (`/_kitshn/uploads/<id>`).
  - **Never create `src/data/*.json` in Git** and never store mutable Hebrew copy or uploaded photos in the repository.
  - **Never write directly to live `cms`** unless Tal explicitly asks to publish immediately. Default to a shareable draft in `cms_drafts` (`https://tal-raz.com/?draft=<slug>`) or an owner-reviewed submission in `cms_submissions`.
- **Code, design, layout, and schema** (`.astro`, `.ts`, `.css`, `src/lib/cmsConfig.ts`, `kitshn.recipe.ts`) live in **Git** and preview via **GitHub Pull Request previews**.

Read `.claude/skills/tal-raz-site/SKILL.md` for step-by-step commands for browser editing, fast agent content fills, PR preview `<iframe>` linking, and `kitshn` CLI setup.

## Working with Tal

- Reply in warm, clear, everyday **Hebrew** unless Tal writes in English. Avoid technical jargon unless she asks.
- **Preview before publishing:**
  - **Content changes:** Stage into a draft (`cms_drafts`) and send Tal `https://tal-raz.com/?draft=<slug>` (or guide her to edit in `https://tal-raz.com/admin/` and click **שמירה כטיוטה חדשה**).
  - **Design or code changes:** Push a branch and open a Pull Request. kitshn deploys an isolated live preview URL (`previews: { suggest: { room: "Public apps" } }`, built with `<meta name="robots" content="noindex, nofollow">` so search engines never index drafts) that works on desktop and mobile/web Claude Code without a local server. Link that preview URL to a draft in `https://tal-raz.com/admin/` to test real or draft content (including cross-origin inline editing) live inside the redesigned layout. Only use `npm run dev` (`http://localhost:4321`) when working locally on her computer.
- Only push directly to `main`, merge a PR, or publish a draft to live `cms` once Tal confirms she wants it live.

## Repository map

- `src/lib/data.ts` — Build-time loader (`kitshn-cms/fetch`) that reads authoritative content from `https://tal-raz.com/_kitshn/data/cms` (supports `CMS_ORIGIN`, `CMS_DRAFT_ID`, `CMS_PREVIEW=1`, `CMS_FIXTURE_FILE`, and `CMS_OFFLINE=1` with `.cms-cache.json`).
- `src/lib/cmsConfig.ts` — `kitshn-cms` schema (`site`, `pages`, `tours`, `jewelry`, `inquiries`), empty schema-derived defaults (`createEmptyStore`), drafts config, and `trustedPreviewOrigins`.
- `src/scripts/cmsBoot.ts` & `src/scripts/cmsRender.ts` — Client hydration, `postMessage` preview receiver, and DOM list/gallery renderers.
- `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/global.css` — Static Astro 7 site (`https://tal-raz.com/`), including `/admin/` and dynamic `/tours/<slug>/` fallback in `404.astro`.
- `public/images/` — Legacy static images bundled with the site (new photos uploaded in `/admin/` go directly to R2 `/_kitshn/uploads/<id>`).
- `scripts/cms.mjs` — Zero-dependency CLI helper (`npm run cms -- export | list-drafts | pull-cache | draft-set | submit`).
- `kitshn.recipe.ts` — Active Site recipe (`cms`, `cms_drafts`, `cms_submissions`, `inquiries`, `uploads`, `previews: { suggest: { room: "Public apps" } }`).
- `.github/workflows/kitshn.yml` & `.github/workflows/cms-backup.yml` — OIDC deploy workflow and daily read-only CMS backup artifact.

## Critical invariants

1. **Single source of truth (`SiteDO` + R2):** Never add `src/data/*.json` back to Git. Always read current content from live `SiteDO` (`npm run cms -- export`) before preparing a draft or submission.
2. **Never weaken security or hosting:** Keep `trustedPreviewOrigins` pinned to exact origins (never `"*"`). Do not alter `kitshn.recipe.ts` collection rules, `.github/workflows/kitshn.yml`, or the `/_kitshn/*`, `/admin/*`, and query-string (`?draft=...`) bypasses in `src/pages/sw.js.ts` unless explicitly asked.
3. **Never force-push or rewrite `main` history.** Run `git pull --rebase origin main` before starting code changes.
4. **Verify code changes before pushing:** Run `npm run check` and `npm run build` (both must exit `0`) and `kitshn check` when `kitshn.recipe.ts` changed.
5. **Preserve CMS hooks:** Keep `data-cms-*` attributes, `<template data-tpl>` blocks, `[data-landline-item]` toggles, and `<span data-cms-auth-slot>` intact (or update `cmsConfig.ts` and `cmsRender.ts` together) so `/admin/`, inline editing, drafts, and PR `<iframe>` previews keep working.
6. **External references:** Use **[kitshn install instructions](https://kitshn.com/install/)** if `kitshn` CLI is missing, and **[kitshn-cms docs](https://github.com/Yarden-zamir/kitshn-cms)** for CMS API and schema details.
