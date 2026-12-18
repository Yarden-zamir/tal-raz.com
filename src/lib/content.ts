/**
 * Content types and pure helpers shared by the Astro pages (build time) and the CMS renderers (browser). Nothing here
 * imports the data files, so the browser applies the same rules to edited content as the build does to the defaults.
 */

export interface ImageAsset {
  src: string;
  width?: number | null;
  height?: number | null;
  alt?: string;
  caption?: string;
  uploadId?: string;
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
}

export interface Polaroid {
  image: ImageAsset;
  href: string;
  label: string;
}

export interface PressArticle {
  title: string;
  date: string;
  outlet: string;
  href: string;
}

export interface PressVideo {
  id: string;
  label: string;
  thumbnail: string;
  ytTitle: string;
}

export interface Pages {
  home: {
    slides: ImageAsset[];
    polaroids: Polaroid[];
    introTitle: string;
    locationLine: string;
    introParagraphs: string[];
    mapImage: ImageAsset;
  };
  about: { title: string; lead: string; paragraphs: string[]; closing: string };
  ourHome: { title: string; lead: string; paragraphs: string[]; links: NavItem[]; photos: ImageAsset[] };
  recommendations: { title: string; intro: string; photos: ImageAsset[] };
  press: { title: string; articles: PressArticle[]; videos: PressVideo[] };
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
  /** Each photo's caption holds its catalogue number. */
  photos: ImageAsset[];
}

export interface Jewelry {
  title: string;
  intro: string;
  steps: string[];
  categories: JewelryCategory[];
  rings: JewelryGallery;
  earrings: JewelryGallery;
}

export const tourHref = (slug: string): string => `/tours/${slug}/`;

/** The parent of a walking-level page, and the tour every walking level belongs to. */
export const NATURE_SLUG = "nature-and-encounters";
export const WALKING_LEVEL_SLUGS = ["light-walking", "moderate-walking", "avid-hikers"] as const;
export const THEMED_TOUR_SLUGS = ["art-tours", "cooking-in-nature", "ramadan-nights", "womens-listening-circle"] as const;
export const POPULAR_TOUR_SLUGS = ["nature-and-encounters", "ramadan-nights", "jewelry-workshop", "cooking-in-nature"] as const;

export const levelNotes: Record<string, string> = {
  "light-walking": "גיחות קצרות לטבע",
  "moderate-walking": "3–6 ק״מ",
  "avid-hikers": "6–12 ק״מ",
};

/** Tours whose text names another tour. Each list keeps the order in which the text mentions them. */
export const relatedBySlug: Record<string, string[]> = {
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

/** `/contact/?topic=…` for one subject, so the form opens with that subject selected. */
export function contactHref(topic: string): string {
  return `/contact/?topic=${encodeURIComponent(topic)}`;
}

/** A WhatsApp chat link (`base` from the site contact details) that starts with `text`. */
export function whatsappLink(base: string, text?: string): string {
  if (!text) return base;
  return `${base}${base.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`;
}

/** "מס׳ 085" for a catalogue number, "סימוכין DSCF0005" for a camera file name, "" without a caption. */
export function jewelryLabel(caption: string | undefined): string {
  const code = (caption ?? "").trim();
  if (!code) return "";
  return /^\d{2,4}$/.test(code) ? `מס׳ ${code}` : `סימוכין ${code}`;
}

/** The labels and links of one jewelry piece: its badge, the order form subject and a WhatsApp question. */
export function jewelryOrder(pieceName: string, caption: string | undefined, whatsappBase: string) {
  const label = jewelryLabel(caption);
  const name = label ? `${pieceName} ${label}` : pieceName;
  return {
    label,
    name,
    alt: label ? `${pieceName} בעבודת יד, ${label}` : `${pieceName} בעבודת יד`,
    order: contactHref(`תכשיטים - ${name}`),
    chat: whatsappLink(whatsappBase, `שלום טל, אשמח לפרטים על ${name} מגלריית התכשיטים באתר.`),
  };
}

/** A readable alt text for a photo whose stored alt is a camera file name or a bare number. */
export function photoAlt(photo: ImageAsset, context: string, index: number): string {
  const alt = photo.alt ?? "";
  const meaningful = /[\u0590-\u05FF]{3,}/.test(alt) && !/^_/.test(alt);
  return meaningful ? alt : `${context} — תמונה ${index + 1}`;
}

/** The scrapbook tilt of the n-th photo in a gallery. */
export const galleryTilts = [
  "-rotate-[0.8deg]",
  "rotate-[0.6deg]",
  "-rotate-[0.3deg]",
  "rotate-[0.9deg]",
  "rotate-[0.2deg]",
  "-rotate-[0.6deg]",
] as const;
export const tiltOf = (index: number): string => galleryTilts[index % galleryTilts.length] ?? "";

export type ProseBlock =
  | { kind: "p"; text: string; first: boolean }
  | { kind: "label"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "route"; name: string; text: string };

/**
 * Paragraphs from the original pages as blocks. The old site kept lists as `* item` lines and introduced them with a
 * line ending in a colon; with `routes`, a `name - description` line is a named route, as on the walking-level pages.
 */
export function proseBlocks(paragraphs: readonly string[], routes = false): ProseBlock[] {
  const blocks: ProseBlock[] = [];
  paragraphs.forEach((raw, i) => {
    const text = String(raw ?? "").trim();
    if (!text) return;
    if (/^\*\s*/.test(text)) {
      const item = text.replace(/^\*\s*/, "");
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      return;
    }
    if (text.endsWith(":") && text.length < 90) {
      blocks.push({ kind: "label", text });
      return;
    }
    const split = routes ? text.match(/^(.{3,60}?)\s+-\s+(.+)$/) : null;
    if (split?.[1] && split[2]) {
      blocks.push({ kind: "route", name: split[1], text: split[2] });
      return;
    }
    blocks.push({ kind: "p", text, first: i === 0 });
  });
  return blocks;
}

/** Class names of the prose blocks, shared by `Prose.astro` and the browser renderer. */
export const proseClass = {
  list: "my-3 grid gap-1.5 ps-1",
  listItem: "flex gap-2.5",
  bullet: "mt-[0.7em] size-1.5 shrink-0 rounded-full bg-olive",
  label: "mt-5 font-bold text-olive-dark",
  route: "rounded-lg border-s-4 border-olive/60 bg-parchment-light/70 px-4 py-3",
  routeName: "block font-display text-[1.15rem] text-purple",
  lead: "font-display text-[1.3rem] leading-relaxed font-medium text-olive-dark",
} as const;

/** The icon of each step of the jewelry ordering guide, in turn. */
export const stepIcons = ["map-pin", "phone", "sparkle", "calendar"] as const;

/** The photo count of a category: the gallery's own length for rings and earrings, else the stored count. */
export function categoryCount(jewelry: Pick<Jewelry, "rings" | "earrings">, category: JewelryCategory): number {
  const gallery = category.slug === "rings" || category.slug === "earrings" ? jewelry[category.slug] : undefined;
  return gallery ? gallery.photos.length : category.count;
}

/** The placeholder slug of the 404 page's tour template; the browser replaces it with the slug in the address. */
export const NEW_TOUR_SLUG = "__new-tour__";

/** "(תמונה אחת)" or "(8 תמונות)". */
export const photoCountLabel = (count: number): string => (count === 1 ? "(תמונה אחת)" : `(${count} תמונות)`);
