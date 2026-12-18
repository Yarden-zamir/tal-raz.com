# tal-raz.com — Instructions for Claude Code

This repository builds and deploys **טל רז — תכשיט של טיול** (`https://tal-raz.yarden-zamir.com/`).

## Working with Tal

- Reply in warm, clear, everyday **Hebrew** unless Tal writes in English. Avoid technical jargon unless she asks.
- **Preview before publishing:**
  - On a local computer (macOS/Windows): start `npm run dev` (`http://localhost:4321`) and open it in her browser so she can review before pushing to `main`.
  - In a cloud/mobile Claude Code session (where she cannot open `localhost`): never ask her to open `localhost`. Push to a new branch and open a GitHub Pull Request — kitshn automatically builds and deploys a live preview URL (`previews: true`) she can open on her phone, and merging the PR publishes to `https://tal-raz.yarden-zamir.com/`.
- Only push directly to `main` (or merge a PR) once she confirms she likes the result, or when she explicitly asks to publish immediately. Pushing to `main` deploys the live site automatically via GitHub Actions — she does not need `kitshn` CLI for normal code or content edits.
- Read `.claude/skills/tal-raz-site/SKILL.md` for procedures on editing content, adding photos, changing design, promoting a review variant (`/v/1/`–`/v/10/`), syncing `/admin/` edits, and verifying live deploys.

## Repository map

- `src/data/` — Built-in Hebrew content:
  - `site.json` — brand name, tagline, contact details (phone, WhatsApp, email, YouTube), sidebar bio, navigation.
  - `pages.json` — home hero slides & intro, About, Our Home, Recommendations (23 letters), Press & YouTube videos.
  - `tours.json` — all 14 tours (11 sidebar tours + 3 walking levels) and their photo galleries.
  - `jewelry.json` — ordering guide, categories, rings, and earrings (each photo's `caption` is its catalog serial number).
- `public/images/` — Local optimized WebP/PNG images. Keep new photos resized (max 1600px) and compressed as `.webp` (or `.jpg`). Never commit raw `.heic` or multi-megabyte camera originals.
- `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/global.css` — The live site (`/`).
- `src/variants/` & `src/pages/v/` — Design review variants (`/v/1/`–`/v/10/`, `noindex`).
- `src/lib/cmsConfig.ts` & `src/scripts/cmsRender.ts` — Schema and live DOM hydration for `kitshn-cms` (`/admin/`).

## Critical invariants

1. **Live CMS overrides beat `src/data/*.json`:** If Tal previously edited a section (`site`, `pages`, `tours`, `jewelry`) through the live browser editor at `https://tal-raz.yarden-zamir.com/admin/`, that published override takes precedence over edits to `src/data/*.json` for that section until it is reset or synced. Before editing `src/data/*.json`, check `https://tal-raz.yarden-zamir.com/_kitshn/data/cms/manifest` (public read, no login needed): if it returns HTTP `200` and lists the section you plan to change, tell Tal and follow the sync procedure in `.claude/skills/tal-raz-site/SKILL.md`.
2. **Never break hosting or auth:** Do not edit `kitshn.recipe.ts`, `.github/workflows/kitshn.yml`, or the `/_kitshn/*` and `/admin/*` bypasses in `src/pages/sw.js.ts` unless Tal explicitly asks for a hosting change and you understand the kitshn Active Site rules in `kitshn.md`.
3. **Never force-push or rewrite `main` history.** Always run `git pull --rebase origin main` before starting work if the repo might have updates from Yarden.
4. **Verify before pushing:** Always run `npm run check` and `npm run build` and confirm both exit `0` before committing and pushing.
5. **Preserve `data-cms-*` attributes:** When changing layouts or promoting a variant to `/`, keep `data-cms-*` hooks and `<template data-tpl>` blocks intact (or update `cmsConfig.ts` + `cmsRender.ts` together) so Tal's browser editor at `/admin/` continues to work.
