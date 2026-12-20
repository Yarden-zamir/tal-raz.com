/**
 * Content types and pure helpers shared by the Astro pages (build time) and the CMS renderers (browser). Nothing here
 * imports the build-time SiteDO loader (`data.ts`), so the browser applies the same rules to live and draft edits.
 */
import { sanitizeUrl } from "kitshn-cms/hydrate";

/** Safe URL for an `<a href>` (including `mailto:` and `tel:`), falling back when missing or unsafe. */
export function safeHref(raw: unknown, fallback = "#"): string {
  return sanitizeUrl(raw, { allowMailTel: true }) ?? fallback;
}

/** Safe URL for `<img src>` or CSS `url(...)` (never `javascript:`, `data:`, `mailto:`, or `tel:`), or null. */
export function safeSrc(raw: unknown): string | null {
  return sanitizeUrl(raw);
}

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
    mobileHref?: string;
    landlineDisplay: string;
    landlineHref?: string;
    whatsappHref: string;
    email: string;
    emailHref?: string;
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
  walkingNote?: string;
  featured?: boolean;
  relatedSlugs?: string[];
  theme?: string;
  categories?: string[];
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

export interface HomeCta {
  heading: string;
  body: string;
  buttonText: string;
}

export interface ContactPageContent {
  eyebrow: string;
  title: string;
  intro: string;
  formHeading: string;
  placeholder: string;
  generalTopics: string[];
  jewelryTopics: string[];
}

export interface Pages {
  home: {
    slides: ImageAsset[];
    polaroids: Polaroid[];
    introTitle: string;
    locationLine: string;
    introParagraphs: string[];
    mapImage: ImageAsset;
    cta?: HomeCta;
  };
  about: { title: string; lead: string; paragraphs: string[]; closing: string };
  ourHome: { title: string; lead: string; paragraphs: string[]; links: NavItem[]; photos: ImageAsset[] };
  recommendations: { title: string; intro: string; photos: ImageAsset[] };
  press: { title: string; articles: PressArticle[]; videos: PressVideo[] };
  contact?: ContactPageContent;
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
  shippingNote?: string;
  categories: JewelryCategory[];
  rings: JewelryGallery;
  earrings: JewelryGallery;
  pendants?: JewelryGallery;
}

export const DEFAULT_HOME_CTA: HomeCta = {
  heading: "מתכננים יום בואדי?",
  body: "קבוצות, משפחות, צוותי עבודה ובתי ספר — כל טיול נבנה במיוחד עבורכם.",
  buttonText: "צור קשר",
};

export const DEFAULT_CONTACT_PAGE: ContactPageContent = {
  eyebrow: "נשמח לשמוע מכם",
  title: "צור קשר",
  intro: "לתיאום טיול, סדנת תכשיטים, ביקור בבית או הזמנת תכשיט — התקשרו, שלחו וואטסאפ או השאירו פרטים ואחזור אליכם.",
  formHeading: "השאירו פרטים",
  placeholder: "ספרו לי על הקבוצה, מה מעניין אתכם ומה חשוב לכם ביום הזה",
  generalTopics: ["טיול מודרך לקבוצה", "סדנת תכשיטים", "ביקור בבית שלנו", "אירוע מיוחד / גיבוש צוות", "שאלה כללית"],
  jewelryTopics: ["תכשיטים - טבעות", "תכשיטים - עגילים", "תכשיטים - תליונים", "רכישת תכשיט"],
};

export const tourHref = (slug: string): string => safeHref(`/tours/${encodeURIComponent(String(slug ?? "").trim())}/`, "/");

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

/** Tours whose text names another tour. Used only when `tour.relatedSlugs` is unset in the CMS. */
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

/** Safe tour lookup helpers that tolerate deleting or renaming any tour in the CMS. */
export function walkingNoteOf(tour: Pick<Tour, "slug" | "walkingNote">): string {
  return tour.walkingNote?.trim() || levelNotes[tour.slug] || "";
}

export function walkingLevelsOf(items: readonly Tour[]): Tour[] {
  const marked = items.filter((tour) => tour?.isWalkingLevel);
  if (marked.length > 0) return marked;
  return WALKING_LEVEL_SLUGS.map((slug) => items.find((tour) => tour?.slug === slug)).filter((t): t is Tour => Boolean(t));
}

export function themedToursOf(items: readonly Tour[]): Tour[] {
  return THEMED_TOUR_SLUGS.map((slug) => items.find((tour) => tour?.slug === slug)).filter((t): t is Tour => Boolean(t));
}

export function popularToursOf(items: readonly Tour[]): Tour[] {
  const featured = items.filter((tour) => tour?.featured);
  if (featured.length > 0) return featured;
  const fallback = POPULAR_TOUR_SLUGS.map((slug) => items.find((tour) => tour?.slug === slug)).filter((t): t is Tour => Boolean(t));
  return fallback.length > 0 ? fallback : items.filter((tour) => tour?.inSidebar).slice(0, 4);
}

export function relatedSlugsOf(tour: Pick<Tour, "slug" | "relatedSlugs">): string[] {
  const custom = Array.isArray(tour.relatedSlugs)
    ? tour.relatedSlugs.map((s) => String(s ?? "").trim()).filter(Boolean)
    : [];
  return custom.length > 0 ? custom : (relatedBySlug[tour.slug] ?? []);
}

export function relatedToursOf(items: readonly Tour[], slug: string): Tour[] {
  const tour = items.find((candidate) => candidate?.slug === slug);
  const slugs = tour ? relatedSlugsOf(tour) : (relatedBySlug[slug] ?? []);
  return slugs
    .map((candidateSlug) => items.find((candidate) => candidate?.slug === candidateSlug))
    .filter((candidate): candidate is Tour => Boolean(candidate && candidate.slug !== slug));
}

/** Derives a `tel:` href from a display phone number so display text and href never drift apart. */
export function phoneToTelHref(display: string | undefined, fallback?: string): string {
  const raw = (display ?? "").trim();
  if (!raw) return "";
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!/\d/.test(cleaned)) return sanitizeUrl(fallback, { allowMailTel: true }) ?? "";
  let candidate: string;
  if (cleaned.startsWith("+")) candidate = `tel:${cleaned}`;
  else if (cleaned.startsWith("0") && cleaned.length >= 9 && cleaned.length <= 10) candidate = `tel:+972${cleaned.slice(1)}`;
  else candidate = `tel:${cleaned}`;
  return sanitizeUrl(candidate, { allowMailTel: true }) ?? "";
}

/** Derives a `mailto:` href from an email address so display text and href never drift apart. */
export function emailToMailtoHref(email: string | undefined, fallback?: string): string {
  const addr = (email ?? "").trim();
  if (addr) {
    if (/[\s<>]/.test(addr) || !addr.includes("@")) return "";
    return sanitizeUrl(`mailto:${addr}`, { allowMailTel: true }) ?? "";
  }
  return sanitizeUrl(fallback, { allowMailTel: true }) ?? "";
}

/** `/contact/?topic=…` for one subject, so the form opens with that subject selected. */
export function contactHref(topic: string): string {
  return safeHref(`/contact/?topic=${encodeURIComponent(topic)}`, "/contact/");
}

/** A WhatsApp chat link (`base` from the site contact details) that starts with `text`. */
export function whatsappLink(base: string, text?: string): string {
  const safeBase = sanitizeUrl(base, { allowMailTel: true });
  if (!safeBase) return "#";
  if (!text) return safeBase;
  return sanitizeUrl(`${safeBase}${safeBase.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`, { allowMailTel: true }) ?? "#";
}

/** "מס׳ 085" for a catalogue number, "סימוכין DSCF0005" for a camera file name, "" without a caption. */
function jewelryLabel(caption: string | undefined): string {
  const code = (caption ?? "").trim();
  if (!code) return "";
  return /^\d{2,4}$/.test(code) ? `מס׳ ${code}` : `סימוכין ${code}`;
}

/** The labels and links of one jewelry piece: its badge, the order form subject and a WhatsApp question. */
export function jewelryOrder(pieceName: string, caption: string | undefined, whatsappBase: string) {
  const label = jewelryLabel(caption);
  const name = label ? `${pieceName} ${label}` : pieceName;
  const chatText = `שלום טל, אשמח לפרטים על ${name} מגלריית התכשיטים באתר.`;
  return {
    label,
    name,
    alt: label ? `${pieceName} בעבודת יד, ${label}` : `${pieceName} בעבודת יד`,
    order: contactHref(`תכשיטים - ${name}`),
    chatText,
    chat: whatsappLink(whatsappBase, chatText),
  };
}

/** Shipping note shown in jewelry galleries: explicit `shippingNote`, else the postal step from `steps`. */
export function jewelryShippingNote(jewelry: Pick<Jewelry, "shippingNote" | "steps"> | undefined): string {
  return jewelry?.shippingNote?.trim() || jewelry?.steps?.[2]?.trim() || "";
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

type ProseBlock =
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

/** The photo count of a category: the gallery's own length for rings/earrings (or pendants if populated), else stored count. */
export function categoryCount(jewelry: Pick<Jewelry, "rings" | "earrings" | "pendants">, category: JewelryCategory): number {
  if (category.slug === "rings" || category.slug === "earrings") {
    return jewelry[category.slug]?.photos?.length ?? category.count;
  }
  if (category.slug === "pendants" && jewelry.pendants?.photos) {
    return jewelry.pendants.photos.length;
  }
  return category.count;
}

/** The placeholder slug of the 404 page's tour template; the browser replaces it with the slug in the address. */
export const NEW_TOUR_SLUG = "__new-tour__";

/** "(תמונה אחת)" or "(8 תמונות)". */
export const photoCountLabel = (count: number): string => (count === 1 ? "(תמונה אחת)" : `(${count} תמונות)`);
