/**
 * Client-side UI widgets for the redesigned pages: 4-second hero autoplay, mobile navigation drawer,
 * scroll-reactive header, and lightbox triggers. Loaded alongside kitshn-cms from `cmsBoot.ts`.
 */
import { initHeroAutoplay } from "./heroAutoplay";

export function initRedesignUi(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-hero-autoplay]")) {
    initHeroAutoplay(root);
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

  // Sticky headers that change once the page scrolls: [data-scrolled-header] gets data-scrolled.
  const header = document.querySelector<HTMLElement>("[data-scrolled-header]");
  if (header) {
    const update = () => header.toggleAttribute("data-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }
}
