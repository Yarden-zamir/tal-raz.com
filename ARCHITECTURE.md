# Architecture & Design Specification — tal-raz.com

## Goal

Rebuild [tal-raz.com](https://www.tal-raz.com/) ("טל רז — תכשיט של טיול") from legacy PHP 5.4 / Joomla 960px-fixed into a fast, responsive, zero-server **kitshn Active Site** preserving the exact warm scrapbook aesthetic, lupine wildflower backdrop, parchment card container, deep royal purple navigation & footer, olive-sage typography accents, tilted polaroids, original hand-calligraphed logo, and complete Hebrew content, while delivering crisp modern responsiveness, lightbox galleries, lazy video facades, and a working kitshn contact/booking backend.

## Technology Stack

- **Framework**: Astro 5 (`output: "static"`) + TypeScript (strict), Hebrew RTL (`<html lang="he" dir="rtl">`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS tokens in `src/styles/global.css`
- **Interactivity**: Zero-dependency TypeScript modules (Hero slideshow, Photo lightbox with zoom/swipe/keyboard, Lazy YouTube facade, Mobile navigation & tours drawer, Active Site Contact/Inquiry form & `/admin/` owner inbox)
- **Hosting & Backend**: kitshn v3 Active Site (`kitshn.recipe.ts`) on `place-edge` (Cloudflare R2 + SiteDO SQLite via `/_kitshn/sdk.js`)
- **Build**: Node 24 (`npm ci && npm run build`). `package.json` pins `vite` to `^6` through `overrides` so `@tailwindcss/vite` shares Astro 5's Vite; without it `astro check` fails on mismatched plugin types.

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
4. **Zoomable Full-Screen Lightbox**: Replaces legacy Joomla RokBox/Widgetkit with an instant lightbox supporting keyboard arrows/Esc, touch swipe, item counter, and serial-number captions on jewelry photos and readable zoom on the 23 scanned recommendation letters.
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
| ניהול פניות (kitshn control) | `/admin/` | — |

## Active Site Features (`/_kitshn/sdk.js`)

- **Contact & Booking Form (`/contact/`)**: Submits to `kitshn.collection("inquiries").add(...)` with `name`, `email`, `phone`, `topic` (auto-selected from `?topic=...`), `groupSize`, `preferredDate`, `message`. Handles 429 rate limits and provides one-click WhatsApp fallback.
- **Owner Inbox (`/admin/`)**: Checks `await kitshn.me()`. If `!me.canControl`, prompts `kitshn.login()`. When authorized, lists incoming `inquiries` with status toggles (`new` → `replied` → `archived`) via optimistic `ifRevision` patches.
