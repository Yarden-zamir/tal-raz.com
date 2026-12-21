/**
 * Editorial presentation helpers built on top of live SiteDO content (`src/lib/data.ts`):
 * curated tour covers (including tours without photos of their own), short excerpts,
 * full-bleed hero slides, and jewelry item lists. Zero static JSON data lives here.
 */
import {
  NATURE_SLUG,
  contactHref,
  jewelry,
  jewelryOrder,
  pages,
  photoAlt,
  relatedTours,
  site,
  tourHref,
  tours,
  walkingLevels,
  walkingNoteOf,
  whatsappProps,
  type ImageAsset,
  type Tour,
} from "../lib/data";
import { buildTourCard, splitEditorialTours, tourCoverFrom, tourExcerpt, type TourCard } from "./tourMeta";

export { NATURE_SLUG, contactHref, jewelry, photoAlt, tourHref, walkingNoteOf, whatsappProps, type TourCard };

// ---------------------------------------------------------------------------------------------------------------
// Tours

export const mainTours: Tour[] = tours.filter((tour) => tour.inSidebar);

function tourCover(tour: Tour): ImageAsset {
  return tourCoverFrom(tour, tours, pages.home.slides, site.brand.backdrop);
}

/**
 * Photos for a tour page. Tours without their own photos show the photos of the tours their text names, so every
 * page has a gallery; `own` tells the page which case it is.
 */
function tourGallery(tour: Tour, related: Tour[]): { photos: ImageAsset[]; own: boolean } {
  if (tour.photos.length) {
    const coverSrc = tourCover(tour).src;
    const start = Math.max(0, tour.photos.findIndex((photo) => photo.src === coverSrc));
    return { photos: [...tour.photos.slice(start), ...tour.photos.slice(0, start)], own: true };
  }
  const borrowed = [tourCover(tour), ...related.flatMap((other) => other.photos.slice(0, 6))];
  const unique = borrowed.filter((photo, i) => borrowed.findIndex((other) => other.src === photo.src) === i);
  return { photos: unique.slice(0, 12), own: false };
}

export const editorialTours = splitEditorialTours(tours, pages.home.slides, site.brand.backdrop);
export const walkingCards: TourCard[] = walkingLevels.map((tour) =>
  buildTourCard(tour, tours, pages.home.slides, site.brand.backdrop, 110),
);

export const tourPhotoTotal =
  mainTours.reduce((n, tour) => n + tour.photos.length, 0) +
  walkingLevels.reduce((n, tour) => n + tour.photos.length, 0);

// ---------------------------------------------------------------------------------------------------------------
// Photos for heroes and story sections

export const heroSlides: ImageAsset[] = pages.home.slides.length
  ? pages.home.slides
  : site.brand.backdrop?.src
    ? [site.brand.backdrop]
    : [];

/** Tal's portrait from the CMS, or the bundled 400×500 crop when the CMS has none. */
export const talPortrait: ImageAsset = site.sidebar.portrait?.src
  ? site.sidebar.portrait
  : { src: "/images/tal-portrait.webp", width: 400, height: 500, alt: "טל רז" };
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
    return { photo, kind, ...order };
  });
}

export const rings: JewelryPiece[] = pieces("rings");
export const earrings: JewelryPiece[] = pieces("earrings");
export const allPieces: JewelryPiece[] = [...rings, ...earrings];
export const pendants = jewelry.categories.find((category) => category.slug === "pendants");

// ---------------------------------------------------------------------------------------------------------------
// Contact

export const contact = site.contact;
export const brand = site.brand;
export const hasLandline = Boolean(contact.landlineDisplay?.trim());
export const waBookingProps = whatsappProps("שלום טל, אשמח לתאם טיול בואדי עארה");
export const waJewelryProps = whatsappProps("שלום טל, אשמח לפרטים על התכשיטים מהסטודיו");
export const jewelryContactHref = contactHref("תכשיטים");

export const { recommendations, press, about, ourHome, home } = pages;

// ---------------------------------------------------------------------------------------------------------------
// Tour pages

export interface TourPageData {
  card: TourCard;
  related: TourCard[];
  gallery: { photos: ImageAsset[]; own: boolean };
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
    card: buildTourCard(tour, tours, pages.home.slides, site.brand.backdrop),
    related: related.map((other) => buildTourCard(other, tours, pages.home.slides, site.brand.backdrop, 110)),
    gallery: tourGallery(tour, related),
    levels: isNature || tour.isWalkingLevel ? walkingCards : [],
    parent: tour.isWalkingLevel ? tours.find((other) => other.slug === NATURE_SLUG) : undefined,
    booking: contactHref(tour.title),
    waText: `שלום טל, אשמח לפרטים על "${tour.title}"`,
    description: `${tour.title} — ${tourExcerpt(tour, 120)}`,
  };
}
