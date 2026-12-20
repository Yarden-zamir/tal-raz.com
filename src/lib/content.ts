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

export type WorldId = "tours" | "house" | "consulting" | "jewelry";

export interface WorldItem {
  id: WorldId | string;
  number: string;
  title: string;
  subtitle: string;
  meta: string;
  href: string;
  photo: ImageAsset;
  badge?: string;
  cta: string;
}

export interface WorldsSection {
  eyebrow?: string;
  heading?: string;
  intro?: string;
  items: WorldItem[];
}

export interface ConsultingProject {
  title: string;
  note: string;
  text: string;
}

export interface ConsultingItem {
  title: string;
  hint: string;
}

export interface ConsultingPageContent {
  badge: string;
  title: string;
  subtitle: string;
  intro: string;
  backgroundParagraphs: string[];
  projects: ConsultingProject[];
  services: ConsultingItem[];
  workshops: ConsultingItem[];
  ctaTitle: string;
  ctaBody: string;
}

export interface HouseChapter {
  title: string;
  paragraphs: string[];
}

export interface HousePageContent {
  heroPhoto: ImageAsset;
  title: string;
  visitTitle: string;
  visitBody: string;
  chapters: HouseChapter[];
  housePhotos: ImageAsset[];
  guestBookPhotos: ImageAsset[];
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
  consulting?: ConsultingPageContent;
  house?: HousePageContent;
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

export const DEFAULT_WORLDS: WorldsSection = {
  eyebrow: "ארבעה עולמות · פאזל אחד",
  heading: "כל מה שטל עושה, במקום אחד",
  intro: "טיולים, אירוח בבית העץ, ייעוץ תיירות וצורפות — ארבע חתיכות שמרכיבות יחד את הסיפור של טל רז בואדי עארה.",
  items: [
    {
      id: "tours",
      number: "01",
      title: "תכשיט של טיול",
      subtitle: "סיורים, מפגשים וסדנאות בלב ואדי עארה",
      meta: "",
      href: "/tours/",
      photo: { src: "/images/hero-3.webp", width: 510, height: 320, alt: "סיור אמנות ותרבות בואדי עארה" },
      badge: "",
      cta: "לכל הטיולים",
    },
    {
      id: "house",
      number: "02",
      title: "הבית על הוואדי",
      subtitle: "בית העץ של טל ונעם בקציר — אירוח, גלריה וסטודיו",
      meta: "קציר · רכס הר אמיר",
      href: "/house/",
      photo: { src: "/images/12-3-08-003-s-0fc71fb1af.webp", width: 1280, height: 904, alt: "בית העץ של טל ונעם בקציר" },
      badge: "",
      cta: "לביקור בבית",
    },
    {
      id: "consulting",
      number: "03",
      title: "ייעוץ תיירות",
      subtitle: "פיתוח תיירות אזורית, קהילות ורשויות",
      meta: "M.A פיתוח משאבי תיירות",
      href: "/consulting/",
      photo: { src: "/images/lupine-bg.webp", width: 1920, height: 1200, alt: "שדה תורמוסים בואדי עארה" },
      badge: "בקרוב",
      cta: "למבנה המוצע",
    },
    {
      id: "jewelry",
      number: "04",
      title: "צורפות",
      subtitle: "כסף, ציפוי זהב ורימונים — בעבודת יד בסטודיו",
      meta: "",
      href: "/jewelry/",
      photo: { src: "/images/085-ea763be419.webp", width: 375, height: 250, alt: "טבעת בעבודת יד מהסטודיו של טל רז" },
      badge: "",
      cta: "לגלריית התכשיטים",
    },
  ],
};

export const DEFAULT_CONSULTING_PAGE: ConsultingPageContent = {
  badge: "טיוטת קונספט · התוכן יתווסף בהמשך",
  title: "ייעוץ תיירות",
  subtitle: "פיתוח תיירות אזורית, קהילות ורשויות — מתוך ניסיון של שנים בואדי עארה ותואר שני בפיתוח משאבי תיירות.",
  intro:
    "זהו מבנה מוצע לעולם הייעוץ. הרקע והפרויקטים לקוחים מדף „מי אני“; הכרטיסים המקווקווים הם מקום לתוכן שטל תכתוב — שירותים, סדנאות ופרטי התקשרות.",
  backgroundParagraphs: [],
  projects: [
    { title: "מרבד ירוק ואדי עארה", note: "עמותת תיירות משותפת ליהודים וערבים באזור", text: "" },
    { title: "דרך הים", note: "אזורי שוויון · עמותת סיכוי", text: "" },
    { title: "בעמק ובהר", note: "אזורי שוויון · עמותת סיכוי", text: "" },
  ],
  services: [
    { title: "ייעוץ ליזמים ולעסקי תיירות", hint: "תכנון מוצר, מסלולים וחוויות מבקר" },
    { title: "פיתוח תיירות אזורית", hint: "מיפוי משאבים, שיתופי פעולה ומיתוג אזורי" },
    { title: "תיירות קהילתית ומשותפת", hint: "ליווי קבוצות תושבים יהודים וערבים" },
  ],
  workshops: [
    { title: "סדנאות לרשויות מקומיות", hint: "מבנה, משך וקהל יעד — יפורטו" },
    { title: "סדנאות לקהילות ולתושבים", hint: "מבנה, משך וקהל יעד — יפורטו" },
  ],
  ctaTitle: "רוצים לפתח תיירות באזור שלכם?",
  ctaBody: "ספרו לטל על הרשות, הקהילה או היוזמה — ונקבע שיחה.",
};

export const DEFAULT_HOUSE_PAGE: HousePageContent = {
  heroPhoto: {
    src: "/images/12-3-08-003-s-0fc71fb1af.webp",
    width: 1280,
    height: 904,
    alt: "בית העץ של טל ונעם על רכס הר אמיר בקציר",
  },
  title: "הבית על הוואדי",
  visitTitle: "רוצים לבקר בבית?",
  visitBody:
    "ביקורי קבוצות מאורגנות כוללים הסבר על הבית ובנייתו, חליטת צמחים מהגינה, קפה ועוגה ביתית — כשעה. אפשר לשלב סדנת תכשיטים.",
  chapters: [],
  housePhotos: [
    {
      src: "/images/12-3-08-003-s-0fc71fb1af.webp",
      width: 1280,
      height: 904,
      alt: "בית העץ בקציר",
      caption: "הבית על הוואדי",
    },
    {
      src: "/images/22-072-6b3c66bffa.webp",
      width: 1280,
      height: 853,
      alt: "חדר הרחצה בפסיפס קרמיקה, אמבטיה וכיורים מעץ חבית",
      caption: "המקלחת: פסיפס קרמיקה וכיורים מעץ חביות",
    },
  ],
  guestBookPhotos: [
    { src: "/images/15-2-08-50d235905f.webp", width: 1244, height: 1600, alt: "מכתב מאורחי הבית, מס׳ 1" },
    { src: "/images/24-12-07-05cd4a6577.webp", width: 1600, height: 1397, alt: "מכתב מאורחי הבית, מס׳ 2" },
    { src: "/images/27-1-14-b58f50994b.webp", width: 1600, height: 1542, alt: "מכתב מאורחי הבית, מס׳ 3" },
    { src: "/images/photo-18a212f89e.webp", width: 1396, height: 1600, alt: "מכתב מאורחי הבית, מס׳ 4" },
  ],
};

/** Derives /house/ chapters from explicit `pages.house.chapters` or falls back to `pages.ourHome.paragraphs`. */
export function houseChaptersOf(
  house: Partial<HousePageContent> | undefined,
  ourHomeParagraphs: readonly string[] | undefined,
): HouseChapter[] {
  const explicit = Array.isArray(house?.chapters)
    ? house.chapters.filter((ch) => ch && (ch.title?.trim() || (ch.paragraphs && ch.paragraphs.length > 0)))
    : [];
  if (explicit.length > 0) return explicit;
  const p = Array.isArray(ourHomeParagraphs) ? ourHomeParagraphs : [];
  return [
    { title: "בית מעץ ממוחזר", paragraphs: p.slice(2, 7) },
    { title: "גלריה משפחתית", paragraphs: p.slice(7, 11) },
    { title: "ביקור ואירוח", paragraphs: p.slice(11) },
  ].filter((chapter) => chapter.paragraphs.length > 0);
}

/** Derives /consulting/ background paragraphs from explicit `pages.consulting.backgroundParagraphs` or `pages.about`. */
export function consultingBackgroundOf(
  consulting: Partial<ConsultingPageContent> | undefined,
  aboutParagraphs: readonly string[] | undefined,
): string[] {
  const explicit = Array.isArray(consulting?.backgroundParagraphs)
    ? consulting.backgroundParagraphs.map((s) => String(s ?? "").trim()).filter(Boolean)
    : [];
  if (explicit.length > 0) return explicit;
  const ap = Array.isArray(aboutParagraphs) ? aboutParagraphs : [];
  return [ap[1], ap[2]].filter((text): text is string => Boolean(text));
}

/** Fills any empty project description from `pages.about.paragraphs[3..5]`. */
export function consultingProjectsOf(
  projects: readonly ConsultingProject[] | undefined,
  aboutParagraphs: readonly string[] | undefined,
): ConsultingProject[] {
  const ap = Array.isArray(aboutParagraphs) ? aboutParagraphs : [];
  const list = Array.isArray(projects) && projects.length > 0 ? projects : DEFAULT_CONSULTING_PAGE.projects;
  return list.map((project, i) => ({
    title: project.title ?? "",
    note: project.note ?? "",
    text: project.text?.trim() || ap[3 + i] || "",
  }));
}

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
