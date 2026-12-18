import type { APIRoute } from "astro";
import { site } from "../lib/data";

/**
 * /sw.js: a scoped service worker for faster repeat navigation.
 *
 * - `/_astro/*` (hashed build assets) and `/images/*` are cache-first in the long-lived `tal-assets-v1` cache.
 * - Public HTML navigations are stale-while-revalidate in `tal-pages-<VERSION>`. Each build changes VERSION, so the
 *   browser installs the new worker on the next visit and `activate` deletes the previous pages cache.
 * - Everything else goes straight to the network without `respondWith`: non-GET, cross-origin, Range and
 *   event-stream requests, `/_kitshn/*` (sign-in, Active Site API, live updates), `/admin` and `/admin/*`, and
 *   `/sw.js` itself. Owner edits therefore never come from a cache: published content hydrates from `/_kitshn/`.
 */

const VERSION = Date.now().toString(36);

const PRECACHE = [
  "/",
  "/about/",
  "/our-home/",
  "/jewelry/",
  "/recommendations/",
  "/press/",
  "/contact/",
  "/tours/nature-and-encounters/",
  site.brand.backdrop.src,
  site.brand.logo.src,
];

function worker(version: string, precache: readonly string[]): string {
  return `/* tal-raz.com service worker ${version} */
"use strict";
const PAGES = "tal-pages-${version}";
const ASSETS = "tal-assets-v1";
const PRECACHE = ${JSON.stringify(precache)};
const MAX_ASSETS = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith("tal-pages-") && name !== PAGES).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** True for a response worth keeping: a complete, same-origin, non-redirected success. */
function cacheable(response) {
  return Boolean(response) && response.ok && response.type === "basic" && !response.redirected && response.status === 200;
}

function bypass(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (request.headers.has("range")) return true;
  if ((request.headers.get("accept") || "").includes("text/event-stream")) return true;
  const path = url.pathname;
  if (path === "/sw.js") return true;
  if (path === "/_kitshn" || path.startsWith("/_kitshn/")) return true;
  if (path === "/admin" || path.startsWith("/admin/")) return true;
  return false;
}

function isAsset(path) {
  return path.startsWith("/_astro/") || path.startsWith("/images/");
}

function isPage(request, url) {
  if (request.mode === "navigate") return true;
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html") && (url.pathname.endsWith("/") || !url.pathname.split("/").pop().includes("."));
}

async function trim(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_ASSETS;
  for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
}

async function assetFirst(request, event) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (cacheable(response)) {
    const copy = response.clone();
    event.waitUntil(cache.put(request, copy).then(() => trim(cache)));
  }
  return response;
}

async function pageSwr(request, url, event) {
  const cache = await caches.open(PAGES);
  // Query strings (?topic=…) render the same built page, so they share one entry.
  const key = url.origin + url.pathname;
  const hit = await cache.match(key);
  const network = fetch(request).then(async (response) => {
    if (cacheable(response)) await cache.put(key, response.clone());
    return response;
  });
  if (hit) {
    event.waitUntil(network.catch(() => undefined));
    return hit;
  }
  return network;
}

async function precache() {
  if (self.navigator && self.navigator.connection && self.navigator.connection.saveData) return;
  const pages = await caches.open(PAGES);
  const assets = await caches.open(ASSETS);
  for (const path of PRECACHE) {
    const url = new URL(path, self.location.origin).href;
    const cache = isAsset(path) ? assets : pages;
    if (await cache.match(url)) continue;
    try {
      const response = await fetch(url, { credentials: "same-origin" });
      if (cacheable(response)) await cache.put(url, response);
    } catch {
      // Offline or rate limited: the next visit tries again.
    }
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (bypass(request, url)) return;
  if (isAsset(url.pathname)) {
    event.respondWith(assetFirst(request, event));
    return;
  }
  if (isPage(request, url)) {
    event.respondWith(pageSwr(request, url, event));
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "precache") event.waitUntil(precache());
});
`;
}

export const GET: APIRoute = () =>
  new Response(worker(VERSION, PRECACHE), {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
