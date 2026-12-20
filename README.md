# tal-raz.com

The website of **טל רז — תכשיט של טיול**: guided tours in Wadi Ara, jewelry, and workshops at [tal-raz.com](https://tal-raz.com/). It is a static Astro 7 site in Hebrew (RTL) running as a [kitshn](https://kitshn.com) Active Site and managed through [kitshn-cms](https://github.com/Yarden-zamir/kitshn-cms).

## Single source of truth

- **Content and photos** live in kitshn `SiteDO` (`cms`, `cms_drafts`, `cms_submissions`) and R2 (`/_kitshn/uploads/<id>`). No `src/data/*.json` files exist in Git.
- **Code, layout, and schema** live in Git and preview through GitHub Pull Requests (`previews: { suggest: { room: "Public apps" } }`, built with `<meta name="robots" content="noindex, nofollow">`).

At build time, `src/lib/data.ts` fetches the live `cms` sections from `https://tal-raz.com` via `kitshn-cms/fetch`.

## Editing the site

Sign in from the „כניסת מנהל“ link in the footer (it returns you to the same page) or open `https://tal-raz.com/admin/`. Members with `control` get:

- **Inline editing (עריכה בדף)** on every public page.
- **Content Studio (עורך תוכן מלא)** for site details, pages, tours (including new tours), and jewelry galleries, with automatic HEIC-to-WebP photo conversion and R2 uploads.
- **Versioned public drafts (`cms_drafts`)** shareable at `https://tal-raz.com/?draft=<slug>`, with Save as New Draft, Update Draft, Fork, atomic Publish Draft, and owner review of agent proposals (`cms_submissions`).
- **Live PR redesign preview (`<iframe>`)** inside Studio: attach any PR preview URL to a draft to test live and draft content inside a redesigned layout over `postMessage`.
- **Inquiries inbox (פניות)** for contact, tour, and jewelry inquiries with email and WhatsApp reply shortcuts.

## Develop

```sh
npm ci
npm run dev       # Fetches live content from https://tal-raz.com; previews at http://localhost:4321
npm run build     # Builds dist/ from live SiteDO content
npm run check     # astro sync + tsc 7 over .ts and .astro files
kitshn check      # Validates kitshn.recipe.ts
kitshn try        # Local kitshn Active Site backend (KITSHN_TRY_AS=owner or anonymous)
```

### Offline development and CLI helper

```sh
npm run cms -- export cms-backup.json   # Export live cms + cms_drafts over public HTTPS
npm run cms -- list-drafts              # List open public drafts
npm run cms -- pull-cache               # Save live cms to .cms-cache.json (gitignored)
CMS_OFFLINE=1 npm run dev               # Develop offline using .cms-cache.json
```

For staging drafts (`npm run cms -- draft-set ...`) or agent submissions (`npm run cms -- submit ...`), install the CLI via the [kitshn install instructions](https://kitshn.com/install/) and run `kitshn login`.

Daily read-only backups run via `.github/workflows/cms-backup.yml` (03:00 UTC + manual dispatch) and retain `cms-backup.json` as a GitHub Actions artifact for 90 days.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the technical architecture, [kitshn.md](kitshn.md) for hosting details, and [kitshn-cms docs](https://github.com/Yarden-zamir/kitshn-cms) for CMS internals.

## License

MIT
