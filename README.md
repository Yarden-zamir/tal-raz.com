# tal-raz.com

The site of טל רז — תכשיט של טיול: guided tours in Wadi Ara, jewelry and workshops. A static Astro 7 site in Hebrew (RTL) that runs as a [kitshn](https://kitshn.yarden-zamir.com) Active Site and edits itself through [kitshn-cms](https://github.com/Yarden-zamir/kitshn-cms).

## Editing the site

Tal signs in from the quiet „כניסת מנהל“ link at the bottom of every page. A Member with `control` then sees „עריכת אתר“ and a toolbar:

- **עריכה בדף** outlines every editable text, photo and gallery on the page. Click one to edit it; *שמירה ופרסום* publishes.
- **עורך תוכן מלא** opens the Content Studio: site details, all pages, every tour (including new ones) and the jewelry galleries, with photo upload, reordering and captions.
- **פניות** opens the inbox of contact, tour and jewelry inquiries, with email and WhatsApp replies.

`/admin/` opens the same Studio and inbox as a full page.

## Develop

```sh
npm ci
npm run dev       # http://localhost:4321, without kitshn: no editing, forms fall back to WhatsApp
npm run build     # dist/
npm run check     # astro sync + tsc 7 over .ts and .astro files
kitshn try        # the built site with a local kitshn backend (KITSHN_TRY_AS=owner or anonymous)
```

The built-in content lives in `src/data/*.json`; published edits override it per section. See [ARCHITECTURE.md](ARCHITECTURE.md) for the design and the editing model, and [kitshn.md](kitshn.md) for hosting.

## License

MIT
