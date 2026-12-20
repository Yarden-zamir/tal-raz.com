/**
 * Pure tour-card presentation helpers shared by Astro pages (build time) and `cmsRender.ts` (browser hydration).
 * Imports only `src/lib/content.ts` (zero Node/build-time imports).
 */
import {
  photoAlt,
  walkingNoteOf,
  type ImageAsset,
  type Tour,
} from "../lib/content";

export type TourCategory = "nature" | "food" | "women-art";

export const tourCategories: { id: TourCategory | "all"; label: string }[] = [
  { id: "all", label: "הכל" },
  { id: "nature", label: "טבע והליכה" },
  { id: "food", label: "אוכל ותרבות" },
  { id: "women-art", label: "נשים ואומנות" },
];

export const FEATURED_PUZZLE_SLUGS = [
  "nature-and-encounters",
  "ramadan-nights",
  "cooking-in-nature",
  "art-tours",
] as const;

const coverChoice: Record<string, number | string | readonly [string, number]> = {
  "nature-and-encounters": 2,
  "cooking-in-nature": 12,
  "special-events": "/images/hero-2.webp",
  "jewelry-workshop": 4,
  "ramadan-nights": 8,
  "womens-perspective": 3,
  "race-to-the-wadi": 4,
  "market-tour": 1,
  "islam-focus": ["ramadan-nights", 10],
  "womens-listening-circle": 0,
  "art-tours": 0,
  "light-walking": 0,
  "moderate-walking": 0,
  "avid-hikers": 0,
};

const categoriesBySlug: Record<string, TourCategory[]> = {
  "nature-and-encounters": ["nature"],
  "cooking-in-nature": ["food", "nature"],
  "special-events": ["food", "women-art"],
  "jewelry-workshop": ["women-art"],
  "ramadan-nights": ["food"],
  "womens-perspective": ["women-art"],
  "race-to-the-wadi": ["nature", "food"],
  "market-tour": ["food"],
  "islam-focus": ["food"],
  "womens-listening-circle": ["women-art", "nature"],
  "art-tours": ["women-art"],
  "light-walking": ["nature"],
  "moderate-walking": ["nature"],
  "avid-hikers": ["nature"],
};

const themeBySlug: Record<string, string> = {
  "nature-and-encounters": "3 דרגות הליכה",
  "cooking-in-nature": "בישול על האש",
  "special-events": "קבוצות ואירועים",
  "jewelry-workshop": "סדנת יצירה",
  "ramadan-nights": "סיורי ערב",
  "womens-perspective": "מבט נשי",
  "race-to-the-wadi": "יום משימות",
  "market-tour": "שוק ובישול",
  "islam-focus": "תרבות ומורשת",
  "womens-listening-circle": "מעגל נשים",
  "art-tours": "אומנים ויוצרים",
  "light-walking": "גיחות קצרות",
  "moderate-walking": "3–6 ק״מ",
  "avid-hikers": "6–12 ק״מ",
};

export interface TourCard {
  tour: Tour;
  cover: ImageAsset;
  coverAlt: string;
  tagline: string;
  excerpt: string;
  theme: string;
  categories: string[];
  photoCount: number;
  borrowed: boolean;
}

const clean = (text: string): string => text.replace(/^\*\s*/, "").replace(/\s+/g, " ").trim();

export function normalizeCategoryTag(raw: string): string {
  const text = raw.trim();
  if (text === "nature" || text.includes("טבע") || text.includes("הליכה")) return "nature";
  if (text === "food" || text.includes("אוכל") || text.includes("תרבות") || text.includes("בישול") || text.includes("שוק")) return "food";
  if (text === "women-art" || text.includes("נשים") || text.includes("אומנות") || text.includes("סדנ")) return "women-art";
  return text;
}

export function tourCategoriesOf(tour: Tour): string[] {
  if (Array.isArray(tour.categories) && tour.categories.length > 0) {
    const mapped = [...new Set(tour.categories.map((c) => normalizeCategoryTag(String(c ?? ""))).filter(Boolean))];
    if (mapped.length > 0) return mapped;
  }
  return categoriesBySlug[tour.slug] ?? [];
}

export function tourTheme(tour: Tour): string {
  return tour.theme?.trim() || (tour.isWalkingLevel ? walkingNoteOf(tour) : "") || themeBySlug[tour.slug] || "";
}

export function tourTagline(tour: Tour): string {
  const first = clean(tour.paragraphs[0] ?? "");
  return first.length <= 70 && !/[:.?!]$/.test(first) ? first : "";
}

export function tourExcerpt(tour: Tour, max = 140): string {
  const skip = tourTagline(tour) ? 1 : 0;
  let text = "";
  for (const raw of tour.paragraphs.slice(skip)) {
    const line = clean(raw).replace(/:$/, ".");
    if (!line) continue;
    text = text ? `${text} ${line}` : line;
    if (text.length >= max) break;
  }
  if (!text) text = tourTagline(tour);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : max).replace(/[,.–-]+$/, "")}…`;
}

export function tourCoverFrom(
  tour: Tour,
  allTours: readonly Tour[],
  slides: readonly ImageAsset[],
  backdrop?: ImageAsset,
): ImageAsset {
  const fallback = slides[0] ?? backdrop ?? { src: "", alt: "" };
  const findBySrc = (src: string): ImageAsset => {
    for (const candidate of allTours) {
      const photo = candidate.photos.find((p) => p.src === src);
      if (photo) return photo;
    }
    return slides.find((p) => p.src === src) ?? fallback;
  };
  const choice = coverChoice[tour.slug] ?? 0;
  if (tour.photos.length > 0 && typeof choice === "number") {
    return tour.photos[choice] ?? tour.photos[0] ?? fallback;
  }
  if (tour.photos.length > 0) {
    return tour.photos[0] ?? fallback;
  }
  if (typeof choice === "string") return findBySrc(choice);
  if (Array.isArray(choice)) {
    const [slug, index] = choice;
    const photo = allTours.find((other) => other.slug === slug)?.photos[index];
    if (photo) return photo;
  }
  return fallback;
}

export function buildTourCard(
  tour: Tour,
  allTours: readonly Tour[],
  slides: readonly ImageAsset[],
  backdrop?: ImageAsset,
  excerptLength = 140,
): TourCard {
  const cover = tourCoverFrom(tour, allTours, slides, backdrop);
  return {
    tour,
    cover,
    coverAlt: `${tour.title} — ${photoAlt(cover, "ואדי עארה", 0)}`,
    tagline: tourTagline(tour),
    excerpt: tourExcerpt(tour, excerptLength),
    theme: tourTheme(tour),
    categories: tourCategoriesOf(tour),
    photoCount: tour.photos.length,
    borrowed: tour.photos.length === 0,
  };
}

/** Picks 4 featured tours for the home page, respecting CMS `featured` flags and tolerating deleted slugs. */
export function featuredPuzzleTours(
  allTours: readonly Tour[],
  slides: readonly ImageAsset[],
  backdrop?: ImageAsset,
): TourCard[] {
  const main = allTours.filter((t) => t?.inSidebar && t.slug);
  const cards = main.map((tour) => buildTourCard(tour, allTours, slides, backdrop));
  const picked: TourCard[] = [];
  const seen = new Set<string>();
  const add = (card: TourCard | undefined) => {
    if (!card || seen.has(card.tour.slug)) return;
    seen.add(card.tour.slug);
    picked.push(card);
  };
  for (const card of cards.filter((c) => c.tour.featured)) {
    if (picked.length < 4) add(card);
  }
  for (const slug of FEATURED_PUZZLE_SLUGS) {
    if (picked.length < 4) add(cards.find((c) => c.tour.slug === slug));
  }
  for (const card of cards) {
    if (picked.length < 4) add(card);
  }
  return picked;
}
