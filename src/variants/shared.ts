/**
 * Shared data for the review variants at /v/1/ .. /v/10/. Every variant renders the same built content from
 * src/data/*.json; this module adds only the editorial choices the variants need on top of it: a cover photo per
 * tour (including the two tours without photos of their own), tour categories for the filters, short excerpts, the
 * sharpest landscape photos for full-bleed heroes, and the variant routes.
 */
import {
  NATURE_SLUG,
  contactHref,
  relatedTours,
  jewelry,
  jewelryOrder,
  levelNotes,
  pages,
  photoAlt,
  site,
  tours,
  walkingLevels,
  whatsappHref,
  type ImageAsset,
  type Tour,
} from "../lib/data";

export const VARIANTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type VariantId = (typeof VARIANTS)[number];

export const variantInfo: Record<VariantId, { name: string; mood: string }> = {
  1: { name: "אור וואדי", mood: "מגזין מסעות מואר" },
  2: { name: "תורמוסים ואומנות", mood: "המקור, מחודש" },
  3: { name: "גלריה וסטודיו", mood: "אטלייה כהה" },
  4: { name: "חוויית טיול", mood: "בוטיק מודרני" },
  5: { name: "מגזין אור וואדי", mood: "כרטיס צף" },
  6: { name: "קנבס מלא", mood: "פס מדריכה קבוע" },
  7: { name: "תורמוסים ואור", mood: "עמודת פרופיל קבועה" },
  8: { name: "אבן גיר ורימון", mood: "סיפור ומסע" },
  9: { name: "גלריה פנורמית", mood: "מדריכה לצדך" },
  10: { name: "פאזל ארבעת העולמות", mood: "ארבעה עולמות" },
};

/** The variants the switcher lists: the favorite of the first review, the light batch built from its feedback, and 10. */
export const SWITCHER_VARIANTS: readonly VariantId[] = [1, 5, 6, 7, 8, 9, 10];

/** The pages only variant 10 has: the tours hub and the house and consulting worlds. */
export type WorldSub = "tours/" | "house/" | "consulting/";

/** The page below a variant root: "" (home), "jewelry/", "tours/<slug>/" or one of variant 10's world pages. */
export type VariantSub = "" | "jewelry/" | `tours/${string}/` | WorldSub;

export const variantHref = (variant: VariantId, sub: VariantSub = ""): string => `/v/${variant}/${sub}`;
export const vTourHref = (variant: VariantId, slug: string): string => variantHref(variant, `tours/${slug}/`);
export const vJewelryHref = (variant: VariantId): string => variantHref(variant, "jewelry/");
/** All the tours: variant 10's hub page, the #tours section of the other home pages. */
export const vToursHref = (variant: VariantId): string => (variant === 10 ? variantHref(10, "tours/") : `${variantHref(variant)}#tours`);

/** The closest page on another variant: variant 10's world pages fall back to that variant's home page section. */
export function switchHref(target: VariantId, sub: VariantSub): string {
  if (target === 10) return variantHref(10, sub);
  if (sub === "tours/") return vToursHref(target);
  if (sub === "house/") return `${variantHref(target)}#about`;
  if (sub === "consulting/") return variantHref(target);
  return variantHref(target, sub);
}

/** The same page on the current site. */
export function liveHref(sub: VariantSub): string {
  if (sub === "tours/") return "/";
  if (sub === "house/") return "/our-home/";
  if (sub === "consulting/") return "/about/";
  return `/${sub}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Tours

/** The 11 tours of the original sidebar, in its order. */
export const mainTours: Tour[] = tours.filter((tour) => tour.inSidebar);
export { walkingLevels, levelNotes, NATURE_SLUG };

function photoBySrc(src: string): ImageAsset {
  for (const tour of tours) {
    const photo = tour.photos.find((candidate) => candidate.src === src);
    if (photo) return photo;
  }
  const slide = pages.home.slides.find((candidate) => candidate.src === src);
  if (slide) return slide;
  throw new Error(`No photo ${src} in the site data`);
}

/**
 * The cover of each tour: the index of its most telling photo, or a photo from elsewhere in the site for the tours
 * without photos of their own. (Several tours open with scanned letters, which make poor covers.)
 */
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

export function tourCover(tour: Tour): ImageAsset {
  const choice = coverChoice[tour.slug] ?? 0;
  if (typeof choice === "string") return photoBySrc(choice);
  if (typeof choice !== "number") {
    const [slug, index] = choice;
    const photo = tours.find((other) => other.slug === slug)?.photos[index];
    if (photo) return photo;
  }
  const index = typeof choice === "number" ? choice : 0;
  return tour.photos[index] ?? tour.photos[0] ?? pages.home.slides[0] ?? site.brand.backdrop;
}

/** True when the cover comes from another page, so cards can say so instead of counting photos. */
export const borrowsCover = (tour: Tour): boolean => tour.photos.length === 0;

/**
 * Photos for a tour page. Tours without their own photos show the photos of the tours their text names, so every
 * page has a gallery; `own` tells the page which case it is.
 */
export function tourGallery(tour: Tour, related: Tour[]): { photos: ImageAsset[]; own: boolean } {
  if (tour.photos.length) {
    // Start at the cover, so pages open on their best photos (some tours begin with scanned letters).
    const start = Math.max(0, tour.photos.findIndex((photo) => photo.src === tourCover(tour).src));
    return { photos: [...tour.photos.slice(start), ...tour.photos.slice(0, start)], own: true };
  }
  const borrowed = [tourCover(tour), ...related.flatMap((other) => other.photos.slice(0, 6))];
  const unique = borrowed.filter((photo, i) => borrowed.findIndex((other) => other.src === photo.src) === i);
  return { photos: unique.slice(0, 12), own: false };
}

export type TourCategory = "nature" | "food" | "women-art";

export const tourCategories: { id: TourCategory | "all"; label: string }[] = [
  { id: "all", label: "הכל" },
  { id: "nature", label: "טבע והליכה" },
  { id: "food", label: "אוכל ותרבות" },
  { id: "women-art", label: "נשים ואומנות" },
];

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

export const tourCategoriesOf = (tour: Tour): TourCategory[] => categoriesBySlug[tour.slug] ?? [];
export const categoryLabel = (id: TourCategory): string => tourCategories.find((c) => c.id === id)?.label ?? "";

/** A short theme label for badges. */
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
export const tourTheme = (tour: Tour): string => themeBySlug[tour.slug] ?? "";

const clean = (text: string): string => text.replace(/^\*\s*/, "").replace(/\s+/g, " ").trim();

/** The first line of a tour when it reads as a subtitle ("אומנות שפת שלום"), not a sentence, else "". */
export function tourTagline(tour: Tour): string {
  const first = clean(tour.paragraphs[0] ?? "");
  return first.length <= 70 && !/[:.?!]$/.test(first) ? first : "";
}

/** About `max` characters of the tour text after its tagline, cut at a word. */
export function tourExcerpt(tour: Tour, max = 140): string {
  const skip = tourTagline(tour) ? 1 : 0;
  let text = "";
  for (const raw of tour.paragraphs.slice(skip)) {
    // A lead-in such as "…במגוון דרגות קושי ותכנים:" ends the sentence in an excerpt.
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

export function tourPhotoCount(tour: Tour): string {
  const n = tour.photos.length;
  return n === 1 ? "תמונה אחת" : `${n} תמונות`;
}

export const walkingLevelNote = (slug: string): string => levelNotes[slug] ?? "";

/** The tours, walking levels and their covers, ready for cards. */
export interface TourCard {
  tour: Tour;
  cover: ImageAsset;
  coverAlt: string;
  tagline: string;
  excerpt: string;
  theme: string;
  categories: TourCategory[];
  photoCount: number;
  borrowed: boolean;
}

export function tourCard(tour: Tour, excerptLength = 140): TourCard {
  const cover = tourCover(tour);
  return {
    tour,
    cover,
    coverAlt: `${tour.title} — ${photoAlt(cover, "ואדי עארה", 0)}`,
    tagline: tourTagline(tour),
    excerpt: tourExcerpt(tour, excerptLength),
    theme: tourTheme(tour),
    categories: tourCategoriesOf(tour),
    photoCount: tour.photos.length,
    borrowed: borrowsCover(tour),
  };
}

export const mainTourCards: TourCard[] = mainTours.map((tour) => tourCard(tour));
export const walkingCards: TourCard[] = walkingLevels.map((tour) => tourCard(tour, 110));

/** The total of real tour photos, for copy such as "118 תמונות מהשטח". */
export const tourPhotoTotal = tours.filter((tour) => tour.inSidebar).reduce((n, tour) => n + tour.photos.length, 0) +
  walkingLevels.reduce((n, tour) => n + tour.photos.length, 0);

// ---------------------------------------------------------------------------------------------------------------
// Photos for heroes and the story sections

export const heroSlides: ImageAsset[] = pages.home.slides;

/**
 * The photos of the house itself: the wide ones. The other "our home" images are scanned letters, which are close
 * to square or upright.
 */
export const housePhotos: ImageAsset[] = pages.ourHome.photos.filter(
  (photo) => (photo.width ?? 0) >= 1280 && (photo.width ?? 0) / (photo.height ?? 1) > 1.35,
);

/** Tal: the polaroid portrait of the old sidebar, a close-up from a nature tour, and Tal among almond blossom. */
export const talPortrait: ImageAsset = site.sidebar.portrait;
export const talCloseUp: ImageAsset = photoBySrc(
  tours.find((tour) => tour.slug === NATURE_SLUG)?.photos[4]?.src ?? site.sidebar.portrait.src,
);
export const talBlossom: ImageAsset = heroSlides[6] ?? talCloseUp;

/**
 * The full-bleed hero of the light variants (/v/5/ .. /v/10/): the lupine field first, then the walks, the workshops,
 * Tal guiding and the spring bloom. Mixes the home slides with the widest tour photos, skipping scanned letters.
 */
export const panoramaSlides: ImageAsset[] = [
  site.brand.backdrop,
  heroSlides[3],
  tourPhoto("jewelry-workshop", 4),
  heroSlides[2],
  tourPhoto("womens-perspective", 5),
  heroSlides[5],
  heroSlides[7],
  heroSlides[0],
  heroSlides[6],
].filter((photo): photo is ImageAsset => Boolean(photo));

function tourPhoto(slug: string, index: number): ImageAsset | undefined {
  return tours.find((tour) => tour.slug === slug)?.photos[index];
}

/** The botanical photos of the old home page (the three polaroids, cut-out PNGs) and the lupine field. */
export const polaroids = pages.home.polaroids;
export const mapImage = pages.home.mapImage;
export const lupine = site.brand.backdrop;

/** The recommendation ribbon of the old sidebar (a handwritten "להמלצות מטיילים"). */
export const recommendationsRibbon: ImageAsset = site.sidebar.recommendationsRibbon;
/** The sidebar bio as one sentence about Tal's tours ("טל משלבת בסיוריה…"). */
export const talBioLine: string = site.sidebar.bio.split(/\.\s/).slice(1).join(". ").trim();

/** The credentials in the sidebar bio, one per item. */
export const credentials: string[] = [
  ...(site.sidebar.bio.split(/\.\s/)[0] ?? "").split(",").map((item) => item.trim()).filter(Boolean),
  "צורפת",
];

// ---------------------------------------------------------------------------------------------------------------
// Jewelry

export interface JewelryPiece {
  photo: ImageAsset;
  kind: "rings" | "earrings";
  label: string;
  name: string;
  alt: string;
  order: string;
  chat: string;
}

const pieceNames = { rings: "טבעת", earrings: "עגילים" } as const;

function pieces(kind: "rings" | "earrings"): JewelryPiece[] {
  return jewelry[kind].photos.map((photo) => ({
    photo,
    kind,
    ...jewelryOrder(pieceNames[kind], photo.caption, site.contact.whatsappHref),
  }));
}

export const rings: JewelryPiece[] = pieces("rings");
export const earrings: JewelryPiece[] = pieces("earrings");
export const allPieces: JewelryPiece[] = [...rings, ...earrings];
export const pendants = jewelry.categories.find((category) => category.slug === "pendants");
export { jewelry };

// ---------------------------------------------------------------------------------------------------------------
// Contact

export const contact = site.contact;
export const brand = site.brand;
export const bookingText = "שלום טל, אשמח לתאם טיול בואדי עארה";
export const waBooking = whatsappHref(bookingText);
export const waTour = (tour: Tour): string => whatsappHref(`שלום טל, אשמח לפרטים על "${tour.title}"`);
export const waJewelry = whatsappHref("שלום טל, אשמח לפרטים על התכשיטים מהסטודיו");
export { whatsappHref, photoAlt };

/** The sections of a variant home page, for anchor navigation. */
export const homeAnchors = [
  { id: "tours", label: "טיולים" },
  { id: "jewelry", label: "תכשיטים" },
  { id: "about", label: "מי אני" },
  { id: "letters", label: "המלצות" },
  { id: "press", label: "כתבות" },
  { id: "contact", label: "צור קשר" },
] as const;

export const { recommendations, press, about, ourHome, home } = pages;

// ---------------------------------------------------------------------------------------------------------------
// Tour pages

export interface TourPageData {
  card: TourCard;
  related: TourCard[];
  gallery: { photos: ImageAsset[]; own: boolean };
  isNature: boolean;
  /** The walking levels to switch between: on the nature tour and on each level, else empty. */
  levels: TourCard[];
  parent: Tour | undefined;
  booking: string;
  wa: string;
  description: string;
}

export function tourPage(tour: Tour): TourPageData {
  const related = relatedTours(tour.slug);
  const isNature = tour.slug === NATURE_SLUG;
  return {
    card: tourCard(tour),
    related: related.map((other) => tourCard(other, 110)),
    gallery: tourGallery(tour, related),
    isNature,
    levels: isNature || tour.isWalkingLevel ? walkingCards : [],
    parent: tour.isWalkingLevel ? tours.find((other) => other.slug === NATURE_SLUG) : undefined,
    booking: contactHref(tour.title),
    wa: waTour(tour),
    description: `${tour.title} — ${tourExcerpt(tour, 120)}`,
  };
}

export const jewelryContactHref = contactHref("תכשיטים");
export { contactHref };
