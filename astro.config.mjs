// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://www.tal-raz.com",
  output: "static",
  // Astro 7 defaults to JSX whitespace rules, which drop the spaces between inline elements on separate lines.
  compressHTML: true,
  trailingSlash: "always",
  build: { format: "directory" },
  vite: {
    plugins: [tailwindcss()],
  },
});
