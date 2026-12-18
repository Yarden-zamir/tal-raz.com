---
name: tal-raz-site
description: Manage content, photos, design changes, review variants (/v/1/-/v/10/), and live kitshn deployments for Tal Raz's site (tal-raz.com). Use whenever Tal asks to edit text, add tours or jewelry, upload photos, tweak the design, promote a variant, check inquiries, or publish changes.
---

# Managing tal-raz.com

## Decide the fastest path for Tal's request

| What Tal wants | Best path |
| --- | --- |
| Quick text, tour, jewelry, or photo update on the live site | Either guide her to click **כניסת מנהל** at the bottom of `https://tal-raz.yarden-zamir.com/` (or open `/admin/`) to edit directly in the browser — **or** edit `src/data/*.json` here and push to `main`. |
| New page, layout/style redesign, or promoting a `/v/N/` variant to `/` | Edit code in this repo, preview locally with `npm run dev`, verify with `npm run check && npm run build`, then commit and push to `main`. |
| Check or reply to visitor inquiries | Open `https://tal-raz.yarden-zamir.com/admin/#inbox` (signed in as `talraz20@gmail.com`). |

## Before editing `src/data/*.json`

Check whether live CMS overrides exist on the deployed site (public read, requires no login):

```sh
curl -fsS https://tal-raz.yarden-zamir.com/_kitshn/data/cms/manifest
```

- **404 (no manifest):** No live overrides exist. Edits to `src/data/*.json` go live immediately on push.
- **200 with `"sections": { ... }`:** Any section listed there overrides `src/data/<section>.json` in visitors' browsers.
  - To bring Tal's `/admin/` edits into Git first: ask her to open `/admin/#settings` → **ייצוא כל התוכן (JSON)**, save the file, and give it to you; merge the changes into `src/data/*.json`, push, and then reset that section in `/admin/#settings` (**איפוס לברירת המחדל**) so Git becomes the single source of truth again.

## Adding or replacing photos in Git

1. Never place raw `.heic`, `.heif`, or huge multi-MB files directly into `public/images/`.
2. Convert and resize images to max `1600px` wide (WebP quality ~84, or JPEG if WebP tooling is absent) and save them in `public/images/` with clean lowercase ASCII filenames (e.g. `public/images/ring-130.webp`).
   - On macOS, `sips -Z 1600 -s format jpeg input.heic --out public/images/photo.jpg` converts HEIC without extra installs; if `cwebp` or `sharp` is available, prefer `.webp`.
3. Reference the image as `/images/<filename>` in `src/data/*.json` with accurate `width`, `height`, and Hebrew `alt` (and `caption` for jewelry catalog serials, e.g. `"130"`).
4. Note: images uploaded through the live `/admin/` browser editor are automatically converted from HEIC and compressed to WebP in the browser — no terminal step needed.

## Promoting a design variant (`/v/1/`–`/v/10/`) to the live site (`/`)

The preview variants under `src/variants/` and `src/pages/v/` are `noindex` and render built-in JSON without CMS hydration. When Tal chooses a winning variant (or asks to combine elements from several):

1. Keep `src/lib/cmsConfig.ts`, `src/scripts/cmsBoot.ts`, and `src/scripts/cmsRender.ts` wired to the promoted pages (add `data-cms-text`, `data-cms-paragraphs`, `data-cms-image`, `data-cms-gallery`, `data-cms-list`, and `<template data-tpl>` where lists re-render, plus `<span data-cms-auth-slot></span>` in the footer) so `/admin/` and inline editing continue to work seamlessly.
2. Keep `src/pages/admin.astro`, `src/pages/404.html` (dynamic new-tour renderer), `src/pages/sw.js.ts`, `public/_redirects`, and `src/pages/contact.astro` (form posting to `inquiries`) intact.
3. Ask Tal whether to remove the unused `/v/*` preview routes once she is happy with the new `/` (removing unused preview pages also makes deploys faster).
4. Test both desktop (`1440px`) and mobile (`390px`) layouts before pushing.

## Previewing, verifying, and publishing

**On a local computer:**

```sh
git pull --rebase origin main
npm run dev       # Local preview at http://localhost:4321
```

**On mobile / Claude Code on the Web (cloud sandbox):**
Do not tell Tal to open `localhost`. Instead, commit to a feature branch and open a Pull Request — `kitshn.recipe.ts` has `previews: true`, so GitHub Actions automatically deploys a live preview URL on kitshn that Tal can tap on her phone. Once she approves, merge the PR to `main` to publish live (closing/merging the PR cleans up the preview automatically).

**Before pushing any change (local or cloud):**

```sh
npm run check     # Type-checks .ts and .astro files
npm run build     # Builds static site into dist/
```

Commit with a clear message and push to `main`:

```sh
git add <changed files>
git commit -m "<short description>"
git push origin main
```

Watch the automatic GitHub Actions deployment to kitshn and verify live:

```sh
gh run list -R Yarden-zamir/tal-raz.com -L 1
gh run watch --exit-status -R Yarden-zamir/tal-raz.com
curl -fsSI https://tal-raz.yarden-zamir.com/ | head -n 5
```

If `gh run watch` reports a failure, read the failed step with `gh run view --log-failed -R Yarden-zamir/tal-raz.com` before retrying. Do not guess or push empty commits without checking the log.

## Optional: `kitshn` CLI (not required for routine work)

Tal does **not** need `kitshn` CLI to edit content (`/admin/`), edit code, preview locally, or deploy (`git push origin main`). Install or use `kitshn` CLI only if she wants terminal access to inspect/reset live CMS rows (`site.rows_list` / `site.rows_mutate`), check uploads (`site.uploads_stats`), or run `kitshn try` locally:

```sh
export KITSHN_SERVER=https://kitshn.yarden-zamir.com
kitshn login      # Signs in with talraz20@gmail.com
```
