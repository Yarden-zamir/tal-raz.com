/**
 * The kitshn-cms schema of tal-raz.com: four sections that cover every content block of the site, and the inquiries
 * inbox. SiteDO (`cms` + `cms_drafts` + `cms_submissions`) and R2 uploads are the single source of truth; `defaults`
 * holds schema-derived shapes (plus safe fallbacks for newly added fields absent from existing SiteDO rows).
 *
 * Each published section is stored as an immutable row in collection `cms`, referenced by `cms/manifest`.
 * Refs on the pages read `<section>:<path>`, for example `tours:items[slug=art-tours].photos`.
 */
import { createEmptyStore } from "kitshn-cms/fetch";
import type { CollectionSchema, FieldSchema, SectionSchema } from "kitshn-cms/schema";
import {
  DEFAULT_CONSULTING_PAGE,
  DEFAULT_CONTACT_PAGE,
  DEFAULT_HOME_CTA,
  DEFAULT_HOUSE_PAGE,
  DEFAULT_WORLDS,
  type Jewelry,
  type Pages,
  type Site,
  type Tour,
  type WorldsSection,
} from "./content";

export interface CmsContent {
  site: Site;
  pages: Pages;
  tours: { items: Tour[] };
  jewelry: Jewelry;
  worlds: WorldsSection;
}

const ltr = { dir: "ltr" } as const;

const jewelryGallery = (
  key: "rings" | "earrings" | "pendants",
  label: string,
  fallbacks?: { title?: string; subtitle?: string },
): FieldSchema => ({
  key,
  type: "object",
  label: `גלריית ${label}`,
  collapsed: true,
  fields: [
    { key: "title", type: "text", label: "כותרת", ...(fallbacks?.title ? { default: fallbacks.title } : {}) },
    { key: "subtitle", type: "text", label: "תת־כותרת", ...(fallbacks?.subtitle ? { default: fallbacks.subtitle } : {}) },
    {
      key: "photos",
      type: "gallery",
      label: "תמונות",
      captionLabel: "מספר סידורי",
      help: "בשדה המספר הסידורי רושמים את קוד התכשיט (למשל 085). הוא מופיע על התמונה ובקישורי ההזמנה.",
    },
  ],
});

export const sections: SectionSchema[] = [
  {
    id: "site",
    label: "פרטי האתר",
    description: "הלוגו, תפריט הניווט, הסרגל הצדדי ופרטי ההתקשרות שמופיעים בכל עמוד.",
    page: "/",
    fields: [
      {
        key: "brand",
        type: "object",
        label: "מיתוג",
        fields: [
          { key: "name", type: "text", label: "שם האתר", required: true },
          { key: "shortName", type: "text", label: "שם קצר" },
          { key: "tagline", type: "text", label: "שורת תיאור מתחת ללוגו" },
          { key: "logo", type: "image", label: "לוגו" },
          { key: "backdrop", type: "image", label: "תמונת הרקע (שדה התורמוסים)", maxDim: 2400 },
        ],
      },
      {
        key: "nav",
        type: "list",
        label: "תפריט ניווט ראשי",
        itemNoun: "קישור",
        itemLabel: "label",
        defaultItem: { label: "", href: "/" },
        fields: [
          { key: "label", type: "text", label: "טקסט", required: true },
          { key: "href", type: "url", label: "כתובת", placeholder: "/about/", help: "כתובת פנימית באתר או קישור מלא.", ...ltr },
        ],
      },
      {
        key: "sidebar",
        type: "object",
        label: "סרגל צדדי",
        fields: [
          { key: "toursHeading", type: "text", label: "כותרת רשימת הטיולים" },
          {
            key: "portrait",
            type: "image",
            label: "תמונת פורטרט",
            default: { src: "/images/tal-portrait.webp", width: 400, height: 500, alt: "טל רז" },
          },
          { key: "bio", type: "textarea", label: "כמה מילים עליי", rows: 4 },
          { key: "recommendationsRibbon", type: "image", label: "סרט „להמלצות מטיילים“" },
        ],
      },
      {
        key: "contact",
        type: "object",
        label: "פרטי התקשרות",
        fields: [
          { key: "mobileDisplay", type: "phone", label: "נייד", ...ltr },
          { key: "landlineDisplay", type: "phone", label: "טלפון בבית (אופציונלי)", help: "השאירו ריק כדי להסתיר מהאתר", ...ltr },
          { key: "whatsappHref", type: "url", label: "קישור וואטסאפ" },
          { key: "email", type: "email", label: "אימייל", ...ltr },
          { key: "youtubeHref", type: "url", label: "ערוץ היוטיוב" },
          { key: "location", type: "text", label: "מיקום" },
          { key: "mapsHref", type: "url", label: "קישור ל-Google Maps" },
        ],
      },
    ],
  },
  {
    id: "pages",
    label: "עמודים",
    description: "דף הבית, מי אני, הבית שלנו, המלצות מטיילים, כתבות וסרטים וצור קשר.",
    page: "/",
    fields: [
      {
        key: "home",
        type: "object",
        label: "דף הבית",
        fields: [
          { key: "slides", type: "gallery", label: "מצגת התמונות", captions: false },
          {
            key: "polaroids",
            type: "list",
            label: "תמונות הפולארויד",
            itemNoun: "פולארויד",
            itemLabel: "label",
            itemImage: "image",
            defaultItem: { image: { src: "", alt: "" }, href: "/", label: "" },
            fields: [
              { key: "image", type: "image", label: "תמונה" },
              { key: "label", type: "text", label: "כיתוב" },
              { key: "href", type: "url", label: "קישור", placeholder: "/tours/art-tours/", help: "כתובת העמוד שאליו התמונה מפנה.", ...ltr },
            ],
          },
          { key: "introTitle", type: "text", label: "כותרת הפתק" },
          { key: "locationLine", type: "text", label: "שורת המיקום" },
          { key: "introParagraphs", type: "paragraphs", label: "פסקאות הפתיחה" },
          { key: "mapImage", type: "image", label: "מפת ואדי עארה" },
          {
            key: "cta",
            type: "object",
            label: "כרטיס קריאה לפעולה",
            collapsed: true,
            fields: [
              { key: "heading", type: "text", label: "כותרת", default: DEFAULT_HOME_CTA.heading },
              { key: "body", type: "textarea", label: "טקסט", rows: 2, default: DEFAULT_HOME_CTA.body },
              { key: "buttonText", type: "text", label: "טקסט כפתור", default: DEFAULT_HOME_CTA.buttonText },
            ],
          },
        ],
      },
      {
        key: "about",
        type: "object",
        label: "מי אני",
        collapsed: true,
        fields: [
          { key: "title", type: "text", label: "כותרת" },
          { key: "lead", type: "textarea", label: "פסקת פתיחה" },
          { key: "paragraphs", type: "paragraphs", label: "פסקאות" },
          { key: "closing", type: "textarea", label: "משפט סיום" },
        ],
      },
      {
        key: "ourHome",
        type: "object",
        label: "הבית שלנו",
        collapsed: true,
        fields: [
          { key: "title", type: "text", label: "כותרת" },
          { key: "lead", type: "textarea", label: "פסקת פתיחה" },
          { key: "paragraphs", type: "paragraphs", label: "פסקאות" },
          {
            key: "links",
            type: "list",
            label: "קישורים",
            itemNoun: "קישור",
            itemLabel: "label",
            defaultItem: { label: "", href: "https://" },
            fields: [
              { key: "label", type: "text", label: "טקסט" },
              { key: "href", type: "url", label: "כתובת" },
            ],
          },
          { key: "photos", type: "gallery", label: "גלריית הבית" },
        ],
      },
      {
        key: "recommendations",
        type: "object",
        label: "המלצות מטיילים",
        collapsed: true,
        fields: [
          { key: "title", type: "text", label: "כותרת" },
          { key: "intro", type: "textarea", label: "פתיח" },
          {
            key: "photos",
            type: "gallery",
            label: "מכתבי ההמלצה",
            captions: false,
            help: "המכתבים ממוספרים לפי הסדר שלהם כאן.",
            maxDim: 2400,
          },
        ],
      },
      {
        key: "press",
        type: "object",
        label: "כתבות וסרטים",
        collapsed: true,
        fields: [
          { key: "title", type: "text", label: "כותרת" },
          {
            key: "articles",
            type: "list",
            label: "כתבות",
            itemNoun: "כתבה",
            itemLabel: "title",
            defaultItem: { title: "", outlet: "", date: "", href: "https://" },
            fields: [
              { key: "title", type: "text", label: "כותרת" },
              { key: "outlet", type: "text", label: "כלי תקשורת" },
              { key: "date", type: "text", label: "תאריך", placeholder: "17.10.2014", ...ltr },
              { key: "href", type: "url", label: "קישור לכתבה" },
            ],
          },
          {
            key: "videos",
            type: "list",
            label: "סרטים",
            itemNoun: "סרט",
            itemLabel: "label",
            itemImage: "thumbnail",
            defaultItem: { id: "", label: "", ytTitle: "", thumbnail: "" },
            fields: [
              { key: "id", type: "youtube", label: "סרטון YouTube", help: "קישור לסרטון או מזהה בן 11 תווים", required: true },
              { key: "label", type: "text", label: "תיאור" },
              { key: "ytTitle", type: "text", label: "שם הסרטון ביוטיוב" },
              {
                key: "thumbnail",
                type: "image",
                label: "תמונה ממוזערת",
                valueFormat: "src",
                help: "ריק: התמונה של YouTube",
              },
            ],
          },
        ],
      },
      {
        key: "contact",
        type: "object",
        label: "צור קשר",
        collapsed: true,
        fields: [
          { key: "eyebrow", type: "text", label: "כותרת קטנה", default: DEFAULT_CONTACT_PAGE.eyebrow },
          { key: "title", type: "text", label: "כותרת העמוד", default: DEFAULT_CONTACT_PAGE.title },
          { key: "intro", type: "textarea", label: "פסקת פתיחה", rows: 2, default: DEFAULT_CONTACT_PAGE.intro },
          { key: "formHeading", type: "text", label: "כותרת הטופס", default: DEFAULT_CONTACT_PAGE.formHeading },
          { key: "placeholder", type: "text", label: "טקסט עזר בתיבת ההודעה", default: DEFAULT_CONTACT_PAGE.placeholder },
          {
            key: "generalTopics",
            type: "list",
            label: "נושאים כלליים בטופס",
            itemNoun: "נושא",
            of: { type: "text", label: "נושא" },
            default: DEFAULT_CONTACT_PAGE.generalTopics,
          },
          {
            key: "jewelryTopics",
            type: "list",
            label: "נושאי תכשיטים בטופס",
            itemNoun: "נושא",
            of: { type: "text", label: "נושא" },
            default: DEFAULT_CONTACT_PAGE.jewelryTopics,
          },
        ],
      },
      {
        key: "house",
        type: "object",
        label: "הבית על הוואדי (/house/)",
        collapsed: true,
        fields: [
          { key: "heroPhoto", type: "image", label: "תמונת שער", default: DEFAULT_HOUSE_PAGE.heroPhoto },
          { key: "title", type: "text", label: "כותרת העמוד", default: DEFAULT_HOUSE_PAGE.title },
          { key: "visitTitle", type: "text", label: "כותרת אירוח בבית", default: DEFAULT_HOUSE_PAGE.visitTitle },
          { key: "visitBody", type: "textarea", label: "תיאור הביקור והאירוח", rows: 3, default: DEFAULT_HOUSE_PAGE.visitBody },
          {
            key: "chapters",
            type: "list",
            label: "פרקי הסיפור",
            help: "ריק = נגזר אוטומטית מפסקאות „הבית שלנו“.",
            itemNoun: "פרק",
            itemLabel: "title",
            defaultItem: { title: "", paragraphs: [] },
            fields: [
              { key: "title", type: "text", label: "כותרת הפרק", required: true },
              { key: "paragraphs", type: "paragraphs", label: "פסקאות" },
            ],
          },
          { key: "housePhotos", type: "gallery", label: "תמונות הבית", default: DEFAULT_HOUSE_PAGE.housePhotos },
          {
            key: "guestBookPhotos",
            type: "gallery",
            label: "מספר האורחים (מכתבים)",
            captions: false,
            default: DEFAULT_HOUSE_PAGE.guestBookPhotos,
          },
        ],
      },
      {
        key: "consulting",
        type: "object",
        label: "ייעוץ תיירות (/consulting/)",
        collapsed: true,
        fields: [
          { key: "badge", type: "text", label: "תגית עליונה (ריק להסתרה)", default: DEFAULT_CONSULTING_PAGE.badge },
          { key: "title", type: "text", label: "כותרת העמוד", default: DEFAULT_CONSULTING_PAGE.title },
          { key: "subtitle", type: "textarea", label: "תת־כותרת", rows: 2, default: DEFAULT_CONSULTING_PAGE.subtitle },
          { key: "intro", type: "textarea", label: "פסקת הסבר / הערה (ריק להסתרה)", rows: 3, default: DEFAULT_CONSULTING_PAGE.intro },
          {
            key: "backgroundParagraphs",
            type: "paragraphs",
            label: "פסקאות הרקע",
            help: "ריק = נלקח אוטומטית מפסקאות „מי אני“.",
          },
          {
            key: "services",
            type: "list",
            label: "שירותי ייעוץ",
            itemNoun: "שירות",
            itemLabel: "title",
            default: DEFAULT_CONSULTING_PAGE.services,
            defaultItem: { title: "", hint: "" },
            fields: [
              { key: "title", type: "text", label: "כותרת", required: true },
              { key: "hint", type: "textarea", label: "תיאור", rows: 2 },
            ],
          },
          {
            key: "projects",
            type: "list",
            label: "פרויקטים אזוריים",
            itemNoun: "פרויקט",
            itemLabel: "title",
            default: DEFAULT_CONSULTING_PAGE.projects,
            defaultItem: { title: "", note: "", text: "" },
            fields: [
              { key: "title", type: "text", label: "שם הפרויקט", required: true },
              { key: "note", type: "text", label: "שיוך / תת־כותרת" },
              { key: "text", type: "textarea", label: "תיאור (ריק = נלקח מ„מי אני“)", rows: 3 },
            ],
          },
          {
            key: "workshops",
            type: "list",
            label: "סדנאות לרשויות וקהילות",
            itemNoun: "סדנה",
            itemLabel: "title",
            default: DEFAULT_CONSULTING_PAGE.workshops,
            defaultItem: { title: "", hint: "" },
            fields: [
              { key: "title", type: "text", label: "כותרת", required: true },
              { key: "hint", type: "textarea", label: "תיאור", rows: 2 },
            ],
          },
          { key: "ctaTitle", type: "text", label: "כותרת קריאה לפעולה", default: DEFAULT_CONSULTING_PAGE.ctaTitle },
          { key: "ctaBody", type: "textarea", label: "טקסט קריאה לפעולה", rows: 2, default: DEFAULT_CONSULTING_PAGE.ctaBody },
        ],
      },
    ],
  },
  {
    id: "worlds",
    label: "ארבעת העולמות",
    description: "ארבע חתיכות הפאזל בדף הבית ובניווט הראשי.",
    page: "/",
    fields: [
      { key: "eyebrow", type: "text", label: "כותרת קטנה", default: DEFAULT_WORLDS.eyebrow },
      { key: "heading", type: "text", label: "כותרת מדור הפאזל", default: DEFAULT_WORLDS.heading },
      { key: "intro", type: "textarea", label: "פתיח למדור הפאזל", rows: 2, default: DEFAULT_WORLDS.intro },
      {
        key: "items",
        type: "list",
        label: "עולמות הפאזל",
        itemNoun: "עולם",
        itemLabel: "title",
        itemImage: "photo",
        uniqueKey: "id",
        default: DEFAULT_WORLDS.items,
        defaultItem: () => ({
          id: `world-${Date.now().toString(36)}`,
          number: "",
          title: "",
          subtitle: "",
          meta: "",
          href: "/",
          photo: { src: "", alt: "" },
          badge: "",
          cta: "",
        }),
        fields: [
          { key: "id", type: "text", label: "מזהה", required: true, ...ltr },
          { key: "number", type: "text", label: "מספר", placeholder: "01", ...ltr },
          { key: "title", type: "text", label: "שם העולם", required: true },
          { key: "subtitle", type: "text", label: "תיאור קצר" },
          { key: "meta", type: "text", label: "שורת מידע (ריק = ספירה אוטומטית)" },
          { key: "href", type: "url", label: "קישור", ...ltr },
          { key: "photo", type: "image", label: "תמונה" },
          { key: "badge", type: "text", label: "תגית (אופציונלי)" },
          { key: "cta", type: "text", label: "טקסט כפתור" },
        ],
      },
    ],
  },
  {
    id: "tours",
    label: "טיולים",
    description: "כל הטיולים, הטקסטים והתמונות. לכל טיול נוצר עמוד עצמאי באתר לפי המזהה שלו.",
    page: "/tours/nature-and-encounters/",
    fields: [
      {
        key: "items",
        type: "list",
        label: "טיולים",
        itemNoun: "טיול",
        itemLabel: "title",
        itemImage: "photos[0]",
        uniqueKey: "slug",
        defaultItem: () => ({
          slug: `new-tour-${Date.now().toString(36)}`,
          title: "טיול חדש",
          inSidebar: true,
          isWalkingLevel: false,
          walkingNote: "",
          featured: false,
          theme: "",
          categories: [],
          relatedSlugs: [],
          paragraphs: [],
          photos: [],
        }),
        fields: [
          {
            key: "slug",
            type: "text",
            label: "מזהה לכתובת",
            pattern: "^[a-z0-9][a-z0-9-]*$",
            placeholder: "art-tours",
            help: "אותיות אנגליות קטנות, ספרות ומקפים בלבד. משנים אותו רק בטיול חדש, כי קישורים קיימים מפנים אליו.",
            required: true,
            ...ltr,
          },
          { key: "title", type: "text", label: "שם הטיול", required: true },
          { key: "inSidebar", type: "boolean", label: "מופיע ברשימת „בטיולים שלי...“" },
          { key: "isWalkingLevel", type: "boolean", label: "דרגת הליכה (תחת טיולי טבע ומפגשים)" },
          { key: "walkingNote", type: "text", label: "הערת דרגת הליכה", help: "למשל: 3–6 ק״מ (מוצג לדרגות הליכה)" },
          { key: "featured", type: "boolean", label: "טיול מומלץ / מבוקש" },
          { key: "theme", type: "text", label: "תגית נושא", help: "כותרת קצרה לתחום הטיול" },
          {
            key: "categories",
            type: "list",
            label: "קטגוריות סינון",
            itemNoun: "קטגוריה",
            of: { type: "text", label: "קטגוריה" },
            help: "תגיות לסינון הטיול (למשל: טבע, תרבות, אומנות, נשים, סדנה, קבוצות)",
          },
          {
            key: "relatedSlugs",
            type: "list",
            label: "טיולים קשורים (מזהים)",
            itemNoun: "מזהה",
            of: { type: "text", label: "מזהה טיול", ...ltr },
            help: "מזהי טיולים שיופיעו תחת „אולי יעניין אתכם גם“ (ריק = ברירת מחדל)",
          },
          {
            key: "paragraphs",
            type: "paragraphs",
            label: "טקסט",
            help: "שורה שמתחילה בכוכבית (*) הופכת לפריט ברשימה. שורה קצרה שמסתיימת בנקודתיים היא כותרת משנה.",
          },
          { key: "photos", type: "gallery", label: "תמונות מהטיול" },
        ],
      },
    ],
  },
  {
    id: "jewelry",
    label: "תכשיטים",
    description: "גלריית התכשיטים: הסבר ההזמנה, הקטגוריות, הטבעות, העגילים והתליונים.",
    page: "/jewelry/",
    fields: [
      { key: "title", type: "text", label: "כותרת" },
      { key: "intro", type: "textarea", label: "פתיח" },
      { key: "steps", type: "paragraphs", label: "שלבי ההזמנה" },
      {
        key: "shippingNote",
        type: "text",
        label: "הערת משלוח",
        placeholder: 'למשלוח בדואר יש להוסיף 15 ש"ח למחירו של התכשיט.',
        help: "מופיעה בראש גלריות התכשיטים. אם ריק, מוצגת הערת ברירת המחדל מתוך שלבי ההזמנה.",
      },
      {
        key: "categories",
        type: "list",
        label: "קטגוריות",
        itemNoun: "קטגוריה",
        itemLabel: "title",
        itemImage: "cover",
        uniqueKey: "slug",
        defaultItem: () => ({
          slug: `cat-${Date.now().toString(36)}`,
          title: "",
          subtitle: "",
          href: "/contact/",
          cover: { src: "", alt: "" },
          count: 0,
        }),
        fields: [
          {
            key: "slug",
            type: "text",
            label: "מזהה",
            pattern: "^[a-z0-9][a-z0-9-]*$",
            placeholder: "rings",
            help: "אותיות אנגליות קטנות, ספרות ומקפים בלבד (למשל rings, earrings, pendants).",
            required: true,
            ...ltr,
          },
          { key: "title", type: "text", label: "שם", required: true },
          { key: "subtitle", type: "text", label: "תיאור" },
          { key: "href", type: "url", label: "קישור", ...ltr },
          { key: "cover", type: "image", label: "תמונת שער" },
          { key: "customOrderOnly", type: "boolean", label: "בסטודיו ובהזמנה אישית בלבד" },
        ],
      },
      jewelryGallery("rings", "טבעות"),
      jewelryGallery("earrings", "עגילים"),
      jewelryGallery("pendants", "תליונים", {
        title: "תליונים",
        subtitle: "תליונים בעבודת יד, בסטודיו בקציר ובהזמנה אישית",
      }),
    ],
  },
];

export const collections: CollectionSchema[] = [
  {
    name: "inquiries",
    label: "פניות",
    statusField: "status",
    statuses: ["new", "replied", "archived"],
    nameField: "name",
    emailField: "email",
    phoneField: "phone",
    messageField: "message",
    replySubject: "תשובה לפנייתך — טל רז, תכשיט של טיול",
    fields: [
      { key: "topic", label: "נושא" },
      { key: "groupSize", label: "מספר משתתפים" },
      { key: "preferredDate", label: "תאריך מועדף", format: "date" },
      { key: "email", label: "אימייל", format: "email" },
      { key: "phone", label: "טלפון", format: "phone" },
      { key: "message", label: "הודעה", format: "multiline" },
      { key: "page", label: "נשלח מהעמוד" },
    ],
  },
];

const emptyStore = createEmptyStore(sections, { locales: ["he"] });

/** Schema-derived defaults: keeps live SiteDO authoritative while giving newly added fields safe fallbacks. */
export const defaults: CmsContent = {
  site: emptyStore.site as Site,
  pages: emptyStore.pages as Pages,
  tours: emptyStore.tours as { items: Tour[] },
  jewelry: emptyStore.jewelry as Jewelry,
  worlds: emptyStore.worlds as WorldsSection,
};

/** True when built as a PR preview or running on an isolated kitshn PR preview hostname. */
export function isPreviewMode(): boolean {
  if (import.meta.env.PUBLIC_CMS_PREVIEW === "1") return true;
  if (typeof location !== "undefined" && /(?:^|-)pr-\d+(?:-|\.)/.test(location.hostname)) return true;
  return false;
}

const trustedPreviewOrigins: readonly string[] = import.meta.env.DEV
  ? [
      "https://tal-raz.com",
      "https://tal-raz.yarden-zamir.com",
      "http://127.0.0.1:4321",
      "http://localhost:4321",
    ]
  : ["https://tal-raz.com", "https://tal-raz.yarden-zamir.com"];

/** The configuration shared by every page and the Studio. `onHydrate` and the renderers are added in the browser. */
export const cmsConfig = {
  siteName: "טל רז — תכשיט של טיול",
  locale: "he",
  dir: "rtl",
  locales: ["he"],
  defaults,
  sections,
  collections,
  authoritative: true,
  storage: { kind: "collection", collection: "cms" },
  drafts: {
    collection: "cms_drafts",
    submissionsCollection: "cms_submissions",
    param: "draft",
    schemaVersion: 1,
  },
  trustedPreviewOrigins,
  previewPages: [
    { label: "דף הבית", path: "/" },
    { label: "טיולים", path: "/tours/" },
    { label: "הבית על הוואדי", path: "/house/" },
    { label: "ייעוץ תיירות", path: "/consulting/" },
    { label: "צורפות", path: "/jewelry/" },
    { label: "מי אני", path: "/about/" },
    { label: "המלצות", path: "/recommendations/" },
    { label: "כתבות וסרטים", path: "/press/" },
    { label: "צור קשר", path: "/contact/" },
  ],
  /** Always points preview hosts (including *.yarden-zamir.com PR previews) back to the live production Studio. */
  productionAdminUrl: "https://tal-raz.com/admin/",
  previewMode: isPreviewMode(),
  live: false,
  adminPath: "/admin/",
  siteUrl: "/",
  phoneCountryCode: "972",
} as const;
