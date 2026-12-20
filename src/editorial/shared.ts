/**
 * Editorial presentation helpers built on top of live SiteDO content (`src/lib/data.ts`):
 * curated tour covers (including tours without photos of their own), topic categories, short excerpts,
 * full-bleed hero slides, and jewelry item lists. Zero static JSON data lives here.
 */
import {
  NATURE_SLUG,
  contactHref,
  jewelry,
  jewelryOrder,
  levelNotes,
  pages,
  photoAlt,
  relatedTours,
  site,
  tourHref,
  tours,
  walkingLevels,
  whatsappHref,
  whatsappProps,
  type ImageAsset,
  type Tour,
} from "../lib/data";

// ---------------------------------------------------------------------------------------------------------------
// Tours

/** The main tours marked to appear in the tours listing. */
export const mainTours: Tour[] = tours.filter((tour) => tour.inSidebar);
export { walkingLevels, levelNotes, NATURE_SLUG, tourHref };

function photoBySrc(src: string): ImageAsset {
  for (const tour of tours) {
    const photo = tour.photos.find((candidate) => candidate.src === src);
    if (photo) return photo;
  }
  const slide = pages.home.slides.find((candidate) => candidate.src === src);
  if (slide) return slide;
  return pages.home.slides[0] ?? site.brand.backdrop;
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

export const walkingLevelNote = (slug: string): string => levelNotes[slug] ?? "";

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

export const tourPhotoTotal =
  tours.filter((tour) => tour.inSidebar).reduce((n, tour) => n + tour.photos.length, 0) +
  walkingLevels.reduce((n, tour) => n + tour.photos.length, 0);

// ---------------------------------------------------------------------------------------------------------------
// Photos for heroes and story sections

export const heroSlides: ImageAsset[] = pages.home.slides;

export const housePhotos: ImageAsset[] = pages.ourHome.photos.filter(
  (photo) => (photo.width ?? 0) >= 1280 && (photo.width ?? 0) / (photo.height ?? 1) > 1.35,
);

export const talPortrait: ImageAsset = site.sidebar.portrait;
export const talCloseUp: ImageAsset = photoBySrc(
  tours.find((tour) => tour.slug === NATURE_SLUG)?.photos[4]?.src ?? site.sidebar.portrait.src,
);
export const talBlossom: ImageAsset = heroSlides[6] ?? talCloseUp;

function tourPhoto(slug: string, index: number): ImageAsset | undefined {
  return tours.find((tour) => tour.slug === slug)?.photos[index];
}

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

export const mapImage = pages.home.mapImage;
export const lupine = site.brand.backdrop;

export const credentials: string[] = [
  ...(site.sidebar.bio.split(/\.\s/)[0] ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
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
  chatText: string;
}

const pieceNames = { rings: "טבעת", earrings: "עגילים" } as const;

function pieces(kind: "rings" | "earrings"): JewelryPiece[] {
  return jewelry[kind].photos.map((photo) => {
    const order = jewelryOrder(pieceNames[kind], photo.caption, site.contact.whatsappHref);
    return {
      photo,
      kind,
      ...order,
      chatText: `שלום טל, אשמח לפרטים על ${order.name} מגלריית התכשיטים באתר.`,
    };
  });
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
export const hasLandline = Boolean(contact.landlineDisplay?.trim());
export const bookingText = "שלום טל, אשמח לתאם טיול בואדי עארה";
export const waBookingProps = whatsappProps(bookingText);
export const waTourText = (tour: Tour): string => `שלום טל, אשמח לפרטים על "${tour.title}"`;
export const waJewelryProps = whatsappProps("שלום טל, אשמח לפרטים על התכשיטים מהסטודיו");
export { whatsappHref, whatsappProps, photoAlt };

export const homeAnchors = [
  { id: "tours", label: "טיולים", href: "/#tours" },
  { id: "jewelry", label: "תכשיטים", href: "/jewelry/" },
  { id: "about", label: "מי אני", href: "/#about" },
  { id: "letters", label: "המלצות", href: "/#letters" },
  { id: "press", label: "כתבות", href: "/#press" },
  { id: "contact", label: "צור קשר", href: "/#contact" },
] as const;

export const { recommendations, press, about, ourHome, home } = pages;

// ---------------------------------------------------------------------------------------------------------------
// Tour pages

export interface TourPageData {
  card: TourCard;
  related: TourCard[];
  gallery: { photos: ImageAsset[]; own: boolean };
  isNature: boolean;
  levels: TourCard[];
  parent: Tour | undefined;
  booking: string;
  waText: string;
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
    waText: waTourText(tour),
    description: `${tour.title} — ${tourExcerpt(tour, 120)}`,
  };
}

export const jewelryContactHref = contactHref("תכשיטים");
export { contactHref };
