/**
 * Four-world information architecture on root site routes:
 * 01 /tours/ · 02 /house/ · 03 /consulting/ · 04 /jewelry/
 * Backed by the CMS `worlds` section with clean fallbacks when live SiteDO does not store `worlds` yet.
 */
import { DEFAULT_WORLDS, worldsSection, type ImageAsset, type WorldId, type WorldItem } from "../lib/data";
import { earrings, heroSlides, jewelry, lupine, mainTours, rings, walkingLevels, whatsappProps } from "./shared";
import type { Quadrant } from "./puzzle";

export type { WorldId };

export interface World extends WorldItem {
  id: WorldId;
  focus: string;
  quadrant: Quadrant;
}

const WORLD_SLOTS: readonly { id: WorldId; quadrant: Quadrant; focus: string }[] = [
  { id: "tours", quadrant: "top-right", focus: "50% 55%" },
  { id: "house", quadrant: "top-left", focus: "50% 45%" },
  { id: "consulting", quadrant: "bottom-right", focus: "50% 60%" },
  { id: "jewelry", quadrant: "bottom-left", focus: "50% 50%" },
];

function fallbackPhotoFor(id: WorldId, fallbackItem: WorldItem): ImageAsset {
  if (id === "tours") return heroSlides[2] ?? heroSlides[0] ?? fallbackItem.photo;
  if (id === "consulting") return lupine?.src ? lupine : fallbackItem.photo;
  if (id === "jewelry") return jewelry.categories[0]?.cover?.src ? jewelry.categories[0].cover : (rings[0]?.photo ?? fallbackItem.photo);
  return fallbackItem.photo;
}

function defaultMetaFor(id: WorldId, fallbackMeta: string): string {
  if (id === "tours") return `${mainTours.length} טיולים · ${walkingLevels.length} דרגות הליכה`;
  if (id === "jewelry") return `${rings.length} טבעות · ${earrings.length} עגילים · תליונים`;
  return fallbackMeta;
}

const cmsItems = Array.isArray(worldsSection?.items) ? worldsSection.items : [];

export const worldsMeta = {
  eyebrow: worldsSection?.eyebrow || DEFAULT_WORLDS.eyebrow || "ארבעה עולמות · פאזל אחד",
  heading: worldsSection?.heading || DEFAULT_WORLDS.heading || "כל מה שטל עושה, במקום אחד",
  intro: worldsSection?.intro || DEFAULT_WORLDS.intro || "",
};

export const worlds: World[] = WORLD_SLOTS.map((slot, i) => {
  const def = DEFAULT_WORLDS.items.find((item) => item.id === slot.id) ?? DEFAULT_WORLDS.items[i]!;
  const raw = cmsItems.find((item) => item?.id === slot.id) ?? cmsItems[i];
  const photo = raw?.photo?.src ? raw.photo : fallbackPhotoFor(slot.id, def);
  const meta = raw?.meta?.trim() || defaultMetaFor(slot.id, def.meta);
  return {
    id: slot.id,
    number: raw?.number?.trim() || def.number,
    title: raw?.title?.trim() || def.title,
    subtitle: raw?.subtitle?.trim() || def.subtitle,
    meta,
    href: raw?.href?.trim() || def.href,
    photo,
    focus: slot.focus,
    quadrant: slot.quadrant,
    badge: raw?.badge !== undefined ? raw.badge : def.badge,
    cta: raw?.cta?.trim() || def.cta,
  };
});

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
