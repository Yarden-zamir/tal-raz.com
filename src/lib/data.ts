import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fetchLiveCmsContent } from "kitshn-cms/fetch";
import { mergeStore, type CmsManifest } from "kitshn-cms/hydrate";
import { defaults, sections, type CmsContent } from "./cmsConfig";
import {
  NATURE_SLUG,
  popularToursOf,
  relatedToursOf,
  themedToursOf,
  walkingLevelsOf,
  whatsappLink,
  type Jewelry,
  type Pages,
  type Site,
  type Tour,
  type WorldsSection,
} from "./content";

export * from "./content";

const DEFAULT_CMS_ORIGIN = "https://tal-raz.com";
const FALLBACK_CMS_ORIGIN = "https://tal-raz.yarden-zamir.com";
const CACHE_FILE = resolve(process.cwd(), ".cms-cache.json");

const isPreview = process.env.CMS_PREVIEW === "1" || process.env.GITHUB_EVENT_NAME === "pull_request";

interface LoadedContent {
  readonly site: Site;
  readonly pages: Pages;
  readonly tours: Tour[];
  readonly jewelry: Jewelry;
  readonly worlds: WorldsSection;
  /**
   * The manifest pages may embed as `<meta name="kcms-built-manifest">`. Non-null only for a complete live build
   * without a draft; offline, fixture, partial and draft builds keep it null so the browser always hydrates.
   */
  readonly builtManifest: CmsManifest | null;
  readonly manifestRevision: string | null;
}

function asToursArray(raw: unknown): Tour[] {
  if (Array.isArray(raw)) return raw as Tour[];
  if (raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items)) {
    return (raw as { items: Tour[] }).items;
  }
  return [];
}

function parseFixturePayload(raw: unknown, sourceLabel: string): LoadedContent {
  if (!raw || typeof raw !== "object") {
    throw new Error(`Invalid CMS content in ${sourceLabel}: expected a JSON object.`);
  }
  const obj = raw as Record<string, unknown>;
  const container =
    obj.cms && typeof obj.cms === "object" && !Array.isArray(obj.cms)
      ? (obj.cms as Record<string, unknown>)
      : obj.content && typeof obj.content === "object" && !Array.isArray(obj.content)
        ? (obj.content as Record<string, unknown>)
        : obj;

  const merged = mergeStore(defaults as unknown as Record<string, unknown>, container) as unknown as CmsContent;
  const siteData = merged.site;
  const pagesData = merged.pages;
  const toursData = asToursArray(container.tours ?? merged.tours);
  const jewelryData = merged.jewelry;

  if (!siteData?.brand?.name || !pagesData?.home || toursData.length === 0 || !jewelryData?.categories) {
    throw new Error(
      `CMS content from ${sourceLabel} is incomplete (expected site, pages, non-empty tours, and jewelry).`,
    );
  }

  const manifestRevision = typeof obj.manifestRevision === "string" ? obj.manifestRevision : null;
  // Offline and fixture content may lag live SiteDO, so never let the browser skip hydration against it.
  return {
    site: siteData,
    pages: pagesData,
    tours: toursData,
    jewelry: jewelryData,
    worlds: merged.worlds ?? defaults.worlds,
    builtManifest: null,
    manifestRevision,
  };
}

function hasRequiredSections(content: Record<string, unknown>): boolean {
  const s = content.site as Partial<Site> | undefined;
  const p = content.pages as Partial<Pages> | undefined;
  const t = asToursArray(content.tours);
  const j = content.jewelry as Partial<Jewelry> | undefined;
  return Boolean(s?.brand?.name && p?.home && t.length > 0 && j?.categories);
}

async function loadBuildContent(): Promise<LoadedContent> {
  const fixturePath = process.env.CMS_FIXTURE_FILE?.trim();
  if (fixturePath) {
    const abs = resolve(process.cwd(), fixturePath);
    const parsed: unknown = JSON.parse(readFileSync(abs, "utf8"));
    return parseFixturePayload(parsed, abs);
  }

  if (process.env.CMS_OFFLINE === "1") {
    let text: string;
    try {
      text = readFileSync(CACHE_FILE, "utf8");
    } catch {
      throw new Error(
        `CMS_OFFLINE=1 is set, but ${CACHE_FILE} was not found. Run "npm run cms -- pull-cache" while online first.`,
      );
    }
    return parseFixturePayload(JSON.parse(text), CACHE_FILE);
  }

  const explicitOrigin = process.env.CMS_ORIGIN?.trim() || "";
  const draftId = process.env.CMS_DRAFT_ID?.trim() || null;
  const candidates = explicitOrigin ? [explicitOrigin] : [DEFAULT_CMS_ORIGIN, FALLBACK_CMS_ORIGIN];
  const failures: string[] = [];

  for (const origin of candidates) {
    try {
      const res = await fetchLiveCmsContent({
        siteOrigin: origin,
        collection: "cms",
        draftsCollection: "cms_drafts",
        draftId,
        rewriteUploadsOrigin: isPreview ? origin : null,
        sections,
      });

      if (res.manifestRevision === null || !hasRequiredSections(res.content)) {
        failures.push(`${origin}: manifest missing or incomplete sections`);
        continue;
      }

      if (!explicitOrigin && origin !== DEFAULT_CMS_ORIGIN) {
        console.warn(
          `[tal-raz] ${DEFAULT_CMS_ORIGIN} did not return a kitshn CMS manifest; loaded live content from ${origin}.`,
        );
      }

      const content = res.content as unknown as CmsContent;
      return {
        site: content.site,
        pages: content.pages,
        tours: asToursArray(content.tours),
        jewelry: content.jewelry,
        worlds: content.worlds ?? defaults.worlds,
        builtManifest: res.complete ? res.builtManifest : null,
        manifestRevision: res.manifestRevision,
      };
    } catch (error) {
      failures.push(`${origin}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  throw new Error(
    `Failed to fetch live authoritative CMS content (${failures.join("; ")}). ` +
      `Set CMS_ORIGIN, pass CMS_FIXTURE_FILE=<path>, or run "npm run cms -- pull-cache" with CMS_OFFLINE=1.`,
  );
}

const loaded = await loadBuildContent();

export const cmsBuildMeta: {
  readonly manifestRevision: string | null;
  /** See `LoadedContent.builtManifest`; layouts emit it only when `!isPreview`. */
  readonly builtManifest: CmsManifest | null;
  readonly isPreview: boolean;
} = {
  manifestRevision: loaded.manifestRevision,
  builtManifest: loaded.builtManifest,
  isPreview,
};

/** Authoritative content fetched from SiteDO at build time. Published/draft edits hydrate in the browser. */
export const site: Site = loaded.site;
export const pages: Pages = loaded.pages;
export const tours: Tour[] = loaded.tours;
export const jewelry: Jewelry = loaded.jewelry;
export const worldsSection: WorldsSection = loaded.worlds;

export const sidebarTours = tours.filter((tour) => tour.inSidebar);
export const natureTour: Tour | undefined = tours.find((tour) => tour.slug === NATURE_SLUG);
export const walkingLevels: Tour[] = walkingLevelsOf(tours);
export const themedTours: Tour[] = themedToursOf(tours);
export const popularTours: Tour[] = popularToursOf(tours);

export function relatedTours(slug: string): Tour[] {
  return relatedToursOf(tours, slug);
}

/** A WhatsApp chat with Tal that starts with `text`. */
export function whatsappHref(text?: string): string {
  return whatsappLink(site.contact.whatsappHref, text);
}

/** `href` and the `data-wa-text` the browser uses to rebuild the link when the WhatsApp number is edited. */
export function whatsappProps(text: string): { href: string; "data-wa-text": string } {
  return { href: whatsappHref(text), "data-wa-text": text };
}
