import siteJson from "../data/site.json";
import pagesJson from "../data/pages.json";
import toursJson from "../data/tours.json";
import jewelryJson from "../data/jewelry.json";
import {
  NATURE_SLUG,
  POPULAR_TOUR_SLUGS,
  THEMED_TOUR_SLUGS,
  WALKING_LEVEL_SLUGS,
  relatedBySlug,
  whatsappLink,
  type Jewelry,
  type Pages,
  type Site,
  type Tour,
} from "./content";

export * from "./content";

/** The built-in content. Published CMS edits patch the pages in the browser (see src/lib/cmsConfig.ts). */
export const site: Site = siteJson;
export const pages: Pages = pagesJson;
export const tours: Tour[] = toursJson;
export const jewelry: Jewelry = jewelryJson;

export const sidebarTours = tours.filter((tour) => tour.inSidebar);

export function requireTour(slug: string): Tour {
  const tour = tours.find((candidate) => candidate.slug === slug);
  if (!tour) throw new Error(`Unknown tour slug: ${slug}`);
  return tour;
}

export const natureTour = requireTour(NATURE_SLUG);
export const walkingLevels = WALKING_LEVEL_SLUGS.map(requireTour);
export const themedTours = THEMED_TOUR_SLUGS.map(requireTour);
export const popularTours = POPULAR_TOUR_SLUGS.map(requireTour);

export function relatedTours(slug: string): Tour[] {
  return (relatedBySlug[slug] ?? []).map(requireTour);
}

/** A WhatsApp chat with Tal that starts with `text`. */
export function whatsappHref(text?: string): string {
  return whatsappLink(site.contact.whatsappHref, text);
}

/** `href` and the `data-wa-text` the browser uses to rebuild the link when the WhatsApp number is edited. */
export function whatsappProps(text: string): { href: string; "data-wa-text": string } {
  return { href: whatsappHref(text), "data-wa-text": text };
}
