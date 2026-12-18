/**
 * Variant 10's information architecture: Tal's work as four worlds, each a puzzle piece on the home page and a page
 * of its own, plus the recommendations and press on the home page. The navigation, the puzzle and the footer all read
 * this list.
 */
import type { ImageAsset } from "../../lib/data";
import { allPieces, earrings, heroSlides, housePhotos, lupine, mainTours, recommendations, rings, variantHref, walkingLevels, whatsappHref, type VariantSub } from "../shared";
import type { Quadrant } from "./puzzle";

export type WorldId = "tours" | "house" | "consulting" | "jewelry";

export interface World {
  id: WorldId;
  number: string;
  title: string;
  /** One line under the title on the puzzle piece. */
  subtitle: string;
  /** A short count or status for the piece's eyebrow. */
  meta: string;
  href: string;
  sub: VariantSub;
  photo: ImageAsset;
  /** The focal point of the photo in its piece (object-position). */
  focus: string;
  quadrant: Quadrant;
  /** A small pill on the piece, for a world whose content is still to come. */
  badge?: string;
  cta: string;
}

/** The hikers through the spring field below the ruin (home slide 3). */
const trail: ImageAsset = heroSlides[2] ?? lupine;
/** The wooden house on the ridge. */
const house: ImageAsset = housePhotos[0] ?? lupine;
/** Wrapped silver rings set with garnet and carnelian, on the studio's red cloth. */
const ring: ImageAsset = rings.find((piece) => piece.photo.src.includes("/092-"))?.photo ?? rings[0]?.photo ?? lupine;

export const worlds: World[] = [
  {
    id: "tours",
    number: "01",
    title: "תכשיט של טיול",
    subtitle: "סיורים, מפגשים וסדנאות בלב ואדי עארה",
    meta: `${mainTours.length} טיולים · ${walkingLevels.length} דרגות הליכה`,
    href: variantHref(10, "tours/"),
    sub: "tours/",
    photo: trail,
    focus: "50% 55%",
    quadrant: "top-right",
    cta: "לכל הטיולים",
  },
  {
    id: "house",
    number: "02",
    title: "הבית על הוואדי",
    subtitle: "בית העץ של טל ונעם בקציר — אירוח, גלריה וסטודיו",
    meta: "קציר · רכס הר אמיר",
    href: variantHref(10, "house/"),
    sub: "house/",
    photo: house,
    focus: "50% 45%",
    quadrant: "top-left",
    cta: "לביקור בבית",
  },
  {
    id: "consulting",
    number: "03",
    title: "ייעוץ תיירות",
    subtitle: "פיתוח תיירות אזורית, קהילות ורשויות",
    meta: "M.A פיתוח משאבי תיירות",
    href: variantHref(10, "consulting/"),
    sub: "consulting/",
    photo: lupine,
    focus: "50% 60%",
    quadrant: "bottom-right",
    badge: "בקרוב",
    cta: "למבנה המוצע",
  },
  {
    id: "jewelry",
    number: "04",
    title: "צורפות",
    subtitle: "כסף, ציפוי זהב ורימונים — בעבודת יד בסטודיו",
    meta: `${rings.length} טבעות · ${earrings.length} עגילים · תליונים`,
    href: variantHref(10, "jewelry/"),
    sub: "jewelry/",
    photo: ring,
    focus: "50% 50%",
    quadrant: "bottom-left",
    cta: "לגלריית התכשיטים",
  },
];

/** The top navigation: the four worlds, then the recommendations and press on the home page. */
export const worldNav: { id: WorldId | "letters"; label: string; href: string }[] = [
  ...worlds.map((world) => ({ id: world.id, label: world.title, href: world.href })),
  { id: "letters", label: "המלצות וכתבות", href: `${variantHref(10)}#letters` },
];

/** The world a page belongs to, for the navigation's current item. */
export function worldOf(sub: VariantSub): WorldId | undefined {
  if (sub.startsWith("tours/")) return "tours";
  if (sub === "house/") return "house";
  if (sub === "consulting/") return "consulting";
  if (sub === "jewelry/") return "jewelry";
  return undefined;
}

export const waHouse = whatsappHref("שלום טל ונעם, נשמח לתאם ביקור בבית על הוואדי");
export const waConsulting = whatsappHref("שלום טל, אשמח לשמוע על ייעוץ תיירות ופיתוח אזורי");
export const piecesTotal = allPieces.length;
export const lettersTotal = recommendations.photos.length;
