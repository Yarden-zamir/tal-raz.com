/** The mobile menu: one toggle that shows the nav panel, closes on Escape and on a wide viewport. */
export function initMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const panel = document.querySelector<HTMLElement>("[data-menu-panel]");
  if (!toggle || !panel) return;
  const openIcon = toggle.querySelector<HTMLElement>('[data-menu-icon="open"]');
  const closeIcon = toggle.querySelector<HTMLElement>('[data-menu-icon="close"]');

  const set = (open: boolean) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (openIcon) openIcon.hidden = open;
    if (closeIcon) closeIcon.hidden = !open;
  };

  toggle.addEventListener("click", () => set(Boolean(panel.hidden)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      set(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 64rem)").addEventListener("change", (query) => {
    if (query.matches) set(false);
  });
}
