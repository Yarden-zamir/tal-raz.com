# Architecture & Design Specification — tal-raz.com

## Goal

Rebuild [tal-raz.com](https://www.tal-raz.com/) ("טל רז — תכשיט של טיול") from legacy PHP 5.4 / Joomla 960px-fixed into a fast, responsive, zero-server **kitshn Active Site** preserving the exact warm scrapbook aesthetic, lupine wildflower backdrop, parchment card container, deep royal purple navigation & footer, olive-sage typography accents, tilted polaroids, original hand-calligraphed logo, and complete Hebrew content, while delivering crisp modern responsiveness, lightbox galleries, lazy video facades, and a working kitshn contact/booking backend.

## Technology Stack

- **Framework**: Astro 7 on Vite 8 (`output: "static"`, `compressHTML: true`) + TypeScript 7 (strict), Hebrew RTL (`<html lang="he" dir="rtl">`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS tokens in `src/styles/global.css`
- **Content editing and widgets**: [kitshn-cms](https://github.com/Yarden-zamir/kitshn-cms), pinned by commit in `package.json`: the live content hydrator, the owner toolbar, inline page editing, the Content Studio, the inquiries inbox, the slideshow, the lightbox and the YouTube facades.
- **Hosting & Backend**: kitshn v3 Active Site (`kitshn.recipe.ts`) on `place-edge` (Cloudflare R2 + SiteDO SQLite via `/_kitshn/sdk.js`)
- **Build**: Node 24 (`npm ci && npm run build`).
- **Type check**: `npm run check` runs `astro sync` and `tsc --noEmit --runExternalCode`; `@astrojs/ts-content-mapper` lets TypeScript 7 check `.astro` files, because `astro check` refuses TypeScript 7.
- **Whitespace**: Astro 7 applies JSX whitespace rules by default, which drop the space between inline elements on separate lines. `compressHTML: true` keeps Astro 5's lossless output.
- **Audit**: `overrides` lifts `css-what` (svgo, through astro) to `^8.1.0`, so `npm audit` reports no vulnerabilities.

## Visual Identity (Faithful to Original)

### Color Palette
- `--color-purple`: `#5A0165` (top navigation bar, sidebar `"בטיולים שלי..."` pill header, footer bar, primary CTA buttons, active states)
- `--color-purple-dark`: `#43004C` (hover/active shade)
- `--color-purple-soft`: `#7B2486` (subtle highlight / focus accents)
- `--color-parchment`: `#E8E3D0` (main centered sheet container background, matching `.rt-container`)
- `--color-parchment-light`: `#F5F2E8` (subtle secondary card tint)
- `--color-olive`: `#79855D` (tagline below logo, secondary headings, accents)
- `--color-olive-dark`: `#55603E` (accessible darker olive for readable body links)
- `--color-paper`: `#FFFFFF` (polaroid frames, hero slideshow frame, map note card, content panels)
- `--color-ink`: `#2B2722` (warm charcoal body text)
- `--color-muted`: `#635D53` (secondary metadata)
- `--color-whatsapp`: `#25D366` (WhatsApp quick-contact action)

### Signature Graphics (Preserved from Original)
- Full-bleed Lupine wildflower meadow backdrop: `/images/lupine-bg.webp` (covering the entire viewport cleanly with `background-size: cover; background-attachment: fixed;` so it never terminates in a blank beige band!)
- Hand-calligraphed logo: `/images/logo.png` (`"תכשיט של טיול / טל רז"`)
- Tal's polaroid portrait in sidebar: `/images/tal-portrait.png`
- Handwritten `"להמלצות מטיילים"` ribbon link in sidebar: `/images/recommendations-ribbon.png`
- Three tilted home polaroids: `/images/polaroid-1.png`, `/images/polaroid-2.png`, `/images/polaroid-3.png`
- Eight home Wadi Ara slideshow photos: `/images/hero-1.webp` .. `/images/hero-8.webp`
- Wadi Ara location map: `/images/wadi-ara-map.webp`

### Typography
- Primary Hebrew UI & Body: `Heebo` (weights 400, 500, 700) — warm, crisp, ultra-legible modern Israeli sans-serif
- Display / Editorial Accents: `Frank Ruhl Libre` (weights 500, 700) for poetic page titles & section headers where appropriate
- Loaded cleanly via Google Fonts (`display=swap`).

### Clear-Upside Visual Polish (Same Visual Style)
1. **True Mobile & Tablet Responsiveness**: Replaces `viewport="width=960px"` with fluid layout, mobile hamburger menu, and accessible collapsible `"בטיולים שלי..."` tours drawer on mobile.
2. **Seamless Lupine Backdrop**: Full-viewport cover background with gentle bottom vignette, eliminating the harsh mid-page cutoff on tall pages.
3. **Interactive Polaroids & Framed Slideshow**: Preserves the tilted white-bordered polaroid look with smooth hover-straighten transitions, plus a silky crossfade slideshow with swipe, dots, and keyboard support.
4. **Zoomable Full-Screen Lightbox**: Replaces legacy Joomla RokBox/Widgetkit with the kitshn-cms lightbox: keyboard arrows/Esc, touch swipe, item counter, serial-number captions on jewelry photos and readable zoom on the 23 scanned recommendation letters. Order links sit on each jewelry card.
5. **Lazy YouTube Facades**: All 5 videos on `כתבות וסרטים` render crisp local thumbnails with play buttons and hydrate `youtube-nocookie.com` embeds only on click.
6. **Zero Broken Links**: Fixes the old 404 `/index.php/תליונים` link cleanly (explaining pendants are crafted in studio / by custom order) and maps all legacy `/index.php/<hebrew>` URLs via `public/_redirects`.
7. **Working Modern Contact Form**: Replaces broken Joomla RSForm + CAPTCHA with a clean kitshn Active Site `inquiries` form + instant WhatsApp / phone / email actions.

## Route Structure (Hebrew RTL)

| Page | Clean Route | Legacy Redirect (`public/_redirects`) |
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
| עורך התוכן ותיבת הפניות (kitshn control) | `/admin/` | — |
| טיול שנוסף בעורך | `/tours/<slug>/` (served by `404.html`) | — |
| גרסאות עיצוב לבדיקה (noindex) | `/v/1/` .. `/v/10/`, `/v/<n>/tours/<slug>/`, `/v/<n>/jewelry/`, `/v/10/tours/`, `/v/10/house/`, `/v/10/consulting/` | — |

## Active Site Features (`/_kitshn/sdk.js`)

- **Contact & Booking Form (`/contact/`)**: Adds an `inquiries` row through `submitCollectionRow` (`kitshn-cms/client`) with `name`, `email`, `phone`, `topic` (auto-selected from `?topic=...`), `groupSize`, `preferredDate`, `message`. Handles 429 rate limits and provides one-click WhatsApp and email fallbacks.
- **Owner login**: every footer holds `<span data-cms-auth-slot>`. Visitors see a quiet „כניסת מנהל“; Members with `control` see „עריכת אתר“ and the floating Hebrew owner toolbar (עריכה בדף, עורך תוכן מלא, פניות, התנתק).
- **`/admin/`** mounts the full-page Content Studio and inquiries inbox (`mountCmsStudio`). Without `control` it shows a sign-in gate.

## Content Editing (kitshn-cms)

`src/lib/cmsConfig.ts` holds the Hebrew RTL schema. Its defaults are the site's own data files, so the built pages are the defaults and published edits patch them in the browser.

| Section (KV key) | Covers |
| --- | --- |
| `site` (`cms-sec-site`) | Brand name, tagline, logo, lupine backdrop; sidebar heading, portrait, bio and ribbon; phones, WhatsApp, email, YouTube, location and map link |
| `pages` (`cms-sec-pages`) | Home (8-slide hero, 3 polaroids, intro note, Wadi Ara map), About, Our Home (text, links, 6 photos), Recommendations (23 letters), Press (articles and 5 videos) |
| `tours` (`cms-sec-tours`) | All 14 tours: slug, title, sidebar and walking-level flags, text and photos. New tours are allowed |
| `jewelry` (`cms-sec-jewelry`) | Ordering guide, categories, rings (18) and earrings (3). A photo's caption is its catalogue number |

`cms-manifest` lists the published sections. Photos upload to the site's uploads (R2). The `inquiries` collection is the inbox, with statuses `new`, `replied` and `archived` and email or WhatsApp replies.

How the pages render edits:

- `data-cms-text`, `data-cms-paragraphs`, `data-cms-image`, `data-cms-href` and `data-cms-gallery` mark every editable element. Refs read `<section>:<path>`, such as `tours:items[slug=art-tours].title`.
- Lists that attributes cannot express (tour menus, polaroids, links, articles, videos, ordering steps, jewelry categories, the contact form's tour subjects, tour text) use `data-cms-list` with a renderer in `src/scripts/cmsRender.ts`. Each list keeps a `<template data-tpl>` rendered by the same Astro markup as its built items; the renderer clones it and fills the `data-slot` elements. Tour text and ordering steps also carry `data-cms-paragraphs`, so a click in edit mode opens the paragraph editor.
- `onHydrate` keeps repeated values in step: tour titles and covers (`data-tour-title`, `data-tour-cover`), booking topics (`data-tour-topic`), WhatsApp links (`data-wa-text`), photo counts, the backdrop and the contact form's addresses.
- `src/lib/content.ts` holds the rules both sides share: jewelry labels and order links, alt texts, gallery tilts and the prose blocks.
- A tour added in the editor has no built page. The recipe serves `404.html` for missed addresses (`spa.fallback`), and on `/tours/<slug>/` that page renders the tour from the published content. Missed addresses therefore answer 200 with a `noindex` page.
- `src/scripts/cmsBoot.ts` is the one client entry of every public page: widgets, `hydrateCms`, then a lazy `initCmsEditor`.

## Navigation Speed

- **Prefetch**: `astro.config.mjs` prefetches every same-site link on hover or focus (`prefetchAll`, `hover`). `markNoPrefetch` (`src/lib/speed.ts`) marks links to `/admin` and `/_kitshn/`, including the ones the CMS toolbar adds.
- **Speculation Rules**: `BaseLayout.astro` and the variant layout emit `<script type="speculationrules">` from `speculationRules`: prerender on moderate intent and prefetch on pointer down for `/*`, never `/admin`, `/_kitshn/*`, `/sw.js`, `[data-no-prerender]` or `[download]`. `/admin/` has no rules.
- **Service worker** (`src/pages/sw.js.ts` → `/sw.js`): `/_astro/*` and `/images/*` are cache-first in `tal-assets-v1` (capped at 400 entries); public HTML navigations are stale-while-revalidate in `tal-pages-<build>`, keeping only complete, same-origin, non-redirected 200s. Each build changes the version, and `activate` deletes older page caches. Non-GET, cross-origin, `Range` and `text/event-stream` requests, `/_kitshn/*`, `/admin` and `/sw.js` never reach a cache, so sign-in, the Active Site API, live updates and published CMS edits always come from the network. `registerServiceWorker` registers it when the browser is idle after `load`, never on `/admin/`, then asks it to precache the top-level pages unless the visitor saves data.
- **LCP**: the home page preloads the first hero slide (`preloadImage`), and the slide loads eagerly with `fetchpriority="high"`.

## Review Variants (`/v/1/` .. `/v/10/`)

Ten redesigns of the same built content for review, each with a home page, all 14 tour pages and the jewelry gallery. They carry `noindex, nofollow`, stay out of the sitemap, and do not hydrate published CMS edits.

| Variant | Direction |
| --- | --- |
| `/v/1/` אור וואדי | Sunlit editorial magazine: full-bleed hero, bento tour grid, Frank Ruhl Libre and Heebo |
| `/v/2/` תורמוסים ואומנות | The original lupine, parchment and plum, rebuilt photo-first with category tabs and polaroids |
| `/v/3/` גלריה וסטודיו | Dark atelier: framed hero with a filmstrip, photo essays, jewelry on velvet, Bellefair and Assistant |
| `/v/4/` חוויית טיול | Airy mobile-first boutique: photo collage, searchable experience cards, swipe carousels, sticky WhatsApp bar, Rubik |
| `/v/5/` מגזין אור וואדי | Variant 1 evolved: Tal's card floats in the hero; a sticky profile card beside every tour and the jewelry |
| `/v/6/` קנבס מלא | An unobstructed photo canvas, then a full-width profile band, also at the top of every tour and the jewelry |
| `/v/7/` תורמוסים ואור | A panoramic hero, then content beside a sticky profile column with quick tour links on every page |
| `/v/8/` אבן גיר ורימון | Limestone and pomegranate: a frosted hero bar with Tal, alternating 16:10 photo-essay tours, a host card on every page |
| `/v/9/` גלריה פנורמית | Gallery minimalism: a hero with a progress bar, a framed profile card on every page, a guide pill in the header (a bottom bar on phones) |
| `/v/10/` פאזל ארבעת העולמות | A new information architecture: four worlds (tours, the house, tourism consulting, jewelry) as interlocking puzzle pieces under the hero, a top bar that jumps between them, and a page per world |

The light batch (5–9) follows the first review: variant 1's edge-to-edge hero, variant 3's Bellefair and Assistant on light warm palettes, photos that advance on their own, and Tal's profile in the first view of every page. They share `src/variants/light/` (shell, hero, `TalProfile` with one layout per placement, tour and jewelry parts); each `.vN-body` class in `variants.css` sets the palette behind the `l-*` color tokens.

- `src/variants/shared.ts` adds the editorial choices on top of `src/data/*.json`: a cover per tour (photos from related pages for `special-events` and `islam-focus`), filter categories, theme labels and excerpts.
- `src/variants/variants.css` is their only stylesheet; `global.css` excludes `src/variants` and `src/pages/v` from its Tailwind sources, so the public site's CSS is unchanged.
- `src/variants/variantBoot.ts` starts the kitshn-cms lightbox, slideshows and YouTube facades, the hero autoplay, the drawer, the filters and the service worker. `VariantSwitcher.astro` lists 1 and 5–10 (plus the current variant on 2–4) and keeps the current tour or the jewelry page when switching versions or returning to the current site.
- Variant 10 (`src/variants/v10/`) reuses the light parts with variant 5's palette. `worlds.ts` defines the four worlds once for the navigation, the puzzle and the footer. `puzzle.ts` computes the interlocking shapes as `objectBoundingBox` clip paths: a 2×2 board from `md` up and notched stacked cards on phones. It adds `/v/10/tours/` (all tours, filters, walking levels, map), `/v/10/house/` (the "our home" text and photos, guest letters, Noam's site, visits) and `/v/10/consulting/` (a draft concept: background and projects from the about page, dashed placeholder cards for the copy Tal will write). From those three pages the switcher leads to the closest page of the other variants (`switchHref`) and of the current site (`liveHref`).
- The full-bleed heroes of 1 and 5–10 use `src/variants/heroAutoplay.ts` (`[data-hero-autoplay]`), not kitshn-cms `initSlideshow`: they advance every 4 seconds with a 0.9-second crossfade, and a pointer over the photo does not pause them. Only hovering or focusing the arrows and dots does, a manual step restarts the timer, and a hidden tab stops it. With reduced motion they keep advancing with the fade and without the zoom. The first three slides load eagerly, and each step starts loading the next.

