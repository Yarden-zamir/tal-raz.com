/**
 * Re-renders the parts of a page that `data-cms-*` attributes cannot express, from published or previewed CMS
 * content. Each list clones the markup of its `<template data-tpl>` (rendered by the same Astro component as the
 * built items) and fills the `data-slot` elements, so an edited page keeps the built page's look.
 */
import { resolveRef, type HydrateContext, type OnHydrateContext } from "kitshn-cms/hydrate";
import { initSlideshow, parseYouTubeId, youTubeThumbnailUrl, type YouTubeFacadesHandle } from "kitshn-cms/widgets";
import { initHeroAutoplay } from "./heroAutoplay";
import {
  NEW_TOUR_SLUG,
  categoryCount,
  contactHref,
  galleryTilts,
  jewelryOrder,
  photoAlt,
  photoCountLabel,
  proseBlocks,
  proseClass,
  stepIcons,
  tiltOf,
  tourHref,
  whatsappLink,
  type ImageAsset,
  type JewelryCategory,
  type NavItem,
  type Polaroid,
  type PressArticle,
  type PressVideo,
  type Tour,
} from "../lib/content";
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

function setHref(node: Element, name: string, href: string): void {
  slot(node, name)?.setAttribute("href", href);
}

function setHidden(node: Element, name: string, hidden: boolean): void {
  const el = slot(node, name);
  if (el) el.hidden = hidden;
}

function setImage(img: Element | null, photo: ImageAsset | string | undefined, alt?: string): void {
  if (!img) return;
  const value = typeof photo === "string" ? { src: photo } : photo;
  img.setAttribute("src", value?.src || "data:,");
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
const photosOf = (value: unknown) => list<ImageAsset>(value).filter((p) => p && typeof p.src === "string" && p.src);
const whatsappBase = (store: Store) => store.site?.contact?.whatsappHref ?? "";

// ---------------------------------------------------------------------------------------------------------------
// Galleries

function renderSlides(el: Element, photos: ImageAsset[]): void {
  const nodes = photos.map((photo, i) => {
    const figure = clone(el);
    if (!figure) return null;
    figure.classList.toggle("is-active", i === 0);
    figure.setAttribute("aria-label", `${i + 1} מתוך ${photos.length}`);
    const img = figure.querySelector("img");
    setImage(img, photo);
    if (img && i === 0) {
      img.setAttribute("loading", "eager");
      img.setAttribute("fetchpriority", "high");
    }
    return figure;
  });
  replaceItems(el, nodes.filter((n): n is HTMLElement => n !== null));
  initSlideshow(el.closest("[data-slideshow]"));
}

function renderHeroAutoplay(el: HTMLElement, photos: ImageAsset[], store: Store): void {
  if (photos.length === 0) return;
  const backdrop = store.site?.brand?.backdrop;
  const combined =
    backdrop && typeof backdrop.src === "string" && backdrop.src && !photos.some((p) => p.src === backdrop.src)
      ? [backdrop, ...photos]
      : photos;
  const nodes = combined.map((photo, i) => {
    const figure = clone(el);
    if (!figure) return null;
    figure.classList.toggle("is-active", i === 0);
    const img = figure.querySelector("img");
    setImage(img, photo);
    if (img) {
      img.setAttribute("loading", i < 3 ? "eager" : "lazy");
      if (i === 0) img.setAttribute("fetchpriority", "high");
      else img.removeAttribute("fetchpriority");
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
  const nodes = photos.map((photo, i) => {
    const item = clone(el);
    if (!item) return null;
    const link = slot(item, "link");
    link?.setAttribute("href", photo.src);
    if (variant === "jewelry") {
      const piece = jewelryOrder(pieceName, photo.caption, whatsappBase(store));
      link?.setAttribute("data-caption", piece.name);
      setImage(slot(item, "img"), photo, piece.alt);
      setText(item, "badge", piece.label);
      setHidden(item, "badge", !piece.label);
      setHref(item, "order", piece.order);
      setHref(item, "chat", piece.chat);
      slot(item, "chat")?.setAttribute("aria-label", `וואטסאפ על ${piece.name}`);
      return item;
    }
    if (!noTilt) {
      item.classList.remove(...galleryTilts);
      item.classList.add(tiltOf(i));
    }
    if (variant === "letter") {
      link?.setAttribute("data-caption", `מכתב המלצה ${i + 1}`);
      setImage(slot(item, "img"), photo, `מכתב המלצה ממטיילים, מס׳ ${i + 1}`);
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

/** `config.renderGallery`: the slideshow, autoplay hero and photo grids. */
export function renderGallery(el: Element, items: unknown[], ctx: HydrateContext): void | boolean {
  if (!(el instanceof HTMLElement)) return false;
  const photos = photosOf(items);
  const variant = el.dataset.gallery;
  if (variant === "slides") renderSlides(el, photos);
  else if (variant === "hero-autoplay") renderHeroAutoplay(el, photos, ctx.store as Store);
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

export const renderers: Record<string, (el: Element, value: unknown, ctx: HydrateContext) => void> = {
  /** The tour menus of the sidebar and the mobile drawer. */
  tourMenu(el, value) {
    const active = el instanceof HTMLElement ? el.dataset.activeTour : undefined;
    const nodes = list<Tour>(value)
      .filter((tour) => tour?.inSidebar && tour.slug)
      .map((tour) => {
        const item = clone(el);
        if (!item) return null;
        const link = slot(item, "link");
        const current = tour.slug === active;
        link?.setAttribute("href", tourHref(tour.slug));
        if (current) link?.setAttribute("aria-current", "page");
        setCurrent(link, current);
        setCurrent(slot(item, "dot"), current);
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
      link?.setAttribute("href", `https://www.youtube.com/watch?v=${id}`);
      link?.setAttribute("data-yt-id", id);
      link?.setAttribute("data-yt-title", video.ytTitle || video.label || "");
      link?.setAttribute("aria-label", `הפעלת הסרטון: ${video.label ?? ""}`);
      setImage(slot(item, "img"), video.thumbnail || youTubeThumbnailUrl(id), "");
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

  /** The tour subjects of the contact form; keeps the visitor's choice. */
  tourOptions(el, value) {
    const select = el.closest("select");
    const chosen = select?.value;
    el.replaceChildren(...list<Tour>(value).filter((t) => t?.title).map((tour) => new Option(tour.title, tour.title)));
    if (select && chosen && [...select.options].some((o) => o.value === chosen)) select.value = chosen;
  },

  /** The ordering steps of the editorial jewelry page, numbered 1..N. */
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

  /** Tour text for the editorial layout, as VProse.astro renders it. */
  vprose(el, value) {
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
  },

  /** Tour text, as Prose.astro renders it. */
  prose(el, value) {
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
  for (const menu of doc.querySelectorAll<HTMLElement>('[data-cms-renderer="tourMenu"]')) menu.dataset.activeTour = slug;
  for (const el of host.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      if (attr.value.includes(NEW_TOUR_SLUG)) el.setAttribute(attr.name, attr.value.split(NEW_TOUR_SLUG).join(slug));
    }
  }
}

/** `config.onHydrate`: tour titles and covers, WhatsApp links, photo counts, the backdrop and a CMS-added tour. */
export function onHydrate(raw: Record<string, unknown>, ctx: OnHydrateContext): void {
  const store = raw as Store;
  const root = ctx.root;
  const tours = new Map(list<Tour>(store.tours?.items).map((tour) => [tour.slug, tour]));

  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-title]")) {
    const title = tours.get(el.dataset.tourTitle ?? "")?.title;
    if (title && el.textContent !== title) el.textContent = title;
  }
  for (const img of root.querySelectorAll<HTMLImageElement>("img[data-tour-cover]")) {
    const photo = tours.get(img.dataset.tourCover ?? "")?.photos?.[0];
    if (photo && img.getAttribute("src") !== photo.src) setImage(img, photo, "");
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-tour-topic]")) {
    const title = tours.get(el.dataset.tourTopic ?? "")?.title;
    if (!title) continue;
    if (el.dataset.cta === "contact") el.setAttribute("href", contactHref(title));
    else el.dataset.waText = `שלום טל, אשמח לפרטים על "${title}"`;
  }
  const base = whatsappBase(store);
  if (base) {
    for (const el of root.querySelectorAll<HTMLElement>("[data-wa-text]")) el.setAttribute("href", whatsappLink(base, el.dataset.waText));
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-photo-count]")) {
    const count = photosOf(resolveRef(store, el.dataset.photoCount ?? "")).length;
    el.textContent = photoCountLabel(count);
    const section = el.closest("section");
    if (section) section.hidden = count === 0;
  }

  const backdrop = store.site?.brand?.backdrop?.src;
  const meadow = root.querySelector<HTMLElement>("[data-meadow]");
  if (meadow && backdrop) meadow.style.setProperty("--meadow-image", `url(${JSON.stringify(backdrop)})`);

  const form = root.querySelector<HTMLFormElement>("[data-inquiry-form]");
  const contact = store.site?.contact;
  if (contact) {
    const hasLandline = Boolean(contact.landlineDisplay?.trim());
    for (const el of root.querySelectorAll<HTMLElement>("[data-landline-item]")) {
      el.hidden = !hasLandline;
    }
    if (form) {
      form.dataset.whatsapp = contact.whatsappHref ?? "";
      form.dataset.email = contact.email ?? "";
      form.dataset.phone = contact.mobileDisplay ?? "";
    }
  }

  const newTour = root.querySelector<HTMLElement>("[data-new-tour]");
  const tour = newTour?.dataset.slug ? tours.get(newTour.dataset.slug) : undefined;
  if (newTour && tour) {
    newTour.hidden = false;
    const notFound = root.querySelector<HTMLElement>("[data-not-found]");
    if (notFound) notFound.hidden = true;
    document.title = `${tour.title} | ${store.site?.brand?.name ?? ""}`;
  }
}
