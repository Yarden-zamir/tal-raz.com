/**
 * Client-side UI widgets for the four-world puzzle pages: 4-second hero autoplay, mobile drawer,
 * tour topic filters, scroll-reactive header, and world chip auto-centering. Loaded from `cmsBoot.ts`.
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

  // Tour filters: [data-filter] buttons narrow [data-filter-item] cards inside [data-filter-scope].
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

  // Bring the current world's chip into view in the swipeable row on phones.
  const row = document.querySelector<HTMLElement>("[data-world-row]");
  const chip = row?.querySelector<HTMLElement>("[aria-current=page]");
  if (row && chip) {
    const rowBox = row.getBoundingClientRect();
    const chipBox = chip.getBoundingClientRect();
    row.scrollLeft += chipBox.left + chipBox.width / 2 - (rowBox.left + rowBox.width / 2);
  }
}
