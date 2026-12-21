import type { NavItem } from "../lib/content";

/**
 * The tours entry of the site navigation. The CMS nav lists the pages, and the tours live in the home page's
 * `#tours` section, so this entry is added in code to every nav list (header, mobile drawer, footer). Inner pages
 * then always link back to the tours, whatever the CMS nav holds.
 */
export const TOURS_NAV_ITEM: NavItem = { label: "טיולים", href: "/#tours" };

const pointsToTours = (href: string) => /^\/(?:#tours|tours\/?)(?:[?#]|$)/.test(href.trim());

/** `items` with the tours entry right after the home link (or first), unless one already points to the tours. */
export function withToursLink(items: readonly NavItem[]): NavItem[] {
  const list = [...items];
  if (list.some((item) => typeof item?.href === "string" && pointsToTours(item.href))) return list;
  const home = list.findIndex((item) => item?.href?.trim() === "/");
  list.splice(home + 1, 0, TOURS_NAV_ITEM);
  return list;
}

/** Nav highlighting: `/` only on the home page, the tours entry on tour pages, any other link on its own path. */
export function isNavActive(href: string, path: string): boolean {
  if (href === "/") return path === "/";
  if (href === TOURS_NAV_ITEM.href) return path.startsWith("/tours/");
  return path.startsWith(href);
}
