---
name: tal-raz-site
description: Manage content, photos, versioned drafts, agent submissions, design PR previews, and live deployments for Tal Raz's site (https://tal-raz.com/). Use whenever Tal asks to edit text, add tours or jewelry, upload photos, stage a draft, change the design, link a PR preview, check inquiries, or publish changes.
---

# Managing tal-raz.com

## Decide the path first

| Request | Source of truth | Action |
| --- | --- | --- |
| Edit text, contact info, tours, jewelry, or upload photos manually | `SiteDO` + R2 | Guide Tal in the browser at `https://tal-raz.com/admin/` (or inline on any page). |
| Bulk or agent-assisted content fill (new tour text, catalog entries, rewrites) | `SiteDO` (`cms_drafts` / `cms_submissions`) | Export live JSON, edit a section JSON file, push to a draft via `npm run cms -- draft-set` (or `submit`), send Tal `https://tal-raz.com/?draft=<slug>`. |
| Design, layout, CSS, new route, or CMS schema change | Git + PR preview | Work on a branch, open a PR for a live preview URL, link it in `https://tal-raz.com/admin/` for live `<iframe>` preview, merge only after approval. |
| Check or reply to visitor inquiries | `SiteDO` (`inquiries`) | Open `https://tal-raz.com/admin/#inbox` (signed in as `talraz20@gmail.com`). |

Never create `src/data/*.json` in Git. Live `SiteDO` (`cms`) and R2 (`/_kitshn/uploads/<id>`) are the sole source of truth for site content and uploaded photos.

---

## 1. Editing pages and photos in the browser

1. Open `https://tal-raz.com/` and click **כניסת מנהל** in the footer, or go directly to `https://tal-raz.com/admin/`.
2. Sign in with `talraz20@gmail.com` (`control` access).
3. Choose how to edit:
   - **Inline on any page:** Click **עריכה בדף** in the owner toolbar, then click any outlined text, image, or gallery.
   - **Full Content Studio:** Open **עורך תוכן מלא** (or `https://tal-raz.com/admin/`) to edit `site`, `pages`, `tours` (including adding new tours), and `jewelry`.
4. **Uploading photos:** Drop or select photos directly in any image or gallery field (including iPhone `.heic` / `.heif` photos — `kitshn-cms` automatically decodes HEIC, resizes to max 1600 px, compresses to WebP/JPEG, and uploads to R2 at `/_kitshn/uploads/<id>`).
5. **Saving live vs drafts:**
   - When editing the **live site**: choose **פרסום לאתר החי** (publishes immediately to `cms`) or **שמירה כטיוטה חדשה…** (creates a shareable draft at `https://tal-raz.com/?draft=<slug>` without changing the live site).
   - When editing an **existing draft**: the save dialog offers three choices — **עדכון הטיוטה** (updates the draft in place), **שמירה כטיוטה חדשה…** (forks into a new draft), or **פרסום הטיוטה לאתר החי** (promotes atomically to live `cms` with revision conflict protection).
6. To reclaim R2 storage after replacing photos, open `https://tal-raz.com/admin/#settings` and run **ניקוי תמונות שאינן בשימוש** (checks live `cms` and every open draft before deleting unreferenced uploads).

---

## 2. Fast agent content fill (CLI / `kitshn op`)

Use this workflow when filling multiple fields, drafting a new tour, or batch-updating jewelry without touching Git or the live site.

### Export current live content (read-only, no login required)

```sh
npm run cms -- export cms-current.json
npm run cms -- list-drafts
```

Keep exported JSON files out of Git (delete temporary JSON files when done, or store them outside the repo).

### Stage a shareable draft in `cms_drafts` (requires `kitshn` CLI with `control`)

Edit one section JSON file (for example `/tmp/tours.json` containing `{ "items": [ ... ] }`), then run:

```sh
npm run cms -- draft-set \
  --id spring-tours \
  --title "טיולי אביב" \
  --section tours \
  --file /tmp/tours.json
```

Optional PR metadata flags (also links the draft to a redesign PR preview in Studio):

```sh
npm run cms -- draft-set \
  --id spring-tours \
  --title "טיולי אביב" \
  --section tours \
  --file /tmp/tours.json \
  --branch redesign/spring \
  --pr 12 \
  --preview-url https://tal-raz-com-pr-12.yarden-zamir.com/
```

The command writes an immutable `dsec-*` section row, creates or patches `draft-<slug>` with `ifVersion`, and prints `https://tal-raz.com/?draft=spring-tours`. Share that URL with Tal so she can inspect it on any device and publish from `/admin/` when ready.

### Propose a reviewable submission in `cms_submissions`

When Tal should explicitly click **החלה לטיוטה** in `https://tal-raz.com/admin/#drafts` before updating a draft:

```sh
npm run cms -- submit \
  --draft spring-tours \
  --section pages \
  --file /tmp/pages.json \
  --note "Updated spring intro text"
```

`submit` writes the proposal to `cms_submissions` via `kitshn op site.rows_mutate`.

### Direct `kitshn op site.rows_mutate` contract

Card ID: `app-tal-raz-com-1502387960-prod`. Stay under 240 KiB per row (kitshn row cap is 256 KiB). Valid section IDs: `site`, `pages`, `tours`, `jewelry`.

```sh
kitshn op site.rows_mutate --input - <<'EOF'
{
  "cardId": "app-tal-raz-com-1502387960-prod",
  "collection": "cms_submissions",
  "action": "create",
  "data": {
    "draftId": "spring-tours",
    "title": "טיולי אביב",
    "schemaVersion": 1,
    "note": "Proposed homepage intro update",
    "sections": {
      "pages": { "home": { "introTitle": "כותרת מעודכנת" } }
    }
  }
}
EOF
```

Never mutate `cms/manifest` directly unless Tal explicitly asks to publish live immediately.

---

## 3. Code and design changes (PR previews + live Studio `<iframe>`)

Works identically on desktop and mobile/web Claude Code with no local server.

1. Sync and branch from `main`:

```sh
git pull --rebase origin main
git checkout -b redesign/<short-name>
```

2. Edit `.astro`, `.ts`, `.css`, or `src/lib/cmsConfig.ts`. Keep `data-cms-*` attributes, `<template data-tpl>` blocks, `[data-landline-item]`, and `<span data-cms-auth-slot>` wired to `src/scripts/cmsRender.ts`.
3. Verify before pushing (fetches live content from `https://tal-raz.com` at build time):

```sh
npm run check
npm run build
```

For offline local development, cache live content once and run with `CMS_OFFLINE=1`:

```sh
npm run cms -- pull-cache
CMS_OFFLINE=1 npm run dev
```

4. Push the branch and open a Pull Request:

```sh
git push -u origin redesign/<short-name>
gh pr create --fill
```

5. kitshn automatically builds the PR with `GITHUB_EVENT_NAME=pull_request` (`previewMode: true`, `<meta name="robots" content="noindex, nofollow">` on every page, live content fetched from `https://tal-raz.com`, upload URLs rewritten to production R2) and deploys a live preview URL in the `Public apps` room.
6. **Test real or draft content live inside the PR redesign:**
   - Open `https://tal-raz.com/admin/#drafts`, select or create a draft, open **פרטי טיוטה**, and paste the PR preview URL (or pass `--preview-url <url> --pr <num> --branch <name>` to `npm run cms -- draft-set`).
   - Click **תצוגה מקדימה חיה** in the Studio. The Studio embeds the PR preview in an `<iframe>`, streams every text and photo edit live over `postMessage` (`trustedPreviewOrigins`), and supports cross-origin inline editing without giving the preview write access to production `SiteDO`.
   - Opening the PR preview URL directly shows a quiet banner linking back to `https://tal-raz.com/admin/` and never writes to the preview card.
7. Once Tal approves, merge the PR to `main`. Watch the production deploy and verify live:

```sh
gh run list -R Yarden-zamir/tal-raz.com -L 1
gh run watch --exit-status -R Yarden-zamir/tal-raz.com
curl -fsSI https://tal-raz.com/ | head -n 5
```

If a workflow run fails, inspect `gh run view --log-failed -R Yarden-zamir/tal-raz.com` before retrying.

---

## 4. Installing and logging into `kitshn` CLI (when needed)

You do **not** need `kitshn` CLI for browser editing (`/admin/`), read-only `export` / `list-drafts` / `pull-cache`, or GitHub PR deploys. Install it when running `draft-set`, `submit`, `kitshn check`, `kitshn try`, or direct `kitshn op` commands:

1. Follow the **[kitshn install instructions](https://kitshn.com/install/)**.
2. Sign in to the server (with `talraz20@gmail.com` or Yarden's account):

```sh
export KITSHN_SERVER=https://kitshn.yarden-zamir.com
kitshn login
```

3. For CMS schema, drafts, and preview bridge reference, see **[kitshn-cms docs](https://github.com/Yarden-zamir/kitshn-cms)**.
