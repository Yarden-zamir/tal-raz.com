/**
 * Re-renders the parts of a page that `data-cms-*` attributes cannot express, from published or previewed CMS
 * content. Each list clones the markup of its `<template data-tpl>` (rendered by the same Astro component as the
 * built items) and fills the `data-slot` elements, so an edited page keeps the built page's look.
 */
import { resolveRef, sanitizeUrl, type HydrateContext, type OnHydrateContext } from "kitshn-cms/hydrate";
import { parseYouTubeId, youTubeThumbnailUrl, type YouTubeFacadesHandle } from "kitshn-cms/widgets";
import { initHeroAutoplay } from "./heroAutoplay";
import { reapplyTourFilters } from "./redesignUi";
import {
  NATURE_SLUG,
  NEW_TOUR_SLUG,
  categoryCount,
  consultingBackgroundOf,
  consultingProjectsOf,
  contactHref,
  galleryTilts,
  houseChaptersOf,
  jewelryOrder,
  jewelryShippingNote,
  phoneToTelHref,
  photoAlt,
  photoCountLabel,
  popularToursOf,
  proseBlocks,
  proseClass,
  safeHref,
  safeSrc,
  stepIcons,
  tiltOf,
  tourHref,
  walkingLevelsOf,
  walkingNoteOf,
  whatsappLink,
  type ConsultingItem,
  type ConsultingProject,
  type ImageAsset,
  type Jewelry,
  type JewelryCategory,
  type NavItem,
  type Polaroid,
  type PressArticle,
  type PressVideo,
  type Tour,
  type WorldItem,
} from "../lib/content";
import {
  buildTourCard,
  featuredPuzzleTours,
  tourCoverFrom,
  tourTagline,
  tourTheme,
  type TourCard,
} from "../puzzle/tourMeta";
import type { CmsContent } from "../lib/cmsConfig";

type Store = Partial<CmsContent>;

// ---------------------------------------------------------------------------------------------------------------
// Templates

const templates = new WeakMap<Element, HTMLTemplateElement[]>();

/**
 * Remembers every `<template data-tpl>` by its parent before the first render: a `data-cms-paragraphs` pass may
 * replace the parent's children before its renderer runs.
 */
export function collectTemplates(root: ParentNode = document): void {
  for (const tpl of root.querySelectorAll<HTMLTemplateElement>("template[data-tpl]")) {
    const host = tpl.parentElement;
    if (!host) continue;
    const list = templates.get(host) ?? [];
    if (!list.includes(tpl)) list.push(tpl);
    templates.set(host, list);
  }
}

function clone(host: Element, key?: string): HTMLElement | null {
  const list = templates.get(host) ?? [];
  const tpl = (key ? list.find((t) => t.dataset.tpl === key) : undefined) ?? list[0];
  const node = tpl?.content.firstElementChild?.cloneNode(true);
  return node instanceof HTMLElement ? node : null;
}

/** Replaces the rendered items of host, keeping its templates. */
function replaceItems(host: Element, nodes: Node[]): void {
  host.replaceChildren(...nodes, ...(templates.get(host) ?? []));
}

function slot<T extends Element = HTMLElement>(node: Element, name: string): T | null {
  const selector = `[data-slot="${name}"]`;
  return (node.matches(selector) ? node : node.querySelector(selector)) as T | null;
}

function setText(node: Element, name: string, text: string): void {
  const el = slot(node, name);
  if (el) el.textContent = text;
}

function setHref(node: Element, name: string, href: string | undefined, fallback = "#"): void {
  const el = slot(node, name);
  if (!el) return;
  const safe = sanitizeUrl(href, { allowMailTel: true });
  if (safe) el.setAttribute("href", safe);
  else if (fallback) el.setAttribute("href", fallback);
  else el.removeAttribute("href");
}

function setHidden(node: Element, name: string, hidden: boolean): void {
  const el = slot(node, name);
  if (el) el.hidden = hidden;
}

function setImage(img: Element | null, photo: ImageAsset | string | undefined, alt?: string): void {
  if (!img) return;
  const value = typeof photo === "string" ? { src: photo } : photo;
  const src = safeSrc(value?.src);
  if (src) img.setAttribute("src", src);
  else img.removeAttribute("src");
  img.setAttribute("alt", alt ?? value?.alt ?? "");
  for (const dim of ["width", "height"] as const) {
    const n = value?.[dim];
    if (typeof n === "number" && n > 0) img.setAttribute(dim, String(n));
    else img.removeAttribute(dim);
  }
}

/** Switches an element between the classes in its `data-class-current` and `data-class-idle`. */
function setCurrent(el: HTMLElement | null, current: boolean): void {
  if (!el) return;
  const split = (value: string | undefined) => (value ?? "").split(/\s+/).filter(Boolean);
  const on = split(current ? el.dataset.classCurrent : el.dataset.classIdle);
  const off = split(current ? el.dataset.classIdle : el.dataset.classCurrent);
  el.classList.remove(...off);
  el.classList.add(...on);
}

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const photosOf = (value: unknown) =>
  list<ImageAsset>(value).filter((p) => p && typeof p.src === "string" && Boolean(safeSrc(p.src)));
const whatsappBase = (store: Store) => store.site?.contact?.whatsappHref ?? "";

// ---------------------------------------------------------------------------------------------------------------
// Galleries

function renderHeroAutoplay(el: HTMLElement, photos: ImageAsset[], store: Store): void {
  const backdrop = store.site?.brand?.backdrop;
  const slides =
    photos.length > 0 ? photos : backdrop && typeof backdrop.src === "string" && safeSrc(backdrop.src) ? [backdrop] : [];
  const nodes = slides.map((photo, i) => {
    const figure = clone(el);
    if (!figure) return null;
    figure.classList.toggle("is-active", i === 0);
    const img = figure.querySelector("img");
    if (img) {
      // Hidden slides keep their URL in data-src (the slideshow promotes it on advance), so a re-render never fetches them.
      if (i === 0) {
        img.removeAttribute("data-src");
        img.setAttribute("loading", "eager");
        img.setAttribute("fetchpriority", "high");
        img.setAttribute("decoding", "sync");
        setImage(img, photo);
      } else {
        img.setAttribute("loading", "lazy");
        img.removeAttribute("fetchpriority");
        img.setAttribute("decoding", "async");
        setImage(img, { ...photo, src: "" });
        const src = safeSrc(photo.src);
        if (src) img.setAttribute("data-src", src);
        else img.removeAttribute("data-src");
      }
    }
    return figure;
  });
  replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  const host = el.closest<HTMLElement>("[data-hero-autoplay]");
  if (host) initHeroAutoplay(host);
}

function renderPhotos(el: HTMLElement, photos: ImageAsset[], store: Store): void {
  if (photos.length === 0 && el.hasAttribute("data-keep-fallback")) return;
  const variant = el.dataset.gallery;
  const context = el.dataset.context ?? "";
  const pieceName = el.dataset.piece ?? "תכשיט";
  const noTilt = el.hasAttribute("data-no-tilt");
  const isGuestBook = el.dataset.group === "house-guestbook";
  const nodes = photos.map((photo, i) => {
    const item = clone(el);
    if (!item) return null;
    const link = slot(item, "link");
    const safePhotoSrc = safeSrc(photo.src);
    if (safePhotoSrc) link?.setAttribute("href", safePhotoSrc);
    else link?.removeAttribute("href");
    if (variant === "jewelry") {
      const piece = jewelryOrder(pieceName, photo.caption, whatsappBase(store));
      link?.setAttribute("data-caption", piece.name);
      setImage(slot(item, "img"), photo, piece.alt);
      setText(item, "badge", piece.label);
      setHidden(item, "badge", !piece.label);
      setHref(item, "order", piece.order);
      const chat = slot<HTMLAnchorElement>(item, "chat");
      if (chat) {
        chat.setAttribute("href", safeHref(piece.chat));
        chat.dataset.waText = piece.chatText;
        chat.setAttribute("aria-label", `וואטסאפ על ${piece.name}`);
      }
      return item;
    }
    if (!noTilt) {
      item.classList.remove(...galleryTilts);
      item.classList.add(tiltOf(i));
    }
    if (variant === "letter") {
      link?.setAttribute("data-caption", isGuestBook ? `מספר האורחים — מכתב ${i + 1}` : `מכתב המלצה ${i + 1}`);
      link?.setAttribute("data-serial", String(i + 1));
      setImage(slot(item, "img"), photo, isGuestBook ? `מכתב מאורחי הבית, מס׳ ${i + 1}` : `מכתב המלצה ממטיילים, מס׳ ${i + 1}`);
      setText(item, "n", `מכתב ${i + 1}`);
      return item;
    }
    const alt = photoAlt(photo, context, i);
    link?.setAttribute("data-caption", photo.caption || alt);
    setImage(slot(item, "img"), photo, alt);
    return item;
  });
  replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
}

/** `config.renderGallery`: autoplay hero and photo/letter/jewelry grids. */
export function renderGallery(el: Element, items: unknown[], ctx: HydrateContext): void | boolean {
  if (!(el instanceof HTMLElement)) return false;
  const photos = photosOf(items);
  const variant = el.dataset.gallery;
  if (variant === "hero-autoplay") renderHeroAutoplay(el, photos, ctx.store as Store);
  else if (variant === "photo" || variant === "letter" || variant === "jewelry") renderPhotos(el, photos, ctx.store);
  else return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// Lists (`data-cms-list` + `data-cms-renderer`)

let youtube: YouTubeFacadesHandle | null = null;
export function setYouTubeFacades(handle: YouTubeFacadesHandle): void {
  youtube = handle;
}

function renderProse(el: Element, value: unknown): void {
  const doc = el.ownerDocument;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const lead = el.hasAttribute("data-lead");
  const nodes = proseBlocks(list<string>(value).map(String), el.hasAttribute("data-routes")).map((block) => {
    if (block.kind === "list") {
      const ul = make("ul", proseClass.list);
      for (const text of block.items) {
        const li = make("li", proseClass.listItem);
        const bullet = make("span", proseClass.bullet);
        bullet.setAttribute("aria-hidden", "true");
        li.append(bullet, make("span", undefined, text));
        ul.append(li);
      }
      return ul;
    }
    if (block.kind === "label") return make("p", proseClass.label, block.text);
    if (block.kind === "route") {
      const p = make("p", proseClass.route);
      p.append(make("strong", proseClass.routeName, block.name), block.text);
      return p;
    }
    return make("p", lead && block.first ? proseClass.lead : undefined, block.text);
  });
  el.replaceChildren(...nodes);
}

function renderVProse(el: Element, value: unknown): void {
  const doc = el.ownerDocument;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const lead = el.hasAttribute("data-lead");
  const nodes = proseBlocks(list<string>(value).map(String), el.hasAttribute("data-routes")).map((block) => {
    if (block.kind === "list") {
      const ul = make("ul", "vp-list");
      for (const text of block.items) ul.append(make("li", undefined, text));
      return ul;
    }
    if (block.kind === "label") return make("p", "vp-label", block.text);
    if (block.kind === "route") {
      const p = make("p", "vp-route");
      p.append(make("strong", undefined, block.name), block.text);
      return p;
    }
    return make("p", lead && block.first ? "vp-lead" : undefined, block.text);
  });
  el.replaceChildren(...nodes);
}

function fillTourCardNode(node: HTMLElement, card: TourCard, preferTagline: boolean): void {
  setHref(node, "link", tourHref(card.tour.slug));
  setImage(slot(node, "img"), card.cover, card.coverAlt);
  setText(node, "count", card.borrowed ? "צילום מהאזור" : `${card.photoCount} תמונות`);
  setText(node, "theme", card.theme);
  const titleEl = slot(node, "title");
  if (titleEl) {
    titleEl.textContent = card.tour.title;
    titleEl.setAttribute("data-tour-title", card.tour.slug);
  }
  setText(node, "excerpt", preferTagline ? card.tagline || card.excerpt : card.excerpt);
}

function renderSiteNav(el: Element, value: unknown): void {
  const currentPath = (el instanceof HTMLElement ? el.dataset.currentPath : undefined) || location.pathname;
  const isActive = (href: string) => (href === "/" ? currentPath === "/" : currentPath.startsWith(href));
  const nodes = list<NavItem>(value)
    .filter((item) => item?.label && item.href)
    .map((item) => {
      const node = clone(el);
      if (!node) return null;
      const link = slot(node, "link");
      const safe = safeHref(item.href);
      const active = safe !== "#" && isActive(safe);
      link?.setAttribute("href", safe);
      if (active) link?.setAttribute("aria-current", "page");
      else link?.removeAttribute("aria-current");
      setCurrent(link, active);
      setText(node, "label", item.label);
      return node;
    });
  replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
}

function renderTourMenu(el: Element, value: unknown): void {
  const active = el instanceof HTMLElement ? el.dataset.activeTour : undefined;
  const nodes = list<Tour>(value)
    .filter((tour) => tour?.inSidebar && tour.slug)
    .map((tour) => {
      const item = clone(el);
      if (!item) return null;
      const link = slot(item, "link");
      const current = tour.slug === active;
      link?.setAttribute("href", safeHref(tourHref(tour.slug), "/"));
      if (current) link?.setAttribute("aria-current", "page");
      else link?.removeAttribute("aria-current");
      setCurrent(link, current);
      setCurrent(slot(item, "dot"), current);
      setText(item, "title", tour.title);
      return item;
    });
  replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
}

export const renderers: Record<string, (el: Element, value: unknown, ctx: HydrateContext) => void> = {
  /** Primary navigation links (legacy BaseLayout compatibility). */
  siteNav(el, value) {
    renderSiteNav(el, value);
  },

  /** The tour menus of the sidebar and the mobile drawer. */
  tourMenu(el, value) {
    renderTourMenu(el, value);
  },

  /** Home page 4 featured tour cards. */
  puzzleHomeTours(el, value, ctx) {
    const store = ctx.store as Store;
    const cards = featuredPuzzleTours(list<Tour>(value), photosOf(store.pages?.home?.slides), store.site?.brand?.backdrop);
    const nodes = cards.map((card) => {
      const node = clone(el);
      if (!node) return null;
      fillTourCardNode(node, card, true);
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** All tours grid on /tours/ (with lead hero card + topic filter metadata). */
  puzzleAllTours(el, value, ctx) {
    const store = ctx.store as Store;
    const allTours = list<Tour>(value);
    const slides = photosOf(store.pages?.home?.slides);
    const backdrop = store.site?.brand?.backdrop;
    const main = allTours.filter((t) => t?.inSidebar && t.slug);
    const cards = main.map((tour) => buildTourCard(tour, allTours, slides, backdrop));
    const leadSlug = (cards.find((c) => c.tour.slug === NATURE_SLUG) ?? cards[0])?.tour.slug;
    const nodes = cards.map((card) => {
      const isLead = card.tour.slug === leadSlug;
      const node = clone(el, isLead ? "lead" : "card");
      if (!node) return null;
      node.dataset.categories = card.categories.join(" ");
      fillTourCardNode(node, card, isLead);
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
    reapplyTourFilters();
  },

  /** Walking level cards on /tours/. */
  editorialWalking(el, value, ctx) {
    const store = ctx.store as Store;
    const allTours = list<Tour>(value);
    const levels = walkingLevelsOf(allTours);
    const slides = photosOf(store.pages?.home?.slides);
    const backdrop = store.site?.brand?.backdrop;
    const doc = el.ownerDocument;
    const nodes = levels.map((tour, i) => {
      const node = clone(el);
      if (!node) return null;
      const card = buildTourCard(tour, allTours, slides, backdrop, 110);
      setHref(node, "link", tourHref(tour.slug));
      setImage(slot(node, "img"), card.cover, "");
      const dots = slot(node, "dots");
      if (dots) {
        dots.setAttribute("aria-label", `דרגה ${i + 1} מתוך ${levels.length}`);
        dots.replaceChildren(
          ...levels.map((_, dot) => {
            const span = doc.createElement("span");
            span.className = `h-1.5 w-5 rounded-full ${dot <= i ? "bg-l-leaf" : "bg-l-leaf/20"}`;
            return span;
          }),
        );
      }
      setText(node, "title", tour.title);
      setText(node, "theme", card.theme);
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Home jewelry showcase strip (combines rings, earrings, and any pendant photos). */
  jewelryShowcase(el, value, ctx) {
    const store = ctx.store as Store;
    const j = (value && typeof value === "object" ? value : store.jewelry) as Partial<Jewelry> | undefined;
    if (!j) return;
    const all: { photo: ImageAsset; kindLabel: string; pieceName: string }[] = [
      ...photosOf(j.rings?.photos).map((photo) => ({ photo, kindLabel: "טבעת", pieceName: "טבעת" })),
      ...photosOf(j.earrings?.photos).map((photo) => ({ photo, kindLabel: "עגילים", pieceName: "עגילים" })),
      ...photosOf(j.pendants?.photos).map((photo) => ({ photo, kindLabel: "תליון", pieceName: "תליון" })),
    ];
    const limit = el instanceof HTMLElement && el.dataset.limit ? Number(el.dataset.limit) : 0;
    const subset = limit > 0 ? all.slice(0, limit) : all;
    const waBase = whatsappBase(store);
    const nodes = subset.map(({ photo, kindLabel, pieceName }) => {
      const item = clone(el);
      if (!item) return null;
      const piece = jewelryOrder(pieceName, photo.caption, waBase);
      const link = slot(item, "link");
      const safePhotoSrc = safeSrc(photo.src);
      if (safePhotoSrc) link?.setAttribute("href", safePhotoSrc);
      else link?.removeAttribute("href");
      link?.setAttribute("data-caption", piece.name);
      setImage(slot(item, "img"), photo, piece.alt);
      setText(item, "badge", piece.label);
      setHidden(item, "badge", !piece.label);
      setText(item, "kind", kindLabel);
      const chat = slot<HTMLAnchorElement>(item, "chat");
      if (chat) {
        chat.setAttribute("href", safeHref(piece.chat));
        chat.dataset.waText = piece.chatText;
        chat.setAttribute("aria-label", `וואטסאפ על ${piece.name}`);
      }
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Opening two paragraphs of /house/ from `pages:ourHome.paragraphs`. */
  houseIntro(el, value) {
    const ps = list<string>(value).map((s) => String(s ?? "").trim()).filter(Boolean);
    const doc = el.ownerDocument;
    const nodes: HTMLElement[] = [];
    if (ps[0]) {
      const p0 = doc.createElement("p");
      p0.className = "l-display text-[1.7rem] leading-snug text-l-accent sm:text-[2rem]";
      p0.textContent = ps[0];
      nodes.push(p0);
    }
    if (ps[1]) {
      const p1 = doc.createElement("p");
      p1.className = "mt-3 text-lg leading-[1.85] text-l-ink/85";
      p1.textContent = ps[1];
      nodes.push(p1);
    }
    el.replaceChildren(...nodes);
  },

  /** Story chapters on /house/ from `pages:house.chapters` (falling back to `pages:ourHome.paragraphs`). */
  houseChapters(el, _value, ctx) {
    const store = ctx.store as Store;
    const chapters = houseChaptersOf(store.pages?.house, store.pages?.ourHome?.paragraphs);
    const doc = el.ownerDocument;
    const nodes = chapters.map((chapter, i) => {
      const node = clone(el);
      if (!node) return null;
      setText(node, "n", String(i + 1).padStart(2, "0"));
      setText(node, "title", chapter.title ?? "");
      const body = slot(node, "body");
      if (body) {
        body.replaceChildren(
          ...list<string>(chapter.paragraphs)
            .map((t) => String(t ?? "").trim())
            .filter(Boolean)
            .map((text) => {
              const p = doc.createElement("p");
              p.textContent = text;
              return p;
            }),
        );
      }
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Background paragraphs on /consulting/ (falling back to `pages:about.paragraphs`). */
  consultingBackground(el, _value, ctx) {
    const store = ctx.store as Store;
    const paragraphs = consultingBackgroundOf(store.pages?.consulting, store.pages?.about?.paragraphs);
    const doc = el.ownerDocument;
    el.replaceChildren(
      ...paragraphs.map((text) => {
        const p = doc.createElement("p");
        p.textContent = text;
        return p;
      }),
    );
  },

  /** Services cards on /consulting/. */
  consultingServices(el, value) {
    const items = list<ConsultingItem>(value).filter((item) => item?.title || item?.hint);
    const nodes = items.map((service, i) => {
      const node = clone(el);
      if (!node) return null;
      setText(node, "n", String(i + 1).padStart(2, "0"));
      setText(node, "title", service.title ?? "");
      setText(node, "hint", service.hint ?? "");
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Projects list on /consulting/ (falling back to `pages:about.paragraphs[3..5]` when text is empty). */
  consultingProjects(el, value, ctx) {
    const store = ctx.store as Store;
    const projects = consultingProjectsOf(list<ConsultingProject>(value), store.pages?.about?.paragraphs);
    const nodes = projects.map((project) => {
      const node = clone(el);
      if (!node) return null;
      setText(node, "title", project.title);
      setText(node, "note", project.note);
      setText(node, "text", project.text);
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Workshops cards on /consulting/. */
  consultingWorkshops(el, value) {
    const items = list<ConsultingItem>(value).filter((item) => item?.title || item?.hint);
    const nodes = items.map((workshop) => {
      const node = clone(el);
      if (!node) return null;
      setText(node, "title", workshop.title ?? "");
      setText(node, "hint", workshop.hint ?? "");
      return node;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Popular/featured tours shortcut chips. */
  popularTours(el, value) {
    const nodes = popularToursOf(list<Tour>(value)).map((tour) => {
      const item = clone(el);
      if (!item) return null;
      setHref(item, "link", tourHref(tour.slug));
      setText(item, "title", tour.title);
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  polaroids(el, value) {
    const nodes = list<Polaroid>(value).map((polaroid) => {
      const item = clone(el);
      if (!item) return null;
      setHref(item, "link", polaroid.href || "/");
      setImage(slot(item, "img"), polaroid.image);
      setText(item, "label", polaroid.label ?? "");
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  links(el, value) {
    const nodes = list<NavItem>(value).map((link) => {
      const item = clone(el);
      if (!item) return null;
      setHref(item, "link", link.href);
      setText(item, "label", link.label ?? "");
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  articles(el, value) {
    const nodes = list<PressArticle>(value).map((article) => {
      const item = clone(el);
      if (!item) return null;
      setHref(item, "link", article.href);
      setText(item, "outlet", article.outlet ?? "");
      setText(item, "title", article.title ?? "");
      setText(item, "date", article.date || "פרופיל");
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  videos(el, value) {
    const nodes = list<PressVideo>(value).map((video) => {
      const id = parseYouTubeId(video.id);
      const item = id ? clone(el) : null;
      if (!item || !id) return null;
      const link = slot(item, "link");
      link?.setAttribute("href", safeHref(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`));
      link?.setAttribute("data-yt-id", id);
      link?.setAttribute("data-yt-title", video.ytTitle || video.label || "");
      link?.setAttribute("aria-label", `הפעלת הסרטון: ${video.label ?? ""}`);
      setImage(slot(item, "img"), safeSrc(video.thumbnail) || youTubeThumbnailUrl(id), "");
      setText(item, "label", video.label ?? "");
      setText(item, "title", video.ytTitle ?? "");
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
    youtube?.refresh();
  },

  /** The ordering steps of the jewelry page, each with the icon of its position. */
  steps(el, value) {
    const nodes = list<string>(value).map((text, i) => {
      const item = clone(el, stepIcons[i % stepIcons.length]);
      if (item) setText(item, "text", String(text));
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** The ordering steps of the puzzle jewelry page, numbered 1..N. */
  numberedSteps(el, value) {
    const nodes = list<string>(value).map((text, i) => {
      const item = clone(el);
      if (item) {
        setText(item, "n", String(i + 1));
        setText(item, "text", String(text));
      }
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  categories(el, value, ctx) {
    const store = ctx.store as Store;
    const nodes = list<JewelryCategory>(value).map((category, i) => {
      const item = clone(el);
      if (!item) return null;
      const count = store.jewelry ? categoryCount(store.jewelry, category) : category.count;
      item.className = i % 2 === 0 ? "-rotate-[0.7deg]" : "rotate-[0.7deg]";
      setHref(item, "link", category.href || "/");
      setImage(slot(item, "img"), category.cover, "");
      setHidden(item, "custom", !category.customOrderOnly);
      setText(item, "title", category.title ?? "");
      setText(item, "count", `${count} תכשיטים`);
      setHidden(item, "count", count <= 0);
      setHidden(item, "contact", count > 0);
      setText(item, "subtitle", category.subtitle ?? "");
      return item;
    });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** Sibling gallery chips on /jewelry/<slug>/. */
  jewelrySiblings(el, value) {
    const exclude = el instanceof HTMLElement ? el.dataset.excludeSlug : undefined;
    const nodes = list<JewelryCategory>(value)
      .filter((category) => category?.title && category.slug !== exclude)
      .map((category) => {
        const item = clone(el);
        if (!item) return null;
        setHref(item, "link", category.href || "/");
        setText(item, "title", category.title);
        return item;
      });
    replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  },

  /** The tour subjects of the contact form; keeps the visitor's choice. */
  tourOptions(el, value) {
    const select = el.closest("select");
    const chosen = select?.value;
    el.replaceChildren(...list<Tour>(value).filter((t) => t?.title).map((tour) => new Option(tour.title, tour.title)));
    if (select && chosen && [...select.options].some((o) => o.value === chosen)) select.value = chosen;
  },

  /** Plain-string option groups (general & jewelry topics) on the contact form; keeps the visitor's choice. */
  topicOptions(el, value) {
    const topics = list<string>(value)
      .map((t) => String(t ?? "").trim())
      .filter(Boolean);
    if (!topics.length) return;
    const select = el.closest("select");
    const chosen = select?.value;
    el.replaceChildren(...topics.map((topic) => new Option(topic, topic)));
    if (select && chosen && [...select.options].some((o) => o.value === chosen)) select.value = chosen;
  },

  /** Tour text for the puzzle layout, as VProse.astro renders it. */
  vprose(el, value) {
    renderVProse(el, value);
  },

  /** Tour text, as Prose.astro renders it. */
  prose(el, value) {
    renderProse(el, value);
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Values that many elements repeat

/** On the 404 page at /tours/<slug>/, points the hidden tour template at <slug>. */
export function prepareNewTour(doc: Document = document): void {
  const host = doc.querySelector<HTMLElement>("[data-new-tour]");
  const slug = /^\/tours\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1];
  if (!host || !slug) return;
  host.dataset.slug = slug;
  for (const menu of doc.querySelectorAll<HTMLElement>('[data-cms-renderer="tourMenu"], [data-mobile-tour-menu]')) {
    menu.dataset.activeTour = slug;
  }
  for (const el of host.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      if (attr.value.includes(NEW_TOUR_SLUG)) el.setAttribute(attr.name, attr.value.split(NEW_TOUR_SLUG).join(slug));
    }
  }
}

/** `config.onHydrate`: worlds metadata, tour titles/covers, counts, WhatsApp links, tel/mailto, backdrop, 404 tours. */
export function onHydrate(raw: Record<string, unknown>, ctx: OnHydrateContext): void {
  const store = raw as Store;
  const root = ctx.root;
  const allTours = list<Tour>(store.tours?.items);
  const tours = new Map(allTours.map((tour) => [tour.slug, tour]));
  const slides = photosOf(store.pages?.home?.slides);
  const backdropAsset = store.site?.brand?.backdrop;

  // Keep mobile drawer navigation live-synced without making drawer taps hijack into Studio during edit mode.
  if (Array.isArray(store.site?.nav)) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-mobile-nav]")) renderSiteNav(el, store.site.nav);
  }
  if (allTours.length > 0) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-mobile-tour-menu]")) renderTourMenu(el, allTours);
  }
  const toursHeading = store.site?.sidebar?.toursHeading;
  if (typeof toursHeading === "string" && toursHeading) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-mobile-tours-heading]")) {
      if (el.textContent !== toursHeading) el.textContent = toursHeading;
    }
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-title]")) {
    const title = tours.get(el.dataset.tourTitle ?? "")?.title;
    if (title && el.textContent !== title) el.textContent = title;
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-theme]")) {
    const tour = tours.get(el.dataset.tourTheme ?? "");
    if (tour) el.textContent = tourTheme(tour);
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-tagline]")) {
    const tour = tours.get(el.dataset.tourTagline ?? "");
    if (!tour) continue;
    const tag = tourTagline(tour);
    el.textContent = tag;
    el.hidden = !tag;
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-walking-note]")) {
    const tour = tours.get(el.dataset.walkingNote ?? "");
    if (!tour) continue;
    const note = walkingNoteOf(tour);
    el.textContent = note ? `· ${note}` : "";
    el.hidden = !note;
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-walking-note-plain]")) {
    const tour = tours.get(el.dataset.walkingNotePlain ?? "");
    if (!tour) continue;
    el.textContent = walkingNoteOf(tour);
  }
  for (const img of root.querySelectorAll<HTMLImageElement>("img[data-tour-cover]")) {
    const tour = tours.get(img.dataset.tourCover ?? "");
    if (!tour) continue;
    const photo = tourCoverFrom(tour, allTours, slides, backdropAsset);
    const safeCover = safeSrc(photo?.src);
    if (photo && safeCover && img.getAttribute("src") !== safeCover) {
      setImage(img, photo, photoAlt(photo, tour.title, 0));
    }
  }
  for (const a of root.querySelectorAll<HTMLAnchorElement>("a[data-tour-cover-link]")) {
    const tour = tours.get(a.dataset.tourCoverLink ?? "");
    if (!tour) continue;
    const photo = tourCoverFrom(tour, allTours, slides, backdropAsset);
    const safeCover = safeSrc(photo?.src);
    if (photo && safeCover) {
      a.setAttribute("href", safeCover);
      a.setAttribute("data-caption", photoAlt(photo, tour.title, 0));
    }
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-gallery-section]")) {
    const slug = el.dataset.tourGallerySection ?? "";
    const tour = tours.get(slug);
    if (!tour) continue;
    const ownCount = photosOf(tour.photos).length;
    const heading = el.querySelector<HTMLElement>("[data-tour-gallery-heading]");
    const countEl = el.querySelector<HTMLElement>("[data-tour-gallery-count]");
    if (ownCount > 0) {
      el.setAttribute("aria-label", "תמונות מהטיול");
      if (heading) heading.textContent = "מהטיולים";
      if (countEl) countEl.textContent = photoCountLabel(ownCount);
    } else {
      el.setAttribute("aria-label", "תמונות מטיולים קרובים");
      if (heading) heading.textContent = "מטיולים קרובים";
      if (countEl && countEl.dataset.fallbackCount) {
        countEl.textContent = photoCountLabel(Number(countEl.dataset.fallbackCount));
      }
    }
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-topic]")) {
    const title = tours.get(el.dataset.tourTopic ?? "")?.title;
    if (!title) continue;
    if (el.dataset.cta === "contact") el.setAttribute("href", safeHref(contactHref(title), "/contact/"));
    else el.dataset.waText = `שלום טל, אשמח לפרטים על "${title}"`;
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-jewelry-wa]")) {
    const slug = el.dataset.jewelryWa as "rings" | "earrings" | "pendants" | undefined;
    const title = slug ? store.jewelry?.[slug]?.title : undefined;
    if (title) el.dataset.waText = `שלום טל, אשמח לשאול על ${title}`;
  }
  const base = whatsappBase(store);
  if (base) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-wa-text]")) {
      el.setAttribute("href", safeHref(whatsappLink(base, el.dataset.waText)));
    }
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-photo-count]")) {
    const count = photosOf(resolveRef(store, el.dataset.photoCount ?? "")).length;
    el.textContent = photoCountLabel(count);
    const section = el.closest("section");
    if (section) section.hidden = count === 0;
  }

  // Dynamic counts (jewelry, recommendation letters, home/tours stats, guest book, world puzzle meta).
  const ringsCount = photosOf(store.jewelry?.rings?.photos).length;
  const earringsCount = photosOf(store.jewelry?.earrings?.photos).length;
  const pendantsCount = photosOf(store.jewelry?.pendants?.photos).length;
  if (store.jewelry) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-jewelry-count]")) {
      const kind = el.dataset.jewelryCount;
      if (kind === "rings") el.textContent = String(ringsCount);
      else if (kind === "earrings") el.textContent = String(earringsCount);
      else if (kind === "all") el.textContent = String(ringsCount + earringsCount + pendantsCount);
    }
  }
  if (store.pages?.recommendations?.photos) {
    const lettersCount = photosOf(store.pages.recommendations.photos).length;
    for (const el of root.querySelectorAll<HTMLElement>("[data-letters-count]")) {
      el.textContent = String(lettersCount);
    }
  }
  const sidebar = allTours.filter((t) => t?.inSidebar);
  const levels = walkingLevelsOf(allTours);
  if (allTours.length > 0) {
    const photoTotal =
      sidebar.reduce((n, t) => n + photosOf(t.photos).length, 0) +
      levels.reduce((n, t) => n + photosOf(t.photos).length, 0);
    for (const el of root.querySelectorAll<HTMLElement>("[data-stat]")) {
      if (el.dataset.stat === "tours") el.textContent = String(sidebar.length);
      else if (el.dataset.stat === "tour-photos") el.textContent = String(photoTotal);
    }
  }

  const worldItems = list<WorldItem>(store.worlds?.items);
  for (const el of root.querySelectorAll<HTMLElement>("[data-world-meta]")) {
    const id = el.dataset.worldMeta;
    const item = worldItems.find((w) => w?.id === id);
    if (item?.meta?.trim()) continue;
    if (id === "tours" && allTours.length > 0) {
      el.textContent = `${sidebar.length} טיולים · ${levels.length} דרגות הליכה`;
    } else if (id === "jewelry" && store.jewelry) {
      el.textContent = `${ringsCount} טבעות · ${earringsCount} עגילים · תליונים`;
    }
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-world-link]")) {
    const item = worldItems.find((w) => w?.id === el.dataset.worldLink);
    if (item?.title) {
      el.setAttribute("aria-label", item.subtitle ? `${item.title} — ${item.subtitle}` : item.title);
    }
  }
  for (const el of root.querySelectorAll<HTMLAnchorElement>("[data-world-drawer-href]")) {
    const item = worldItems.find((w) => w?.id === el.dataset.worldDrawerHref);
    if (item?.href) el.setAttribute("href", safeHref(item.href));
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-world-drawer-num]")) {
    const item = worldItems.find((w) => w?.id === el.dataset.worldDrawerNum);
    if (item?.number) el.textContent = item.number;
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-world-drawer-title]")) {
    const item = worldItems.find((w) => w?.id === el.dataset.worldDrawerTitle);
    if (item?.title) el.textContent = item.title;
  }

  if (store.pages?.house?.guestBookPhotos) {
    const gbCount = photosOf(store.pages.house.guestBookPhotos).length;
    for (const el of root.querySelectorAll<HTMLElement>("[data-guestbook-count]")) {
      el.textContent = String(gbCount);
    }
    for (const section of root.querySelectorAll<HTMLElement>("[data-guestbook-section]")) {
      section.hidden = gbCount === 0;
    }
  }

  const shippingNote = jewelryShippingNote(store.jewelry);
  for (const el of root.querySelectorAll<HTMLElement>("[data-shipping-note]")) {
    if (el.textContent !== shippingNote) el.textContent = shippingNote;
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-caption-ref]")) {
    const value = resolveRef(store, el.dataset.captionRef ?? "");
    if (typeof value === "string" && value.trim()) el.setAttribute("data-caption", value.trim());
  }
  for (const el of root.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("[data-placeholder-ref]")) {
    const value = resolveRef(store, el.dataset.placeholderRef ?? "");
    if (typeof value === "string" && value.trim()) el.placeholder = value.trim();
  }

  const brand = store.site?.brand;
  const backdrop = safeSrc(brand?.backdrop?.src);
  const meadow = root.querySelector<HTMLElement>("[data-meadow]");
  if (meadow && backdrop) {
    meadow.style.setProperty("--meadow-image", `url("${backdrop.replace(/["\\]/g, "\\$&")}")`);
  }
  if (brand?.name) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-brand-home-link]")) {
      el.setAttribute("aria-label", `${brand.name} — דף הבית`);
    }
  }

  const form = root.querySelector<HTMLFormElement>("[data-inquiry-form]");
  const contact = store.site?.contact;
  if (contact) {
    const mobileTel = sanitizeUrl(phoneToTelHref(contact.mobileDisplay, contact.mobileHref), { allowMailTel: true });
    if (mobileTel) {
      for (const a of root.querySelectorAll<HTMLAnchorElement>('a[data-cms-tel="site:contact.mobileDisplay"]')) {
        a.setAttribute("href", mobileTel);
      }
    }
    const landlineTel = sanitizeUrl(phoneToTelHref(contact.landlineDisplay, contact.landlineHref), { allowMailTel: true });
    for (const a of root.querySelectorAll<HTMLAnchorElement>('a[data-cms-tel="site:contact.landlineDisplay"]')) {
      if (landlineTel) a.setAttribute("href", landlineTel);
      else a.removeAttribute("href");
    }
    if (contact.email?.trim()) {
      for (const el of root.querySelectorAll<HTMLElement>("[data-contact-email-link]")) {
        el.setAttribute("title", contact.email.trim());
        el.setAttribute("aria-label", `שליחת מייל אל ${contact.email.trim()}`);
      }
    }
    const hasLandline = Boolean(contact.landlineDisplay?.trim());
    for (const el of root.querySelectorAll<HTMLElement>("[data-landline-item]")) {
      el.hidden = !hasLandline;
    }
    if (form) {
      const safeWa = sanitizeUrl(contact.whatsappHref, { allowMailTel: true }) ?? "";
      form.dataset.whatsapp = safeWa;
      form.dataset.email = contact.email ?? "";
      form.dataset.phone = contact.mobileDisplay ?? "";
      const fallback = form.querySelector<HTMLAnchorElement>("[data-whatsapp-fallback]");
      if (fallback) fallback.setAttribute("href", safeWa ? whatsappLink(safeWa) : "#");
      form.dispatchEvent(new Event("change"));
    }
  }

  const newTour = root.querySelector<HTMLElement>("[data-new-tour]");
  const tour = newTour?.dataset.slug ? tours.get(newTour.dataset.slug) : undefined;
  if (newTour && tour) {
    newTour.hidden = false;
    const notFound = root.querySelector<HTMLElement>("[data-not-found]");
    if (notFound) notFound.hidden = true;
    const wantRoutes = Boolean(tour.isWalkingLevel);
    const vproseEl = newTour.querySelector<HTMLElement>('[data-cms-renderer="vprose"]');
    if (vproseEl && vproseEl.hasAttribute("data-routes") !== wantRoutes) {
      vproseEl.toggleAttribute("data-routes", wantRoutes);
      renderVProse(vproseEl, tour.paragraphs);
    }
    const proseEl = newTour.querySelector<HTMLElement>('[data-cms-renderer="prose"]');
    if (proseEl && proseEl.hasAttribute("data-routes") !== wantRoutes) {
      proseEl.toggleAttribute("data-routes", wantRoutes);
      renderProse(proseEl, tour.paragraphs);
    }
    const galleryEl = newTour.querySelector<HTMLElement>('[data-gallery="photo"]');
    if (galleryEl && tour.title && galleryEl.dataset.context !== tour.title) {
      galleryEl.dataset.context = tour.title;
      renderPhotos(galleryEl, photosOf(tour.photos), store);
    }
    document.title = brand?.name ? `${tour.title} | ${brand.name}` : tour.title;
  } else if (brand?.name) {
    const body = document.body;
    if (body?.hasAttribute("data-home")) {
      document.title = brand.tagline ? `${brand.name} | ${brand.tagline}` : brand.name;
    } else {
      const h1 = root.querySelector<HTMLElement>("main h1:not(.sr-only)");
      const heading = h1?.textContent?.trim() || body?.dataset.pageTitle?.trim() || "";
      document.title = heading ? `${heading} | ${brand.name}` : brand.name;
    }
  }
}
