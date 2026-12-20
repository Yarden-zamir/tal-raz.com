// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const isPreview = process.env.CMS_PREVIEW === "1" || process.env.GITHUB_EVENT_NAME === "pull_request";

export default defineConfig({
  site: "https://tal-raz.com",
  output: "static",
  // Astro 7 defaults to JSX whitespace rules, which drop the spaces between inline elements on separate lines.
  compressHTML: true,
  trailingSlash: "always",
  build: { format: "directory" },
  // Every same-site link prefetches on hover or focus. Links to /admin/ and /_kitshn/ opt out with
  // data-astro-prefetch="false" (cmsBoot.ts marks the ones the CMS toolbar adds).
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  vite: {
    plugins: [tailwindcss()],
    define: {
      "import.meta.env.PUBLIC_CMS_PREVIEW": JSON.stringify(isPreview ? "1" : ""),
    },
  },
});
