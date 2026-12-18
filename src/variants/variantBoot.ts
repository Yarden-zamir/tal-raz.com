/**
 * The client entry of the review variants: kitshn-cms widgets (lightbox, slideshows, YouTube facades), the hero
 * autoplay, the mobile
 * drawer, the tour filters and the lazy service worker. The variants show the built content; they do not hydrate
 * published CMS edits.
 */
import "kitshn-cms/styles.css";
import { initLightbox, initSlideshow, initYouTubeFacades } from "kitshn-cms/widgets";
import { markNoPrefetch, registerServiceWorker } from "../lib/speed";
import { initHeroAutoplay } from "./heroAutoplay";

initLightbox();
initYouTubeFacades(document);

for (const root of document.querySelectorAll<HTMLElement>("[data-hero-autoplay]")) initHeroAutoplay(root);

// Slideshows; [data-slide-goto="n"] buttons (thumbnail filmstrips) jump to a slide and follow it.
for (const root of document.querySelectorAll<HTMLElement>("[data-slideshow]")) {
  const show = initSlideshow(root);
  const jumps = [...document.querySelectorAll<HTMLElement>(`[data-slide-goto][data-for="${root.id}"]`)];
  if (!root.id || !jumps.length) continue;
  const mark = (index: number) => {
    jumps.forEach((jump, k) => jump.setAttribute("aria-current", k === index ? "true" : "false"));
  };
  jumps.forEach((jump) => jump.addEventListener("click", () => show.goTo(Number(jump.dataset.slideGoto))));
  root.addEventListener("kcms:slide", (event) => mark((event as CustomEvent<{ index: number }>).detail.index));
  mark(show.index);
}

// [data-open-lightbox="group"] buttons open that lightbox group at its first photo.
for (const button of document.querySelectorAll<HTMLElement>("[data-open-lightbox]")) {
  button.addEventListener("click", () => {
    const group = button.dataset.openLightbox ?? "";
    document.querySelector<HTMLElement>(`[data-lightbox-item][data-lightbox-group="${CSS.escape(group)}"]`)?.click();
  });
}

// Mobile drawer: [data-drawer-toggle] opens [data-drawer]; Escape, a link and a wide viewport close it.
const toggle = document.querySelector<HTMLButtonElement>("[data-drawer-toggle]");
const drawer = document.querySelector<HTMLElement>("[data-drawer]");
if (toggle && drawer) {
  const set = (open: boolean) => {
    drawer.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("overflow-hidden", open);
  };
  toggle.addEventListener("click", () => set(Boolean(drawer.hidden)));
  drawer.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (target?.closest("a") || target?.closest("[data-drawer-close]")) set(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      set(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 64rem)").addEventListener("change", (query) => {
    if (query.matches) set(false);
  });
}

// Tour filters: [data-filter] buttons and an optional [data-filter-search] input narrow [data-filter-item] cards
// inside the same [data-filter-scope] by their data-categories and data-search text.
for (const scope of document.querySelectorAll<HTMLElement>("[data-filter-scope]")) {
  const buttons = [...scope.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const search = scope.querySelector<HTMLInputElement>("[data-filter-search]");
  const items = [...scope.querySelectorAll<HTMLElement>("[data-filter-item]")];
  const empty = scope.querySelector<HTMLElement>("[data-filter-empty]");
  let active = "all";
  const apply = () => {
    const query = (search?.value ?? "").trim();
    let shown = 0;
    for (const item of items) {
      const inCategory = active === "all" || (item.dataset.categories ?? "").split(" ").includes(active);
      const matches = !query || (item.dataset.search ?? item.textContent ?? "").includes(query);
      item.hidden = !(inCategory && matches);
      if (!item.hidden) shown++;
    }
    if (empty) empty.hidden = shown > 0;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.filter === active));
  };
  for (const button of buttons) {
    button.addEventListener("click", () => {
      active = button.dataset.filter ?? "all";
      apply();
    });
  }
  search?.addEventListener("input", apply);
  apply();
}

// Sticky headers that change once the page scrolls: [data-scrolled-header] gets data-scrolled.
const header = document.querySelector<HTMLElement>("[data-scrolled-header]");
if (header) {
  const update = () => header.toggleAttribute("data-scrolled", window.scrollY > 24);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

markNoPrefetch();
registerServiceWorker();
