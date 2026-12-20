# kitshn

This repository deploys with [kitshn](https://kitshn.com) (`https://kitshn.yarden-zamir.com`).

- `kitshn.recipe.ts` declares one Active `site` app: kitshn builds the Astro 7 site into `dist/` and publishes it to Cloudflare R2 on `place-edge` at `https://tal-raz.com` (and `https://tal-raz.yarden-zamir.com`).
- Authoritative site content lives in `SiteDO` SQLite collections (`cms` for published sections, `cms_drafts` for public `?draft=<slug>` previews, `cms_submissions` for owner-reviewed agent proposals) and uploaded photos live in R2 (`uploads`). Only Members with `control` write them.
- Every footer has a quiet „כניסת מנהל“ link. Members with `control` get inline editing, the full Content Studio (`/admin/`), versioned drafts, live PR preview embedding, and the inquiries inbox.
- Collection `inquiries` stores public contact, tour booking, and jewelry inquiries in `SiteDO` SQLite, rate-limited per visitor. Only Members with `control` read or update them.
- `spa.fallback` serves `404.html` for missed addresses so tours added in the CMS render at `/tours/<slug>/`.
- `.github/workflows/kitshn.yml` calls `Yarden-zamir/kitshn/.github/workflows/kitshn-deploy.yml@main` with `npm-cache: true` using GitHub OIDC (no deploy secrets needed).
- `.github/workflows/cms-backup.yml` exports `cms` and `cms_drafts` daily at 03:00 UTC to a 90-day Actions artifact.
- Install the CLI via [kitshn.com/install](https://kitshn.com/install/). Check the recipe with `kitshn check`. Run locally with `kitshn try` (`KITSHN_TRY_AS=owner kitshn try` or `KITSHN_TRY_AS=anonymous kitshn try`).
