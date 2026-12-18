import { defineApp, site } from "kitshn";

// Static Astro site on place-edge (Cloudflare R2 + SiteDO SQLite for tour & jewelry inquiries).
// Anonymous visitors hold `view` through the Public apps Room: they read the site and submit contact
// or tour/jewelry inquiries. Only signed-in Members with `control` can read or update rows, and
// edit the site through kitshn-cms: collection `cms` (atomic manifest + immutable section rows), photos in uploads.
// Missed addresses serve 404.html, which also renders tours added in the CMS at /tours/<slug>/.
export default defineApp(({ zones }) =>
  site({
    build: "npm ci && npm run build",
    output: "dist",
    hostname: zones.includes("tal-raz.com") ? ["tal-raz", "tal-raz.com"] : "tal-raz",
    suggest: { room: "Public apps" },
    previews: true,
    spa: { fallback: "404.html" },
    uploads: {
      enabled: true,
      maxBytes: 20_000_000,
      maxTotalBytes: 1_000_000_000,
      read: "view",
      create: "control",
      delete: "control",
    },
    collections: {
      cms: {
        rules: { read: "view", create: "control", update: "control", delete: "control" },
      },
      inquiries: {
        shape: {
          fields: {
            name: { type: "string" },
            phone: { type: "string", optional: true },
            email: { type: "string" },
            topic: { type: "string", optional: true },
            groupSize: { type: "string", optional: true },
            preferredDate: { type: "string", optional: true },
            message: { type: "string" },
            page: { type: "string", optional: true },
            status: { type: "string", optional: true },
          },
        },
        rules: { create: "view", read: "control", update: "control", delete: "control" },
        indexes: ["status", "topic"],
        createRateLimit: { max: 5, windowSec: 300 },
        maxCreateBodyBytes: 8192,
      },
    },
  }),
);
