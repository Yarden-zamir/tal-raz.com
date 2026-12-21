# Architecture & Design Specification — tal-raz.com

## Goal

Run [tal-raz.com](https://tal-raz.com/) ("טל רז — תכשיט של טיול") as a fast, responsive, zero-server **kitshn Active Site** preserving the warm scrapbook aesthetic — lupine wildflower backdrop, parchment sheet, deep royal purple navigation and footer, olive-sage accents, tilted polaroids, hand-calligraphed logo, and complete Hebrew RTL content — backed by a single-source-of-truth `SiteDO` + R2 CMS with versioned public drafts and cross-origin PR redesign previews.

## Technology Stack

- **Framework**: Astro 7 on Vite 8 (`output: "static"`, `compressHTML: true`) + TypeScript 7 (strict), Hebrew RTL (`<html lang="he" dir="rtl">`).
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + custom design tokens in `src/styles/global.css`.
- **CMS and widgets**: [kitshn-cms](https://github.com/Yarden-zamir/kitshn-cms), pinned by commit SHA in `package.json`: build-time live fetcher (`kitshn-cms/fetch`), live content hydrator, versioned drafts and submissions engine, trusted-editor `postMessage` preview receiver, owner toolbar, inline editing, Content Studio, inquiries inbox, slideshow, lightbox, and YouTube facades.
- **Hosting and storage**: kitshn v3 Active Site (`kitshn.recipe.ts`) on `place-edge` (Cloudflare R2 static assets + uploads, and `SiteDO` SQLite collections via `/_kitshn/sdk.js`).
- **Build**: Node 24 (`npm ci && npm run build`). `.github/workflows/kitshn.yml` enables `npm-cache: true` on `Yarden-zamir/kitshn/.github/workflows/kitshn-deploy.yml@main`.
- **Type check**: `npm run check` runs `astro sync` and `tsc --noEmit --runExternalCode` using `@astrojs/ts-content-mapper`.
- **Audit**: `overrides` lifts `css-what` to `^8.1.0`, keeping `npm audit` at 0 vulnerabilities.

## Single-Source-of-Truth Content Architecture

`SiteDO` (`cms`, `cms_drafts`, `cms_submissions`) and R2 (`/_kitshn/uploads/<id>`) are the sole source of truth for mutable site content and uploaded photos. The repository contains no `src/data/*.json` files.

| Collection | Access rules | Purpose |
| --- | --- | --- |
| `cms` | read `view`; write `control` | Live published content: atomic `manifest` row pointing to immutable `sec-<sectionId>-<stamp>` rows (`site`, `pages`, `tours`, `jewelry`). |
| `cms_drafts` | read `view`; write `control`; index `id` | Shareable public drafts (`draft-<slug>` metadata + immutable `dsec-*` section rows) previewable at `https://tal-raz.com/?draft=<slug>`. |
| `cms_submissions` | read/write `control`; index `draftId` | Agent or CLI draft proposals reviewed and applied to drafts from `/admin/#drafts`. |
| `inquiries` | create `view` (rate-limited); read/update/delete `control`; indexes `status`, `topic` | Visitor contact, tour booking, and jewelry order inquiries shown in `/admin/#inbox`. |

### Build-Time Fetch (`src/lib/data.ts`)

1. Static builds call `fetchLiveCmsContent` (`kitshn-cms/fetch`) against `CMS_ORIGIN` (default `https://tal-raz.com`, with automatic fallback to `https://tal-raz.yarden-zamir.com` if `CMS_ORIGIN` is unset and the primary hostname has not propagated yet).
2. Optional build flags:
   - `CMS_DRAFT_ID=<slug>` overlays a draft from `cms_drafts` at build time.
   - `CMS_PREVIEW=1` or `GITHUB_EVENT_NAME=pull_request` marks a PR preview build (`cmsBuildMeta.isPreview = true`, `import.meta.env.PUBLIC_CMS_PREVIEW = "1"`), emits `<meta name="robots" content="noindex, nofollow">` (omitting JSON-LD) on every preview page, and rewrites relative `/_kitshn/uploads/...` paths to the live origin so uploaded photos render on isolated preview hosts.
   - `CMS_FIXTURE_FILE=<path>` or `CMS_OFFLINE=1` (reading gitignored `.cms-cache.json` created by `npm run cms -- pull-cache`) enable deterministic offline builds and tests.
3. `src/lib/cmsConfig.ts` derives empty structural `defaults` via `createEmptyStore(sections)` and sets `authoritative: true`, so no site copy is baked into Git or client JavaScript and Settings hides destructive "reset to default" controls.

### Backups and CLI (`scripts/cms.mjs`)

- `scripts/cms.mjs` (invoked via `npm run cms -- <cmd>`) is a zero-dependency Node script supporting `export [out.json]`, `list-drafts`, `pull-cache`, `draft-set` (using `kitshn op site.rows_mutate` with `ifVersion`), and `submit` (via `kitshn op site.rows_mutate`).
- `.github/workflows/cms-backup.yml` runs daily at 03:00 UTC (and on manual `workflow_dispatch`), exporting live `cms` and `cms_drafts` to `cms-backup.json` and uploading it as a 90-day GitHub Actions artifact.

## Cross-Origin PR Redesign Previews

Legacy in-repo `/v/1/`–`/v/10/` design variants have been retired from `main`. Redesign experiments now run as Git branches with automatic kitshn PR previews (`previews: { suggest: { room: "Public apps" } }`):

- `cmsConfig` sets `trustedPreviewOrigins` to exact allowed origins (`https://tal-raz.com`, `https://tal-raz.yarden-zamir.com`, `http://127.0.0.1:4321`, `http://localhost:4321` — never `"*"`) and `productionAdminUrl: "https://tal-raz.com/admin/"`.
- `isPreviewMode()` detects PR preview builds (`import.meta.env.PUBLIC_CMS_PREVIEW === "1"`) and PR preview hostnames.
- PR preview builds automatically emit `<meta name="robots" content="noindex, nofollow">` on every layout so search engines never index preview deployments.
- In `previewMode`:
  - `hydrateCms` skips reading the preview card's empty `SiteDO` (keeping built live HTML intact) and connects `connectPreviewReceiver`.
  - When embedded inside `https://tal-raz.com/admin/` (`<iframe>`), the page emits `kcms:preview-ready`, applies incoming `kcms:preview-apply` updates live (`reason === "preview"`), supports cross-origin inline editing (`kcms:preview-inline` / `kcms:preview-pick`), and rewrites `/_kitshn/uploads/...` URLs to the production origin.
  - When opened standalone, `initCmsEditor` shows a quiet preview banner linking to `https://tal-raz.com/admin/`, and `/admin/` on the preview host directs the user back to the live Studio instead of touching preview storage.
  - Service worker registration is skipped on preview hosts so reloads stay fresh.

## Visual Identity

### Color Palette
- `--color-purple`: `#5A0165` (navigation bar, sidebar pill header, footer, primary buttons)
- `--color-purple-dark`: `#43004C` (hover/active)
- `--color-purple-soft`: `#7B2486` (focus accents)
- `--color-parchment`: `#E8E3D0` (main sheet container)
- `--color-parchment-light`: `#F5F2E8` (secondary cards)
- `--color-olive`: `#79855D` (tagline, secondary accents)
- `--color-olive-dark`: `#55603E` (readable body links)
- `--color-paper`: `#FFFFFF` (polaroids, slideshow frame, content panels)
- `--color-ink`: `#2B2722` (body text), `--color-muted`: `#635D53` (metadata), `--color-whatsapp`: `#25D366`

### Typography & Graphics
- Primary UI and body: `Heebo` (400, 500, 700); display headings: `Frank Ruhl Libre` (500, 700).
- Full-bleed fixed lupine meadow backdrop (`--meadow-image`, initialized at build time from `site.brand.backdrop.src` and updated live by `onHydrate`).
- Responsive mobile drawer, swipeable hero slideshow, zoomable lightbox, lazy YouTube facades, and optional landline visibility (`[data-landline-item]` hides landline elements at build time and during live/preview hydration when `site.contact.landlineDisplay` is empty).

## Route Structure (Hebrew RTL)

| Page | Route | Legacy Redirect (`public/_redirects`) |
| --- | --- | --- |
| דף הבית | `/` | — |
| מי אני | `/about/` | `/index.php/מי-אני` |
| הבית שלנו | `/our-home/` | `/index.php/לקוחות-ממליצים` |
| גלריית תכשיטים | `/jewelry/` | `/index.php/גלריית-תכשיטים` |
| טבעות | `/jewelry/rings/` | `/index.php/טבעות` |
| עגילים | `/jewelry/earrings/` | `/index.php/עגילים` |
| המלצות מטיילים | `/recommendations/` | `/index.php/המלצות-מטיילים` |
| כתבות וסרטים | `/press/` | `/index.php/כתבות-וסרטים` |
| צור קשר | `/contact/` | `/index.php/צור-קשר` |
| 11 Tour Pages + 3 Walking-Level Pages | `/tours/[slug]/` | `/index.php/<hebrew-tour-slug>` |
| Content Studio and Inquiries Inbox | `/admin/` | — |
| Dynamically CMS-added tour | `/tours/<slug>/` (served via `404.html`) | — |

## DOM Hydration (`src/scripts/cmsBoot.ts` & `src/scripts/cmsRender.ts`)

- `data-cms-text`, `data-cms-paragraphs`, `data-cms-image`, `data-cms-href`, `data-cms-tel`, `data-cms-mailto`, and `data-cms-gallery` mark editable elements with `<section>:<path>` refs.
- Complex lists (`siteNav`, `tourMenu`, `popularTours`, `polaroids`, `links`, `articles`, `videos`, `steps`, `categories`, `jewelrySiblings`, `tourOptions`, `topicOptions`, `prose`) clone Astro-rendered `<template data-tpl>` blocks in `cmsRender.ts`.
- `onHydrate` synchronizes cross-page values (`data-tour-title`, `data-walking-note`, `data-tour-cover`, `data-tour-topic`, `data-jewelry-wa`, `data-wa-text`, `data-photo-count`, `data-shipping-note`, `data-caption-ref`, `data-placeholder-ref`, `data-landline-item`, `data-contact-email-link`, `--meadow-image`, contact form WhatsApp fallback, `document.title`, and dynamic 404 new tours including walking routes and gallery captions) across live load, draft load, and `reason === "preview"` `postMessage` frames.
- `src/lib/content.ts` shares pure formatting rules (jewelry catalog codes, alt text fallbacks, gallery tilts, prose parsing) between Astro build templates and browser renderers.

## Navigation Speed

- **Prefetch & Speculation Rules**: `astro.config.mjs` prefetches same-site links on hover; `BaseLayout.astro` emits Speculation Rules excluding `/admin`, `/_kitshn/*`, `/sw.js`, `[data-no-prerender]`, and `[download]`.
- **Service Worker (`src/pages/sw.js.ts` → `/sw.js`)**: `/_astro/*` and `/images/*` use cache-first in `tal-assets-v2` (capped at 400 entries); clean public HTML navigations use stale-while-revalidate in `tal-pages-<gitSha>-<manifestRev>`. `activate` deletes every older `tal-pages-*` and `tal-assets-*` cache, so bumping the asset cache name evicts replaced images for returning visitors. Non-GET, cross-origin, any URL with a query string (`?draft=...`, `?topic=...`), `Range`, `text/event-stream`, `/_kitshn/*`, `/admin/*`, `/cdn-cgi/*`, and `/sw.js` bypass the cache completely. kitshn serves `404.html` only to `Sec-Fetch-Mode: navigate` requests and answers the worker's own `fetch` with a plain-text 404, so a page navigation that gets a non-HTML 404 receives `/404.html` instead (precached under its own key, never under the missed path). Unknown URLs and tours added in the CMS after the build keep rendering through `404.astro`.
- **Built manifest fast path**: complete live builds without a draft embed `fetchLiveCmsContent`'s `builtManifest` as `<meta name="kcms-built-manifest">`, so anonymous visitors skip section fetches when live content still matches. Preview, draft, partial, offline (`CMS_OFFLINE=1`) and fixture builds never embed it.
- **Editor on demand**: anonymous visitors get only a footer „כניסת מנהל“ link to `/_kitshn/login?next=<this page>`. Owners and draft sessions load the editor chunk and Studio CSS lazily; Studio CSS retries once and, if it still fails, the editor stays closed and a reload notice appears instead of an unstyled toolbar.
- **Draft veil**: `?draft=<slug>` hides the page behind a plain `#faf7f2` surface with a small loading ring until the draft is painted, so the live design never flashes first. `cmsBoot.ts` lifts it as soon as a redesign draft's preview frame mounts, when hydration finishes or fails, or at once when the slug names no draft; an inline 10-second timer is the last resort.
- **LCP**: The home page preloads the first hero slide (`preloadImage`) with `fetchpriority="high"`.
