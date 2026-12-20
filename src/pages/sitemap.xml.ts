import type { APIRoute } from "astro";
import { jewelry, tours } from "../lib/data";

const routes = [
  "/",
  "/tours/",
  "/house/",
  "/consulting/",
  "/about/",
  "/jewelry/",
  "/jewelry/rings/",
  "/jewelry/earrings/",
  ...(jewelry.pendants?.photos?.length ? ["/jewelry/pendants/"] : []),
  "/recommendations/",
  "/press/",
  "/contact/",
  ...tours.map((tour) => `/tours/${tour.slug}/`),
];

export const GET: APIRoute = ({ site }) => {
  const urls = routes.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
