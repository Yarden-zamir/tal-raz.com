/**
 * Navigation speedups shared by the public site and the review variants: the Speculation Rules that prerender
 * same-site pages, the paths the service worker precaches, and the lazy service worker registration.
 * Nothing here touches /admin/ or /_kitshn/: the CMS Studio, sign-in and the Active Site API always go to the network.
 */

/** Paths the browser must never prerender, prefetch or serve from the service worker. */
export const NO_SPECULATION = ["/admin/*", "/admin", "/_kitshn/*", "/sw.js"] as const;

/** `<script type="speculationrules">` body: prerender on moderate intent (hover), prefetch on pointer down. */
export const speculationRules = JSON.stringify({
  prerender: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          ...NO_SPECULATION.map((path) => ({ not: { href_matches: path } })),
          { not: { selector_matches: "[data-no-prerender]" } },
          { not: { selector_matches: "[download]" } },
          { not: { selector_matches: '[target="_blank"]' } },
        ],
      },
      eagerness: "moderate",
    },
  ],
  prefetch: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          ...NO_SPECULATION.map((path) => ({ not: { href_matches: path } })),
          { not: { selector_matches: "[data-no-prerender]" } },
          { not: { selector_matches: "[download]" } },
        ],
      },
      eagerness: "conservative",
    },
  ],
});

/** True on the CMS Studio, which never registers the service worker or speculates. */
export const isAdminPath = (path: string): boolean => path === "/admin" || path.startsWith("/admin/");

/** Marks links to /admin/ and /_kitshn/ so Astro's hover prefetch skips them, including links the CMS adds later. */
export function markNoPrefetch(root: ParentNode = document): void {
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[href^="/admin"], a[href^="/_kitshn/"]')) {
    link.dataset.astroPrefetch = "false";
    link.dataset.noPrerender = "";
  }
}

function whenIdle(task: () => void): void {
  if ("requestIdleCallback" in window) window.requestIdleCallback(task, { timeout: 4000 });
  else setTimeout(task, 1200);
}

/** True when the visitor asked the browser to save data. */
function savesData(): boolean {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

/**
 * Registers /sw.js once the page is idle after load, never on /admin/ and only where service workers exist. Once the
 * worker is active and the browser is idle again, it asks the worker to precache the top-level pages, unless the
 * visitor saves data.
 */
export function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator) || isAdminPath(location.pathname)) return;
  const register = async () => {
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      if (savesData()) return;
      const ready = await navigator.serviceWorker.ready;
      whenIdle(() => ready.active?.postMessage("precache"));
    } catch {
      // A failed registration only costs the cache; the site works without it.
    }
  };
  const start = () => whenIdle(() => void register());
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
