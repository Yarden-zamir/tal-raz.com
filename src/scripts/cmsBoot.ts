/**
 * The one client entry of every public page: shared widgets, published/draft CMS hydration, trusted-editor PR preview
 * receiver, and (for owners on the live host, or draft/preview sessions) the lazily loaded inline editor and toolbar.
 */
import "kitshn-cms/widgets.css";
import { getMe } from "kitshn-cms/client";
import { getActiveDraftId } from "kitshn-cms/drafts";
import type { EditorConfig } from "kitshn-cms/editor";
import { hydrateCms, type CmsManifest } from "kitshn-cms/hydrate";
import { initLightbox, initSlideshow, initYouTubeFacades } from "kitshn-cms/widgets";
import { cmsConfig, isPreviewMode } from "../lib/cmsConfig";
import { markNoPrefetch, registerServiceWorker } from "../lib/speed";
import { collectTemplates, onHydrate, prepareNewTour, renderGallery, renderers, setYouTubeFacades } from "./cmsRender";

function readBuiltManifest(): CmsManifest | undefined {
  // Never short-circuit hydration on 404.astro where a CMS-added tour may need to reveal itself from live data.
  if (document.querySelector("[data-new-tour]")) return undefined;
  const raw = document.querySelector<HTMLMetaElement>('meta[name="kcms-built-manifest"]')?.content;
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<CmsManifest>;
    if (parsed && typeof parsed === "object" && parsed.sections && typeof parsed.sections === "object") {
      return parsed as CmsManifest;
    }
  } catch {
    // Ignore malformed build manifest.
  }
  return undefined;
}

function revealAuthSeparator(): void {
  const slot = document.querySelector("[data-cms-auth-slot]");
  const separator = document.querySelector<HTMLElement>("[data-cms-auth-separator]");
  if (slot?.childElementCount && separator) separator.hidden = false;
}

function renderPublicAdminLink(): void {
  if (new URLSearchParams(location.search).get("kcms_preview") === "1") return;
  const slots = document.querySelectorAll<HTMLElement>("[data-cms-auth-slot]");
  if (!slots.length) return;
  for (const slot of slots) {
    const link = document.createElement("a");
    link.href = cmsConfig.adminPath;
    link.textContent = "כניסת מנהל";
    link.className = "kcms-auth-btn inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.85rem] text-current no-underline transition-opacity hover:underline focus-visible:opacity-100";
    link.dataset.astroPrefetch = "false";
    link.dataset.noPrerender = "";
    slot.replaceChildren(link);
  }
  revealAuthSeparator();
}

let editorStylesPromise: Promise<void> | null = null;

function loadEditorStyles(): Promise<void> {
  if (!editorStylesPromise) {
    editorStylesPromise = import("kitshn-cms/styles.css?url")
      .then(({ default: href }) => {
        if (document.querySelector(`link[rel="stylesheet"][href="${CSS.escape(href)}"]`)) return;
        return new Promise<void>((resolve) => {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = href;
          link.onload = () => resolve();
          link.onerror = () => resolve();
          document.head.appendChild(link);
        });
      })
      .catch(() => {
        editorStylesPromise = null;
      });
  }
  return editorStylesPromise;
}

const previewMode = isPreviewMode();
const draftParam = typeof cmsConfig.drafts === "object" ? cmsConfig.drafts.param : undefined;
const hasDraft = Boolean(getActiveDraftId(undefined, draftParam));
const builtManifest = !previewMode && !hasDraft ? readBuiltManifest() : undefined;
const config: EditorConfig = { ...cmsConfig, previewMode, builtManifest, renderers, renderGallery, onHydrate };

collectTemplates();
prepareNewTour();
initLightbox();
for (const slideshow of document.querySelectorAll("[data-slideshow]")) initSlideshow(slideshow);
setYouTubeFacades(initYouTubeFacades(document));
markNoPrefetch();
if (!previewMode) registerServiceWorker({ previewMode });

void (async () => {
  try {
    if (hasDraft || previewMode) {
      // Load Studio CSS and editor chunk in parallel with draft/preview hydration so draft banners and controls mount immediately.
      const [, , { initCmsEditor }] = await Promise.all([
        hydrateCms(config),
        loadEditorStyles(),
        import("kitshn-cms/editor"),
      ]);
      await initCmsEditor(config);
      markNoPrefetch();
      revealAuthSeparator();
      return;
    }

    // Anonymous public fast path: render a lightweight admin entry link with 0 bytes of Studio CSS or editor JS.
    renderPublicAdminLink();
    const [, me] = await Promise.all([hydrateCms(config), getMe()]);
    if (me.signedIn && me.canControl) {
      const [, { initCmsEditor }] = await Promise.all([
        loadEditorStyles(),
        import("kitshn-cms/editor"),
      ]);
      for (const slot of document.querySelectorAll("[data-cms-auth-slot]")) slot.replaceChildren();
      await initCmsEditor(config);
      markNoPrefetch();
      revealAuthSeparator();
    }
  } finally {
    delete document.documentElement.dataset.draftVeil;
  }
})();
