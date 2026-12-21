import { execFileSync } from "node:child_process";
import type { APIRoute } from "astro";
import { cmsBuildMeta, site } from "../lib/data";

/**
 * /sw.js: a scoped service worker for faster repeat navigation.
 *
 * - `/_astro/*` (hashed build assets) and `/images/*` are cache-first in the long-lived `tal-assets-v2` cache.
 *   `activate` deletes every older `tal-assets-*` cache, so a bumped name evicts replaced images (for example the old
 *   portrait and backdrop) for returning visitors.
 * - Public HTML navigations without query strings are stale-while-revalidate in `tal-pages-<VERSION>`. VERSION is
 *   derived deterministically from the git commit SHA and the build-time CMS manifest revision, so the browser
 *   installs the new worker on code or content rebuilds and `activate` deletes older page caches. Responses with
 *   `Cache-Control: no-store|private` or `Vary: *` are never stored, and 404/410 responses evict stale entries.
 * - Unknown paths: kitshn answers `Sec-Fetch-Mode: navigate` with the `404.html` shell (200) and any other mode with a
 *   plain-text 404. Browsers that forward the navigation from the worker as `same-origin` would show a returning
 *   visitor a bare "Not found." for an unknown URL or a tour added in the CMS after the build, so a page navigation
 *   that gets a non-HTML 404 receives `/404.html` instead. The shell (recognised by `data-new-tour`, which only
 *   404.astro renders) is cached under its own `/404.html` key only, never under the missed path, so a later deploy
 *   or a new CMS tour is never shadowed.
 * - Everything else goes straight to the network without `respondWith`: non-GET, cross-origin, any URL with a query
 *   string (`?draft=…`, `?topic=…`), Range and event-stream requests, `/_kitshn/*` (sign-in, Active Site API, live
 *   updates), `/admin` and `/admin/*`, `/cdn-cgi/*`, and `/sw.js` itself.
 */

function gitCommitSha(): string {
  const envSha = process.env.GITHUB_SHA?.trim();
  if (envSha) return envSha.slice(0, 12);
  try {
    return execFileSync("git", ["rev-parse", "--short=12", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "nogit";
  }
}

const manifestTag = (cmsBuildMeta.manifestRevision ?? "norev").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16);
const VERSION = `${gitCommitSha()}-${manifestTag}`;

const PRECACHE = [
  "/",
  "/tours/",
  "/house/",
  "/consulting/",
  "/about/",
  "/jewelry/",
  "/recommendations/",
  "/press/",
  "/contact/",
  "/tours/nature-and-encounters/",
  site.brand.backdrop.src,
  site.brand.logo.src,
  "/404.html",
].filter((path): path is string => typeof path === "string" && path.startsWith("/") && !path.startsWith("/_kitshn/"));

function worker(version: string, precache: readonly string[]): string {
  return `/* tal-raz.com service worker ${version} */
"use strict";
const PAGES = "tal-pages-${version}";
const ASSETS = "tal-assets-v2";
const PRECACHE = ${JSON.stringify(precache)};
const NOT_FOUND = "/404.html";
/** Only 404.astro renders this attribute; a response carrying it is the not-found shell. */
const NOT_FOUND_MARKER = "data-new-tour";
const MAX_ASSETS = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const stale = names.filter(
        (name) => (name.startsWith("tal-pages-") && name !== PAGES) || (name.startsWith("tal-assets-") && name !== ASSETS),
      );
      await Promise.all(stale.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** True for a response worth keeping: a complete, same-origin, non-redirected 200 without no-store/private/Vary:*. */
function storable(response) {
  if (!response || !response.ok || response.type !== "basic" || response.redirected || response.status !== 200) return false;
  const cacheControl = response.headers.get("cache-control") || "";
  if (/no-store|private/i.test(cacheControl)) return false;
  if (response.headers.get("vary") === "*") return false;
  return true;
}

function bypass(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (url.search) return true;
  if (request.headers.has("range")) return true;
  if ((request.headers.get("accept") || "").includes("text/event-stream")) return true;
  const path = url.pathname;
  if (path === "/sw.js") return true;
  if (path === "/_kitshn" || path.startsWith("/_kitshn/")) return true;
  if (path === "/admin" || path.startsWith("/admin/")) return true;
  if (path === "/cdn-cgi" || path.startsWith("/cdn-cgi/")) return true;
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
  if (storable(response)) {
    const copy = response.clone();
    event.waitUntil(cache.put(request, copy).then(() => trim(cache)).catch(() => undefined));
  }
  return response;
}

function isHtml(response) {
  return (response.headers.get("content-type") || "").trim().toLowerCase().startsWith("text/html");
}

/**
 * The site's 404 page with status 404, from the page cache or the network. It is stored only under its own
 * /404.html key, so a later deploy or a tour added in the CMS is never shadowed by a cached miss. Null on failure.
 */
async function notFoundPage(cache) {
  const key = self.location.origin + NOT_FOUND;
  let page = await cache.match(key);
  if (!page) {
    try {
      const response = await fetch(key, { credentials: "same-origin" });
      if (!isHtml(response)) return null;
      if (storable(response)) await cache.put(key, response.clone()).catch(() => undefined);
      page = response;
    } catch {
      return null;
    }
  }
  const headers = new Headers({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  return new Response(page.body, { status: 404, statusText: "Not Found", headers });
}

/** Stores a page under its own path, unless it is the not-found shell kitshn serves for an unknown path. */
async function storePage(cache, key, response) {
  const body = await response.text();
  if (body.includes(NOT_FOUND_MARKER)) {
    await cache.delete(key);
    return;
  }
  await cache.put(key, new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers }));
}

function extend(event, promise) {
  const settled = promise.catch(() => undefined);
  try {
    event.waitUntil(settled);
  } catch {
    // The event already finished; the promise still runs.
  }
}

async function pageSwr(request, url, event) {
  const cache = await caches.open(PAGES);
  const key = url.origin + url.pathname;
  const hit = await cache.match(key);
  const network = fetch(request).then(async (response) => {
    if (storable(response)) extend(event, storePage(cache, key, response.clone()));
    else if (response.status === 404 || response.status === 410) await cache.delete(key).catch(() => false);
    if (response.status === 404 && !isHtml(response)) return (await notFoundPage(cache)) || response;
    return response;
  });
  if (hit) {
    event.waitUntil(network.catch(() => undefined));
    return hit;
  }
  return network;
}

let precaching = false;

async function precache() {
  if (precaching) return;
  if (self.navigator && self.navigator.connection && self.navigator.connection.saveData) return;
  precaching = true;
  try {
    const pages = await caches.open(PAGES);
    const assets = await caches.open(ASSETS);
    for (const path of PRECACHE) {
      const url = new URL(path, self.location.origin).href;
      const cache = isAsset(path) ? assets : pages;
      if (await cache.match(url)) continue;
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (storable(response)) await cache.put(url, response);
      } catch {
        // Offline or rate limited: the next visit tries again.
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  } finally {
    precaching = false;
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
