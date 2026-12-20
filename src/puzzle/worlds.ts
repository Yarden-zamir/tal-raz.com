/**
 * Four-world information architecture on root site routes:
 * 01 /tours/ · 02 /house/ · 03 /consulting/ · 04 /jewelry/
 */
import type { ImageAsset } from "../lib/data";
import { allPieces, earrings, heroSlides, housePhotos, lupine, mainTours, recommendations, rings, walkingLevels, whatsappProps } from "./shared";
import type { Quadrant } from "./puzzle";

export type WorldId = "tours" | "house" | "consulting" | "jewelry";

export interface World {
  id: WorldId;
  number: string;
  title: string;
  subtitle: string;
  meta: string;
  href: string;
  photo: ImageAsset;
  focus: string;
  quadrant: Quadrant;
  badge?: string;
  cta: string;
}

const trail: ImageAsset = heroSlides[2] ?? lupine;
const house: ImageAsset = housePhotos[0] ?? lupine;
const ring: ImageAsset = rings.find((piece) => piece.photo.src.includes("/092-"))?.photo ?? rings[0]?.photo ?? lupine;

export const worlds: World[] = [
  {
    id: "tours",
    number: "01",
    title: "תכשיט של טיול",
    subtitle: "סיורים, מפגשים וסדנאות בלב ואדי עארה",
    meta: `${mainTours.length} טיולים · ${walkingLevels.length} דרגות הליכה`,
    href: "/tours/",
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
    href: "/house/",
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
    href: "/consulting/",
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
    href: "/jewelry/",
    photo: ring,
    focus: "50% 50%",
    quadrant: "bottom-left",
    cta: "לגלריית התכשיטים",
  },
];

export const worldNav: { id: WorldId | "letters"; label: string; href: string }[] = [
  ...worlds.map((world) => ({ id: world.id, label: world.title, href: world.href })),
  { id: "letters", label: "המלצות וכתבות", href: "/#letters" },
];

export function worldOfPath(pathname: string): WorldId | undefined {
  if (pathname === "/tours/" || pathname.startsWith("/tours/")) return "tours";
  if (pathname === "/house/" || pathname.startsWith("/house/")) return "house";
  if (pathname === "/consulting/" || pathname.startsWith("/consulting/")) return "consulting";
  if (pathname === "/jewelry/" || pathname.startsWith("/jewelry/")) return "jewelry";
  return undefined;
}

export const waHouseProps = whatsappProps("שלום טל ונעם, נשמח לתאם ביקור בבית על הוואדי");
export const waConsultingProps = whatsappProps("שלום טל, אשמח לשמוע על ייעוץ תיירות ופיתוח אזורי");
export const piecesTotal = allPieces.length;
export const lettersTotal = recommendations.photos.length;
