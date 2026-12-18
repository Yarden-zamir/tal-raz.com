# kitshn

This repository deploys with [kitshn](https://kitshn.yarden-zamir.com).

- `kitshn.recipe.ts` declares one Active `site` app: kitshn builds the Astro 7 site into `dist/` and publishes it to Cloudflare R2 on `place-edge`. No PHP, Joomla, machine or web server runs.
- The site edits itself through [kitshn-cms](https://github.com/Yarden-zamir/kitshn-cms). `kv` holds published edits (`cms-manifest` and one `cms-sec-<section>` key per section), `live` updates open tabs, and `uploads` stores photos. Only Members with `control` write them.
- Every footer has a quiet „כניסת מנהל“ link. A Member with `control` gets „עריכת אתר“ and the owner toolbar: inline page editing, the full Content Studio and the inquiries inbox. `/admin/` opens the Studio as a page.
- Active Site collection `inquiries` stores public contact, tour booking and jewelry inquiries in `SiteDO` SQLite, rate-limited per visitor. Only Members with `control` read or update them, in the inbox or from the kitshn map.
- `spa.fallback` serves `404.html` for missed addresses, so a tour added in the editor renders at `/tours/<slug>/`.
- `.github/workflows/kitshn.yml` calls `Yarden-zamir/kitshn/.github/workflows/kitshn-deploy.yml@main` using GitHub OIDC, so the repo requires no deploy secrets.
- Check the recipe with `kitshn check`. Run the site locally with `kitshn try` (`KITSHN_TRY_AS=owner kitshn try` for the editor, `KITSHN_TRY_AS=anonymous kitshn try` for a visitor).
