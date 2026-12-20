/**
 * Client-side UI widgets for the four-world puzzle pages: 4-second hero autoplay, mobile drawer,
 * tour topic filters, and world chip auto-centering. Loaded from `cmsBoot.ts`.
 */
import { initHeroAutoplay } from "./heroAutoplay";

const filterAppliers: (() => void)[] = [];

/** Re-applies active tour topic filters after CMS hydration replaces tour cards. */
export function reapplyTourFilters(): void {
  for (const apply of filterAppliers) apply();
}

export function initRedesignUi(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-hero-autoplay]")) {
    initHeroAutoplay(root);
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
    const empty = scope.querySelector<HTMLElement>("[data-filter-empty]");
    let active = "all";
    const apply = () => {
      const items = [...scope.querySelectorAll<HTMLElement>("[data-filter-item]")];
      let shown = 0;
      for (const item of items) {
        const inCategory = active === "all" || (item.dataset.categories ?? "").split(" ").includes(active);
        item.hidden = !inCategory;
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
    filterAppliers.push(apply);
    apply();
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
