import siteJson from "../data/site.json";
import pagesJson from "../data/pages.json";
import toursJson from "../data/tours.json";
import jewelryJson from "../data/jewelry.json";

export interface ImageAsset {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface Site {
  brand: {
    name: string;
    shortName: string;
    tagline: string;
    logo: ImageAsset;
    backdrop: ImageAsset;
  };
  sidebar: {
    toursHeading: string;
    portrait: ImageAsset;
    bio: string;
    recommendationsRibbon: ImageAsset;
  };
  contact: {
    mobileDisplay: string;
    mobileHref: string;
    landlineDisplay: string;
    landlineHref: string;
    whatsappHref: string;
    email: string;
    emailHref: string;
    youtubeHref: string;
    location: string;
    mapsHref: string;
  };
  nav: NavItem[];
}

export interface Tour {
  slug: string;
  title: string;
  inSidebar: boolean;
  isWalkingLevel: boolean;
  paragraphs: string[];
  photos: ImageAsset[];
  coverImage: ImageAsset | null;
}

export interface Pages {
  home: {
    slides: ImageAsset[];
    polaroids: { image: ImageAsset; href: string; label: string }[];
    mapImage: ImageAsset;
    introParagraphs: string[];
  };
  about: { title: string; paragraphs: string[] };
  ourHome: { title: string; paragraphs: string[]; photos: ImageAsset[]; links: NavItem[] };
  recommendations: { title: string; intro: string; photos: ImageAsset[] };
  press: {
    title: string;
    articles: { title: string; date: string; outlet: string; href: string }[];
    videos: { id: string; label: string; thumbnail: string; ytTitle: string }[];
  };
}

export interface JewelryCategory {
  slug: string;
  title: string;
  subtitle: string;
  href: string;
  cover: ImageAsset;
  count: number;
  customOrderOnly?: boolean;
}

export interface JewelryGallery {
  title: string;
  subtitle: string;
  photos: ImageAsset[];
}

export interface Jewelry {
  title: string;
  paragraphs: string[];
  categories: JewelryCategory[];
  rings: JewelryGallery;
  earrings: JewelryGallery;
}

export const site: Site = siteJson;
export const pages: Pages = pagesJson;
export const tours: Tour[] = toursJson;
export const jewelry: Jewelry = jewelryJson as Jewelry;

export const sidebarTours = tours.filter((tour) => tour.inSidebar);
export const walkingLevels = ["light-walking", "moderate-walking", "avid-hikers"].map(requireTour);

export function requireTour(slug: string): Tour {
  const tour = tours.find((candidate) => candidate.slug === slug);
  if (!tour) throw new Error(`Unknown tour slug: ${slug}`);
  return tour;
}

export const tourHref = (slug: string): string => `/tours/${slug}/`;

/** The parent of a walking-level page, and the tour every walking level belongs to. */
export const NATURE_SLUG = "nature-and-encounters";

/** Themed tours that the nature page and the walking levels point to. */
export const themedTours = ["art-tours", "cooking-in-nature", "ramadan-nights", "womens-listening-circle"].map(requireTour);

/** Tours whose text names another tour. Each list keeps the order in which the text mentions them. */
const relatedBySlug: Record<string, string[]> = {
  "nature-and-encounters": ["art-tours", "womens-perspective", "cooking-in-nature", "ramadan-nights"],
  "cooking-in-nature": ["market-tour", "nature-and-encounters"],
  "special-events": ["race-to-the-wadi", "jewelry-workshop"],
  "jewelry-workshop": ["art-tours", "special-events"],
  "ramadan-nights": ["islam-focus", "market-tour"],
  "womens-perspective": ["womens-listening-circle", "market-tour"],
  "race-to-the-wadi": ["special-events", "nature-and-encounters"],
  "market-tour": ["cooking-in-nature", "womens-perspective"],
  "islam-focus": ["ramadan-nights", "art-tours"],
  "womens-listening-circle": ["womens-perspective", "jewelry-workshop"],
  "art-tours": ["jewelry-workshop", "nature-and-encounters"],
  "light-walking": ["cooking-in-nature", "art-tours"],
  "moderate-walking": ["nature-and-encounters", "race-to-the-wadi"],
  "avid-hikers": ["nature-and-encounters", "cooking-in-nature"],
};

export function relatedTours(slug: string): Tour[] {
  return (relatedBySlug[slug] ?? []).map(requireTour);
}

/** `/contact/?topic=…` for one subject, so the form opens with that subject selected. */
export function contactHref(topic: string): string {
  return `/contact/?topic=${encodeURIComponent(topic)}`;
}

/** A WhatsApp chat with Tal that starts with `text`. */
export function whatsappHref(text?: string): string {
  return text ? `${site.contact.whatsappHref}&text=${encodeURIComponent(text)}` : site.contact.whatsappHref;
}

/**
 * The reference a visitor quotes when ordering a piece: the catalogue number in its photo name (`_085` → `085`), or
 * the camera file name when the photo has no number.
 */
export function jewelrySerial(photo: ImageAsset): { serial: string; numeric: boolean } {
  const code = photo.alt.replace(/^תכשיטים\s*/, "").replace(/^_+/, "").trim();
  if (/^\d{2,4}$/.test(code)) return { serial: code, numeric: true };
  return { serial: code.toUpperCase(), numeric: false };
}

export function jewelryLabel(photo: ImageAsset): string {
  const { serial, numeric } = jewelrySerial(photo);
  return numeric ? `מס׳ ${serial}` : `סימוכין ${serial}`;
}

/** A readable alt text for a photo whose stored alt is a camera file name or a bare number. */
export function photoAlt(photo: ImageAsset, context: string, index: number): string {
  const meaningful = /[\u0590-\u05FF]{3,}/.test(photo.alt) && !/^_/.test(photo.alt);
  return meaningful ? photo.alt : `${context} — תמונה ${index + 1}`;
}

/**
 * The old pages broke sentences across lines. Join a line to the next one when it does not end a sentence, so the
 * text reads as paragraphs. Every line stays, in order.
 */
export function joinLines(lines: string[]): string[] {
  const out: string[] = [];
  let carry = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    carry = carry ? `${carry} ${line}` : line;
    if (/[.!?:]$/.test(carry)) {
      out.push(carry);
      carry = "";
    }
  }
  if (carry) out.push(carry);
  return out;
}
